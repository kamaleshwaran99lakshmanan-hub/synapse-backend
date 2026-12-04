import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CompanySnapshot } from './company-snapshot.entity';
import { PINNED_TICKERS } from './watchlist';

const TOP = 5;

// Everything except the large payload.
const SUMMARY = `ticker, company_name, probability_180d, risk_tier,
  to_char(filing_date, 'YYYY-MM-DD') AS filing_date, search_count, updated_at`;

@Injectable()
export class SnapshotsService {
  constructor(
    @InjectRepository(CompanySnapshot)
    private readonly repository: Repository<CompanySnapshot>,
  ) {}

  /**
   * Inserts or refreshes one company from an ML response. Returns false, writing
   * nothing, if the response is not a usable prediction.
   */
  async save(prediction: any, { searched = false } = {}): Promise<boolean> {
    const ticker = prediction?.ticker;
    const probability = prediction?.probability_180d;
    const tier = prediction?.risk_tier;
    if (!ticker || !Number.isFinite(probability) || !tier) return false;

    // One statement, so simultaneous searches cannot lose a count.
    await this.repository.query(
      `INSERT INTO company_snapshots AS s
         (ticker, company_name, probability_180d, risk_tier, filing_date, payload, search_count, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, now())
       ON CONFLICT (ticker) DO UPDATE SET
         company_name = EXCLUDED.company_name,
         probability_180d = EXCLUDED.probability_180d,
         risk_tier = EXCLUDED.risk_tier,
         filing_date = EXCLUDED.filing_date,
         payload = EXCLUDED.payload,
         search_count = s.search_count + EXCLUDED.search_count,
         updated_at = now()`,
      [
        String(ticker).toUpperCase(),
        prediction.company_name || ticker,
        probability,
        tier,
        prediction.as_of_filing_date ?? null,
        JSON.stringify(prediction),
        searched ? 1 : 0,
      ],
    );
    return true;
  }

  async rankings() {
    const select = (orderBy: string, params: unknown[] = []) =>
      this.repository.query(
        `SELECT ${SUMMARY} FROM company_snapshots ORDER BY ${orderBy} LIMIT ${TOP}`,
        params,
      );
    const [topSafe, topVolatile, topCompared, [{ lastUpdated }]] =
      await Promise.all([
        select('probability_180d ASC, ticker'),
        select('probability_180d DESC, ticker'),
        select(
          'search_count DESC, array_position($1::varchar[], ticker) NULLS LAST, ticker',
          [PINNED_TICKERS],
        ),
        this.repository.query(
          'SELECT max(updated_at) AS "lastUpdated" FROM company_snapshots',
        ),
      ]);
    return { topSafe, topVolatile, topCompared, lastUpdated };
  }
}
