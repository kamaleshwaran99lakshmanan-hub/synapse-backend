import { HttpException } from '@nestjs/common';
import { of, throwError } from 'rxjs';
import { PredictionService } from './prediction.service';

describe('PredictionService', () => {
  const post = jest.fn();
  const service = new PredictionService({ post } as any);

  beforeEach(() => post.mockReset());

  const failWith = async (error: unknown) => {
    post.mockReturnValue(throwError(() => error));
    const caught = await service.getLayoffPrediction('TEST').catch((e) => e);
    expect(caught).toBeInstanceOf(HttpException);
    expect(post).toHaveBeenCalledTimes(1);
    return caught as HttpException;
  };

  it('returns the prediction unchanged', async () => {
    post.mockReturnValue(of({ data: { ticker: 'TEST', layoff_probability: 0.04 } }));
    await expect(service.getLayoffPrediction('TEST')).resolves.toEqual({
      ticker: 'TEST',
      layoff_probability: 0.04,
    });
  });

  it.each([
    [404, 'company_not_found'],
    [422, 'insufficient_price_history'],
    [503, 'upstream_unavailable'],
    [500, 'internal_error'],
  ])('passes through a structured %i (%s)', async (status, code) => {
    const detail = { code, message: 'why' };
    const error = await failWith({ response: { status, data: { detail } } });
    expect(error.getStatus()).toBe(status);
    expect(error.getResponse()).toEqual({ statusCode: status, detail });
  });

  it.each([
    ['no response', { code: 'ECONNABORTED' }],
    ['proxy 502', { response: { status: 502, data: '<html></html>' } }],
    ['proxy 504', { response: { status: 504, data: '' } }],
  ])('reports 503 while the engine is waking (%s)', async (_name, failure) => {
    expect((await failWith(failure)).getStatus()).toBe(503);
  });

  it('reports an unexplained 500 as 502', async () => {
    const error = await failWith({ response: { status: 500, data: 'boom' } });
    expect(error.getStatus()).toBe(502);
  });
});
