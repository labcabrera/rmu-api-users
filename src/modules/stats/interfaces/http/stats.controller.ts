import { Controller, Get, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../shared/infrastructure/security/jwt-auth.guard.js';
import { ApiErrors } from '../../../shared/interfaces/http/api-errors.decorator.js';
import type { AuthenticatedUser } from '../../../shared/interfaces/http/authenticated-request.js';
import { CurrentUser } from '../../../shared/interfaces/http/current-user.decorator.js';
import { GetStatsQuery } from '../../application/cqrs/queries/get-stats.query.js';
import type { UsersApiStats } from '../../domain/users-api-stats.js';
import { UsersApiStatsDto } from './dto/users-api-stats.dto.js';

@UseGuards(JwtAuthGuard)
@Controller('v1/stats')
@ApiTags('Stats')
export class StatsController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  @ApiOperation({
    operationId: 'getStats',
    summary: 'Get the counts of the API',
    description:
      'Returns how many users and activation codes there are, with the users created in each of the last twelve months. Only for administrators.',
  })
  @ApiOkResponse({ type: UsersApiStatsDto, description: 'The counts of users and activation codes' })
  @ApiErrors({ 403: 'Not an administrator' })
  get(@CurrentUser() user: AuthenticatedUser): Promise<UsersApiStats> {
    return this.queryBus.execute<GetStatsQuery, UsersApiStats>(new GetStatsQuery(user.roles));
  }
}
