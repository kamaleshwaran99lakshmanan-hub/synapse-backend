import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, timingSafeEqual } from 'crypto';

const digest = (value: string) => createHash('sha256').update(value).digest();

@Injectable()
export class CronSecretGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expected = process.env.CRON_SECRET;
    const given = context.switchToHttp().getRequest().headers['x-cron-secret'];
    // With no secret configured, nobody gets in.
    if (
      !expected ||
      typeof given !== 'string' ||
      !timingSafeEqual(digest(given), digest(expected))
    ) {
      throw new UnauthorizedException();
    }
    return true;
  }
}
