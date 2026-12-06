import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { ApiErrors } from '../../../shared/interfaces/http/api-errors.decorator.js';
import { ApiCreated } from '../../../shared/interfaces/http/created-location.js';
import type { AuthenticatedUser } from '../../../shared/interfaces/http/authenticated-request.js';
import { CurrentUser } from '../../../shared/interfaces/http/current-user.decorator.js';
import { JwtAuthGuard } from '../../../shared/infrastructure/security/jwt-auth.guard.js';
import { Page } from '../../../shared/application/pagination/page.js';
import { PagedQueryDto } from '../../../shared/interfaces/http/dto/paged-rsql-query.js';
import { CreateFriendshipRequestCommand } from '../../application/cqrs/commands/create-friendship-request.command.js';
import { DeleteFriendshipCommand } from '../../application/cqrs/commands/delete-friendship.command.js';
import { UpdateFriendshipCommand } from '../../application/cqrs/commands/update-friendship.command.js';
import { GetFriendshipQuery } from '../../application/cqrs/queries/get-friendship.query.js';
import { ListFriendshipsQuery } from '../../application/cqrs/queries/list-friendships.query.js';
import { GetFriendshipBetweenQuery } from '../../application/cqrs/queries/get-friendship-between.query.js';
import { Friendship } from '../../domain/aggregates/friendship.js';
import { CreateFriendshipRequestDto } from './dto/create-friendship-request.dto.js';
import { FriendshipDto } from './dto/friendship.dto.js';
import { FriendshipPageDto } from './dto/friendship-page.dto.js';
import { UpdateFriendshipDto } from './dto/update-friendship.dto.js';

@UseGuards(JwtAuthGuard)
@Controller('v1/friendships')
@ApiTags('Friendships')
export class FriendshipController {
  constructor(
    private readonly queryBus: QueryBus,
    private readonly commandBus: CommandBus,
  ) {}

  @Post('')
  @ApiOperation({
    operationId: 'createFriendshipRequest',
    summary: 'Send a friendship request',
    description:
      'Sends a request to the user with that exact display name, ignoring case. A request the addressee rejected before is opened again. A user sends at most twenty requests in twenty-four hours: beyond them the answer is 429 `friend-request-limit`.',
  })
  @ApiCreated(FriendshipDto, 'The friendship, pending the answer of the addressee')
  @ApiErrors({
    400: 'Unknown addressee, or the caller itself',
    403: 'Caller is not in the rmu-user or rmu-admin group',
    409: 'Friendship already pending, accepted or blocked (a rejected one is reopened)',
  })
  async create(@CurrentUser() user: AuthenticatedUser, @Body() body: CreateFriendshipRequestDto): Promise<FriendshipDto> {
    const userId = user.id;
    const roles = user.roles;
    const command = new CreateFriendshipRequestCommand(body.addresseeName, body.message ?? null, userId, roles);
    const friendship = await this.commandBus.execute<CreateFriendshipRequestCommand, Friendship>(command);
    return FriendshipDto.fromEntity(friendship);
  }

  @Get('')
  @ApiOperation({
    operationId: 'listFriendships',
    summary: 'List the friendships of the caller',
    description:
      'Returns a page of the friendships the caller takes part in, as requester or addressee, in any status. `q` filters them: `status==accepted` gives the friends.',
  })
  @ApiOkResponse({ type: FriendshipPageDto, description: 'A page of friendships of the caller' })
  @ApiErrors()
  async find(@CurrentUser() user: AuthenticatedUser, @Query() query: PagedQueryDto): Promise<FriendshipPageDto> {
    const userId = user.id;
    const friendships = await this.queryBus.execute<ListFriendshipsQuery, Page<Friendship>>(
      new ListFriendshipsQuery(userId, query.q, query.page, query.size),
    );
    return FriendshipPageDto.fromPage(friendships);
  }

  @Get('between/:userA/:userB')
  @ApiOperation({
    operationId: 'getFriendshipBetween',
    summary: 'Get the friendship of two users',
    description:
      'Returns the friendship of two users, whoever sent the request. Only for administrators: the other RMU APIs ask with their service account before they share something between two users.',
  })
  @ApiParam({ name: 'userA', description: 'Identifier of one of the users' })
  @ApiParam({ name: 'userB', description: 'Identifier of the other user' })
  @ApiOkResponse({ type: FriendshipDto, description: 'The friendship of the two users' })
  @ApiErrors({ 403: 'Caller is not an admin', 404: 'The users have no friendship' })
  async findBetween(
    @CurrentUser() user: AuthenticatedUser,
    @Param('userA') userA: string,
    @Param('userB') userB: string,
  ): Promise<FriendshipDto> {
    const friendship = await this.queryBus.execute<GetFriendshipBetweenQuery, Friendship>(
      new GetFriendshipBetweenQuery(userA, userB, user.roles),
    );
    return FriendshipDto.fromEntity(friendship);
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'getFriendship',
    summary: 'Get a friendship',
    description: 'Returns a friendship the caller takes part in. Anybody else, administrators included, gets 404.',
  })
  @ApiParam({ name: 'id', description: 'Identifier of the friendship' })
  @ApiOkResponse({ type: FriendshipDto, description: 'The friendship' })
  @ApiErrors({ 404: 'Friendship not found' })
  async findById(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string): Promise<FriendshipDto> {
    const userId = user.id;
    const friendship = await this.queryBus.execute<GetFriendshipQuery, Friendship>(new GetFriendshipQuery(id, userId));
    return FriendshipDto.fromEntity(friendship);
  }

  @Patch(':id')
  @ApiOperation({
    operationId: 'updateFriendship',
    summary: 'Answer or block a friendship',
    description:
      'Changes the status of a friendship. The addressee accepts or rejects a pending request, and either participant blocks a pending or accepted friendship. The same status again changes nothing.',
  })
  @ApiParam({ name: 'id', description: 'Identifier of the friendship' })
  @ApiOkResponse({ type: FriendshipDto, description: 'The friendship after the change' })
  @ApiErrors({
    400: 'Status that cannot follow the current one (invalid-status-transition)',
    403: 'Caller is the requester, not the addressee (either participant can block)',
    404: 'Friendship not found or caller outside it',
    409: 'Stale version (version-conflict)',
  })
  async update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() body: UpdateFriendshipDto): Promise<FriendshipDto> {
    const userId = user.id;
    const roles = user.roles;
    const command = new UpdateFriendshipCommand(id, body.status, userId, roles, body.version);
    const friendship = await this.commandBus.execute<UpdateFriendshipCommand, Friendship>(command);
    return FriendshipDto.fromEntity(friendship);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    operationId: 'deleteFriendship',
    summary: 'Delete a friendship',
    description:
      'Deletes a friendship of the caller: it withdraws a request, ends a friendship or lifts a block. A blocked friendship is deleted only by the participant that blocked it.',
  })
  @ApiParam({ name: 'id', description: 'Identifier of the friendship' })
  @ApiNoContentResponse({ description: 'The friendship was deleted' })
  @ApiErrors({ 403: 'Blocked friendship and the caller is not the participant that blocked it', 404: 'Friendship not found' })
  async delete(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string): Promise<void> {
    const userId = user.id;
    const roles = user.roles;
    await this.commandBus.execute<DeleteFriendshipCommand, Friendship>(new DeleteFriendshipCommand(id, userId, roles));
  }
}
