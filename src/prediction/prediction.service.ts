import { HttpService } from '@nestjs/axios';
import {
  Injectable,
  Logger,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { lastValueFrom } from 'rxjs';

@Injectable()
export class PredictionService {
  private readonly logger = new Logger(PredictionService.name);

  constructor(private readonly httpService: HttpService) {}

  async getLayoffPrediction(ticker: string) {
    const url = `${process.env.ML_API_URL}/predict`;

    try {
      const response = await lastValueFrom(
        this.httpService.post(url, { ticker }, { timeout: 100000 }),
      );
      return response.data;
    } catch (error: any) {
      throw this.toHttpException(ticker, error);
    }
  }

  // Never answer with a success status when the ML engine did not return a prediction.
  private toHttpException(ticker: string, error: any): HttpException {
    const status: number | undefined = error.response?.status;
    const detail = error.response?.data?.detail;
    this.logger.warn(
      `Prediction for ${ticker} failed: ${status ?? error.code ?? error.message} ${detail?.code ?? ''}`,
    );

    // The ML engine explained the problem (unknown company, recent IPO, outage): pass it on.
    if (status && detail && (status < 500 || detail.code)) {
      return new HttpException({ statusCode: status, detail }, status);
    }
    // No answer, or a hosting-proxy error while the engine wakes up. The frontend retries on 503.
    if (!status || [502, 503, 504].includes(status)) {
      return new HttpException(
        'ML Engine is still starting. Please try again.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
    return new HttpException(
      'ML Engine request failed.',
      status < 500 ? status : HttpStatus.BAD_GATEWAY,
    );
  }
}
