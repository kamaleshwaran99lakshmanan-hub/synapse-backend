import { Module } from '@nestjs/common';
import { PredictionModule } from '../prediction/prediction.module';
import { SnapshotsModule } from '../snapshots/snapshots.module';
import { CronController } from './cron.controller';
import { DashboardController } from './dashboard.controller';
import { WatchlistRefreshService } from './watchlist-refresh.service';

@Module({
  imports: [PredictionModule, SnapshotsModule],
  controllers: [DashboardController, CronController],
  providers: [WatchlistRefreshService],
})
export class DashboardModule {}
