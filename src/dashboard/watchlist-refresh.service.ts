import { Injectable, Logger } from '@nestjs/common';
import { setTimeout as sleep } from 'timers/promises';
import { PredictionService } from '../prediction/prediction.service';
import { SnapshotsService } from '../snapshots/snapshots.service';
import { WATCHLIST } from '../snapshots/watchlist';

export const DELAY_MS = 1500;

@Injectable()
export class WatchlistRefreshService {
  private readonly logger = new Logger(WatchlistRefreshService.name);

  constructor(
    private readonly predictions: PredictionService,
    private readonly snapshots: SnapshotsService,
  ) {}

  // A failed ticker keeps its previous row: nothing here deletes.
  async refresh(offset: number, limit: number) {
    const tickers = WATCHLIST.slice(offset, offset + limit);
    let succeeded = 0;
    for (const [index, ticker] of tickers.entries()) {
      if (index > 0) await sleep(DELAY_MS);
      try {
        const prediction = await this.predictions.getLayoffPrediction(ticker);
        if (await this.snapshots.save(prediction)) succeeded++;
        else this.logger.warn(`Unusable prediction for ${ticker}`);
      } catch (error: any) {
        this.logger.warn(`Refresh of ${ticker} failed: ${error.message}`);
      }
    }
    return {
      processed: tickers.length,
      succeeded,
      failed: tickers.length - succeeded,
    };
  }
}
