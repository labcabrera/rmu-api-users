import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { IsArray, IsDateString, IsIn, IsInt, Min, Max, IsOptional, IsString, MaxLength } from 'class-validator';
import { ACTIVATION_FEATURES, MAX_CODES_PER_REQUEST, type ActivationFeature } from '../../../domain/aggregates/activation-code-props.js';

@ApiSchema({ description: 'The activation codes to create: how many, for which features and until when.' })
export class CreateActivationCodeDto {
  @ApiPropertyOptional({
    description: 'Date after which the codes can no longer be redeemed. Without it they do not expire',
    example: '2026-12-31T23:59:59.000Z',
    format: 'date-time',
  })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiProperty({
    description: 'Features the codes give access to: each one is a rule book',
    example: ['core-law'],
    enum: ACTIVATION_FEATURES,
    type: [String],
  })
  @IsArray()
  @IsIn(ACTIVATION_FEATURES, { each: true })
  features: ActivationFeature[];

  @ApiPropertyOptional({ description: 'Number of codes to create', example: 1, default: 1, minimum: 1, maximum: MAX_CODES_PER_REQUEST })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MAX_CODES_PER_REQUEST)
  count?: number;

  @ApiPropertyOptional({
    description: 'Note of the administrator: who the code was given to, or why',
    example: 'Club night, table 2',
    maxLength: 200,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;
}
