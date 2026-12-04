import { Column, Entity, PrimaryColumn } from 'typeorm';

// Latest ML result per company, so the dashboard never has to wait for the ML engine.
@Entity('company_snapshots')
export class CompanySnapshot {
  @PrimaryColumn({ type: 'varchar' })
  ticker: string;

  @Column({ type: 'varchar' })
  company_name: string;

  @Column({ type: 'double precision' })
  probability_180d: number;

  @Column({ type: 'varchar' })
  risk_tier: string;

  @Column({ type: 'date', nullable: true })
  filing_date: string | null;

  @Column({ type: 'jsonb' })
  payload: Record<string, unknown>;

  @Column({ type: 'int', default: 0 })
  search_count: number;

  // When the data was last scored.
  @Column({ type: 'timestamptz', default: () => 'now()' })
  updated_at: Date;
}
