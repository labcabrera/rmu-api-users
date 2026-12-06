import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { FRIENDSHIP_STATUSES } from '../../../domain/value-objects/friendship-status.vo.js';
import type { FriendshipStatus } from '../../../domain/value-objects/friendship-status.vo.js';

@ApiSchema({ description: 'The new status of a friendship.' })
export class UpdateFriendshipDto {
  @ApiProperty({
    type: String,
    description:
      'Status to move the friendship to: accepted or rejected by the addressee of a pending request, blocked by either participant',
    enum: FRIENDSHIP_STATUSES,
    example: 'accepted',
  })
  @IsIn(FRIENDSHIP_STATUSES)
  status: FriendshipStatus;

  @ApiPropertyOptional({ description: 'Version the client read (from the GET); a different stored version is a 409', example: 3 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  version?: number;
}
