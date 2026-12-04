import {
  Controller,
  Get,
  Param,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { PredictionService } from './prediction.service';
import { SnapshotsService } from '../snapshots/snapshots.service';

@Controller('prediction')
export class PredictionController {
  private readonly logger = new Logger(PredictionController.name);

  constructor(
    private readonly predictionService: PredictionService,
    private readonly snapshots: SnapshotsService,
  ) {}

  @Get(':ticker')
  async getRisk(@Param('ticker') ticker: string) {
    if (!ticker) {
      throw new HttpException('Ticker is required', HttpStatus.BAD_REQUEST);
    }

    // Forwards the ticker to the service
    const prediction = await this.predictionService.getLayoffPrediction(
      ticker.toUpperCase(),
    );

    // Caching is a side effect: a database problem must not fail the search.
    try {
      await this.snapshots.save(prediction, { searched: true });
    } catch (error: any) {
      this.logger.warn(`Could not cache ${ticker}: ${error.message}`);
    }
    return prediction;
  }
}
