import { ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsDateString, IsInt, IsOptional, IsIn, Matches, Min, IsString, MaxLength } from 'class-validator';
import { ACTIVATION_FEATURES, type ActivationFeature } from '../../../domain/aggregates/activation-code-props.js';

@ApiSchema({ description: 'The fields of an activation code to change. Those left out keep their value.' })
export class UpdateActivationCodeDto {
  @ApiPropertyOptional({ description: 'New value of the code: letters and digits, unique among all codes', example: 'ABCD1234' })
  @IsString()
  @IsOptional()
  @Matches(/^[a-zA-Z0-9]+$/)
  code?: string;

  @ApiPropertyOptional({
    description: 'Date after which the code can no longer be redeemed',
    example: '2026-12-31T23:59:59.000Z',
    format: 'date-time',
  })
  @IsDateString()
  @IsOptional()
  expiresAt?: string;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    description: 'Date the code was redeemed. Null makes a used code free again',
    example: '2026-06-01T12:00:00.000Z',
    nullable: true,
  })
  @IsDateString()
  @IsOptional()
  activatedAt?: string | null;

  @ApiPropertyOptional({
    description: 'Features the code gives access to: each one is a rule book',
    example: ['core-law'],
    enum: ACTIVATION_FEATURES,
    type: [String],
  })
  @IsArray()
  @IsIn(ACTIVATION_FEATURES, { each: true })
  @IsOptional()
  features?: ActivationFeature[];

  @ApiPropertyOptional({
    description: 'Note of the administrator: who the code was given to, or why',
    example: 'Club night, table 2',
    maxLength: 200,
    nullable: true,
    type: String,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string | null;

  @ApiPropertyOptional({ description: 'Version the client read (from the GET); a different stored version is a 409', example: 3 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  version?: number;
}
