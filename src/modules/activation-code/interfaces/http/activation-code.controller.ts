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
import { ActivateActivationCodeCommand } from '../../application/cqrs/commands/activate-activation-code.command.js';
import { CreateActivationCodeCommand } from '../../application/cqrs/commands/create-activation-code.command.js';
import { DeleteActivationCodeCommand } from '../../application/cqrs/commands/delete-activation-code.command.js';
import { UpdateActivationCodeCommand } from '../../application/cqrs/commands/update-activation-code.command.js';
import { GetActivationCodeQuery } from '../../application/cqrs/queries/get-activation-code.query.js';
import { ListActivationCodesQuery } from '../../application/cqrs/queries/list-activation-codes.query.js';
import { ActivationCode } from '../../domain/aggregates/activation-code.js';
import { ActivateActivationCodeDto } from './dto/activate-activation-code.dto.js';
import { ActivationCodeDto } from './dto/activation-code.dto.js';
import { ActivationCodePageDto } from './dto/activation-code-page.dto.js';
import { CreateActivationCodeDto } from './dto/create-activation-code.dto.js';
import { UpdateActivationCodeDto } from './dto/update-activation-code.dto.js';
import { CheckActivationCodeQuery } from '../../application/cqrs/queries/check-activation-code.query.js';

@UseGuards(JwtAuthGuard)
@Controller('v1/activation-codes')
@ApiTags('Activation codes')
export class ActivationCodeController {
  constructor(
    private readonly queryBus: QueryBus,
    private readonly commandBus: CommandBus,
  ) {}

  @Post('')
  @ApiOperation({
    operationId: 'createActivationCodes',
    summary: 'Create activation codes',
    description:
      'Creates one or several codes with random values, all for the same features, expiry date and note. Only for administrators.',
  })
  @ApiCreated([ActivationCodeDto], 'The codes created', created =>
    created.body.length === 1
      ? `activation-codes/${created.body[0].id}`
      : `activation-codes?q=id=in=(${created.body.map(code => code.id).join(',')})`,
  )
  @ApiErrors({ 403: 'Caller is not in the rmu-admin group' })
  async create(@CurrentUser() user: AuthenticatedUser, @Body() body: CreateActivationCodeDto): Promise<ActivationCodeDto[]> {
    const owner = user.id;
    const roles = user.roles;
    const expiresAt = body.expiresAt ? new Date(body.expiresAt) : undefined;
    const count = body.count ?? 1;
    const command = new CreateActivationCodeCommand(owner, roles, body.features, expiresAt, count, body.note);
    const activationCodes = await this.commandBus.execute<CreateActivationCodeCommand, ActivationCode[]>(command);
    return activationCodes.map(ac => ActivationCodeDto.fromEntity(ac));
  }

  @Get('')
  @ApiOperation({
    operationId: 'listActivationCodes',
    summary: 'List activation codes',
    description:
      'Returns a page of the activation codes that match the search, whoever created them. `q` filters them: `activatedAt==null` gives the ones nobody has redeemed. Only for administrators.',
  })
  @ApiOkResponse({ type: ActivationCodePageDto, description: 'A page of activation codes' })
  @ApiErrors({ 403: 'Caller is not in the rmu-admin group' })
  async find(@CurrentUser() user: AuthenticatedUser, @Query() dto: PagedQueryDto): Promise<ActivationCodePageDto> {
    const userId = user.id;
    const roles = user.roles;
    const query = new ListActivationCodesQuery(dto.q, dto.page, dto.size, userId, roles);
    const page = await this.queryBus.execute<ListActivationCodesQuery, Page<ActivationCode>>(query);
    return ActivationCodePageDto.fromPage(page);
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'getActivationCode',
    summary: 'Get an activation code',
    description: 'Returns one activation code, with who redeemed it and when. Only for administrators.',
  })
  @ApiParam({ name: 'id', description: 'Identifier of the activation code' })
  @ApiOkResponse({ type: ActivationCodeDto, description: 'The activation code' })
  @ApiErrors({ 403: 'Caller is not in the rmu-admin group', 404: 'Activation code not found' })
  async findById(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string): Promise<ActivationCodeDto> {
    const query = new GetActivationCodeQuery(id, user.id, user.roles);
    const activationCode = await this.queryBus.execute<GetActivationCodeQuery, ActivationCode>(query);
    return ActivationCodeDto.fromEntity(activationCode);
  }

  @Post('check')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'checkActivationCode',
    summary: 'Check an activation code',
    description:
      'Tells whether a code can be redeemed, without redeeming it: it exists, nobody has used it and it has not expired. Any signed-in user may ask.',
  })
  @ApiOkResponse({ type: ActivationCodeDto, description: 'The code, which can be redeemed' })
  @ApiErrors({ 400: 'Unknown or expired activation code', 409: 'Activation code already used' })
  async check(@Body() body: ActivateActivationCodeDto): Promise<ActivationCodeDto> {
    const activationCode = await this.queryBus.execute<CheckActivationCodeQuery, ActivationCode>(new CheckActivationCodeQuery(body.code));
    return ActivationCodeDto.fromEntity(activationCode);
  }

  @Patch(':id')
  @ApiOperation({
    operationId: 'updateActivationCode',
    summary: 'Update an activation code',
    description:
      'Changes the value, the features, the expiry date, the note or the activation date of a code. Sending a null activation date makes a used code free again. Only for administrators.',
  })
  @ApiParam({ name: 'id', description: 'Identifier of the activation code' })
  @ApiOkResponse({ type: ActivationCodeDto, description: 'The activation code after the change' })
  @ApiErrors({
    403: 'Caller is not in the rmu-admin group',
    404: 'Activation code not found',
    409: 'Stale version (version-conflict) or code already in use (duplicate-key)',
  })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: UpdateActivationCodeDto,
  ): Promise<ActivationCodeDto> {
    const command = new UpdateActivationCodeCommand(
      id,
      user.id,
      user.roles,
      body.code,
      body.features,
      body.expiresAt ? new Date(body.expiresAt) : undefined,
      body.activatedAt === undefined ? undefined : body.activatedAt === null ? null : new Date(body.activatedAt),
      body.version,
      body.note,
    );
    const activationCode = await this.commandBus.execute<UpdateActivationCodeCommand, ActivationCode>(command);
    return ActivationCodeDto.fromEntity(activationCode);
  }

  @Post('activate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'activateActivationCode',
    summary: 'Redeem an activation code',
    description:
      'Redeems a code for the caller, once: the code records who used it and the caller joins the Keycloak groups of its features. The new groups reach the caller in their next access token. When Keycloak fails the code stays free and the answer is 502 or 504.',
  })
  @ApiOkResponse({ type: ActivationCodeDto, description: 'The code, redeemed by the caller' })
  @ApiErrors({ 404: 'Activation code not found', 409: 'Activation code already used' })
  async activate(@CurrentUser() user: AuthenticatedUser, @Body() body: ActivateActivationCodeDto): Promise<ActivationCodeDto> {
    const userId = user.id;
    const roles = user.roles;
    const command = new ActivateActivationCodeCommand(body.code, userId, roles);
    const activationCode = await this.commandBus.execute<ActivateActivationCodeCommand, ActivationCode>(command);
    return ActivationCodeDto.fromEntity(activationCode);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    operationId: 'deleteActivationCode',
    summary: 'Delete an activation code',
    description:
      'Deletes a code nobody has redeemed, which revokes it. A redeemed code stays as the record of who used it. Only for administrators.',
  })
  @ApiParam({ name: 'id', description: 'Identifier of the activation code' })
  @ApiNoContentResponse({ description: 'The activation code was deleted' })
  @ApiErrors({
    403: 'Caller is not in the rmu-admin group',
    404: 'Activation code not found',
    409: 'The code was used (activation-code-used)',
  })
  async delete(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string): Promise<void> {
    await this.commandBus.execute<DeleteActivationCodeCommand, ActivationCode>(new DeleteActivationCodeCommand(id, user.id, user.roles));
  }
}
