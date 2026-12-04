import { IsInt, Max, Min } from 'class-validator';

export class RefreshDto {
  @IsInt()
  @Min(0)
  offset: number = 0;

  // Capped so one request cannot run for too long.
  @IsInt()
  @Min(1)
  @Max(10)
  limit: number = 5;
}
