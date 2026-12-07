import { ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, Min, IsObject, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateNested } from 'class-validator';
import { DISPLAY_NAME_MAX_LENGTH, DISPLAY_NAME_MIN_LENGTH, DISPLAY_NAME_PATTERN } from '../../../domain/services/display-name.js';

@ApiSchema({ description: 'The settings of the caller to change.' })
export class UpdateCurrentUserSettingsDto {
  @ApiPropertyOptional({ type: String, description: 'Measurement system used by the user', enum: ['metric', 'imperial'] })
  @IsOptional()
  @IsIn(['metric', 'imperial'])
  measurementSystem?: 'metric' | 'imperial';
}

@ApiSchema({ description: 'The fields of the profile of the caller to change. Those left out keep their value.' })
export class UpdateCurrentUserDto {
  @ApiPropertyOptional({
    description:
      'Display name in RMU, unique ignoring case: 3 to 32 letters, digits, spaces, dots, dashes and underscores, starting with a letter or a digit',
    example: 'alice',
  })
  @IsOptional()
  @IsString()
  @MinLength(DISPLAY_NAME_MIN_LENGTH)
  @MaxLength(DISPLAY_NAME_MAX_LENGTH)
  @Matches(DISPLAY_NAME_PATTERN)
  name?: string;

  @ApiPropertyOptional({ description: 'Settings to change', type: UpdateCurrentUserSettingsDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => UpdateCurrentUserSettingsDto)
  settings?: UpdateCurrentUserSettingsDto;

  @ApiPropertyOptional({ type: String, description: 'Address of the profile image. Null removes it', nullable: true })
  @IsOptional()
  @IsString()
  imageUrl?: string | null;

  @ApiPropertyOptional({ description: 'Version the client read (from the GET); a different stored version is a 409', example: 3 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  version?: number;
}
