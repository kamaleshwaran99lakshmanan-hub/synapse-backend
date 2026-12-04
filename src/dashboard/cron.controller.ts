import {
  Body,
  Controller,
  HttpCode,
  Post,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { CronSecretGuard } from './cron-secret.guard';
import { RefreshDto } from './refresh.dto';
import { WatchlistRefreshService } from './watchlist-refresh.service';

@Controller('cron')
@UseGuards(CronSecretGuard)
export class CronController {
  constructor(private readonly watchlist: WatchlistRefreshService) {}

  @Post('refresh-watchlist')
  @HttpCode(200)
  refresh(
    @Body(new ValidationPipe({ transform: true, expectedType: RefreshDto }))
    { offset, limit }: RefreshDto,
  ) {
    return this.watchlist.refresh(offset, limit);
  }
}
