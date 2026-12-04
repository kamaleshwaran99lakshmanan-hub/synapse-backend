import { UnauthorizedException } from '@nestjs/common';
import { CronSecretGuard } from './cron-secret.guard';

describe('CronSecretGuard', () => {
  const original = process.env.CRON_SECRET;
  afterAll(() => {
    if (original === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = original;
  });

  const check = (header?: string) =>
    new CronSecretGuard().canActivate({
      switchToHttp: () => ({
        getRequest: () => ({ headers: { 'x-cron-secret': header } }),
      }),
    } as any);

  it('accepts only the configured secret', () => {
    process.env.CRON_SECRET = 'test-secret';
    expect(check('test-secret')).toBe(true);
    expect(() => check('wrong')).toThrow(UnauthorizedException);
    expect(() => check(undefined)).toThrow(UnauthorizedException);
  });

  it('rejects everything when no secret is configured', () => {
    delete process.env.CRON_SECRET;
    expect(() => check('')).toThrow(UnauthorizedException);
    expect(() => check(undefined)).toThrow(UnauthorizedException);
  });
});
