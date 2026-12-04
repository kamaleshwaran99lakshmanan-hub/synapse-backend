import { WATCHLIST } from '../snapshots/watchlist';
import { DELAY_MS, WatchlistRefreshService } from './watchlist-refresh.service';

jest.mock('timers/promises', () => ({ setTimeout: jest.fn() }));
const sleep = jest.requireMock('timers/promises').setTimeout as jest.Mock;

describe('WatchlistRefreshService', () => {
  const getLayoffPrediction = jest.fn();
  const save = jest.fn();
  const service = new WatchlistRefreshService(
    { getLayoffPrediction } as any,
    { save } as any,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    getLayoffPrediction.mockImplementation(async (ticker) => ({ ticker }));
    save.mockResolvedValue(true);
  });

  it('has 30 unique tickers', () => {
    expect(new Set(WATCHLIST).size).toBe(30);
    expect(WATCHLIST).toHaveLength(30);
  });

  it('scores one chunk in order, pausing between tickers', async () => {
    await expect(service.refresh(5, 5)).resolves.toEqual({
      processed: 5,
      succeeded: 5,
      failed: 0,
    });
    expect(getLayoffPrediction.mock.calls.flat()).toEqual(
      WATCHLIST.slice(5, 10),
    );
    expect(sleep.mock.calls).toEqual(Array(4).fill([DELAY_MS]));
    // Scheduled refreshes are not searches.
    expect(save.mock.calls[0]).toEqual([{ ticker: WATCHLIST[5] }]);
  });

  it('carries on after failures and counts them', async () => {
    getLayoffPrediction.mockRejectedValueOnce(new Error('ML down'));
    save
      .mockRejectedValueOnce(new Error('db down'))
      .mockResolvedValueOnce(false);
    await expect(service.refresh(0, 5)).resolves.toEqual({
      processed: 5,
      succeeded: 2,
      failed: 3,
    });
  });

  it('does nothing past the end of the list', async () => {
    await expect(service.refresh(30, 5)).resolves.toEqual({
      processed: 0,
      succeeded: 0,
      failed: 0,
    });
  });
});
