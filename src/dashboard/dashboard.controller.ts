import { Controller, Get } from '@nestjs/common';
import { SnapshotsService } from '../snapshots/snapshots.service';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly snapshots: SnapshotsService) {}

  @Get('rankings')
  rankings() {
    return this.snapshots.rankings();
  }
}
