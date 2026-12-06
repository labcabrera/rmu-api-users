import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { CollectionStatsDto } from './collection-stats.dto.js';

@ApiSchema({ description: 'Counts of the user profiles.' })
export class UserStatsDto extends CollectionStatsDto {
  @ApiProperty({ description: 'Users who signed in during the last 30 days', example: 4 })
  active: number;

  @ApiProperty({ description: 'Users created this month (UTC)', example: 1 })
  newThisMonth: number;
}

@ApiSchema({ description: 'Counts of the activation codes, by whether they can still be redeemed.' })
export class ActivationCodeStatsDto {
  @ApiProperty({ description: 'Activation codes in all', example: 20 })
  total: number;

  @ApiProperty({ description: 'Not used and not expired', example: 12 })
  free: number;

  @ApiProperty({ description: 'Redeemed', example: 6 })
  used: number;

  @ApiProperty({ description: 'Not used and past their expiry date', example: 2 })
  expired: number;
}

@ApiSchema({ description: 'Counts of the API for the administration.' })
export class UsersApiStatsDto {
  @ApiProperty({ type: UserStatsDto, description: 'Counts of the user profiles' })
  users: UserStatsDto;

  @ApiProperty({ type: ActivationCodeStatsDto, description: 'Counts of the activation codes' })
  activationCodes: ActivationCodeStatsDto;
}
