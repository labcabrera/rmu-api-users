import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsString, IsBoolean, IsArray, IsOptional, ValidateNested } from 'class-validator';
import { User } from '../../../domain/aggregates/user.js';
import { UserSettingsDto } from './user-settings.dto.js';

@ApiSchema({ description: 'The RMU profile of a user: what Keycloak says about the account and what the user chose in RMU.' })
export class UserDto {
  @ApiProperty({
    description: 'Unique identifier of the user: the subject of their access tokens',
    example: 'b9d2b52d-5b4d-4ab7-a59d-93bb67e32ce1',
  })
  @IsString()
  id: string;

  @ApiProperty({ description: 'Display name of the user in RMU, unique ignoring case', example: 'alice' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Email address of the account, from the access token. Empty when the token has none' })
  @IsString()
  email: string;

  @ApiProperty({ description: 'Whether Keycloak has verified the email address', type: Boolean, example: true })
  @IsBoolean()
  emailVerified: boolean;

  @ApiProperty({ description: 'Whether the account can sign in', type: Boolean, example: true })
  @IsBoolean()
  enabled: boolean;

  @ApiProperty({
    description: 'Keycloak groups of the user, which decide what they may do and which rule books they read',
    type: [String],
    example: ['rmu-user', 'rmu-core-law'],
  })
  @IsArray()
  @IsString({ each: true })
  features: string[];

  @ApiProperty({ description: 'Settings the user chose', type: UserSettingsDto })
  @ValidateNested()
  @Type(() => UserSettingsDto)
  settings: UserSettingsDto;

  @ApiProperty({ type: String, description: 'Address of the profile image. Null when the user has none', nullable: true, example: null })
  @IsOptional()
  @IsString()
  imageUrl?: string | null;

  @ApiProperty({ description: 'How the user signs in: local (username/password) or the identity provider alias', example: 'local' })
  identityProvider: string;

  @ApiProperty({ type: String, description: 'Given name, from the access token', nullable: true, example: 'Alice' })
  firstName: string | null;

  @ApiProperty({ type: String, description: 'Family name, from the access token', nullable: true, example: 'Liddell' })
  lastName: string | null;

  @ApiProperty({
    description: 'Last time the user opened RMU, recorded at most once per hour',
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-10-19T10:00:00.000Z',
  })
  lastLoginAt: Date | null;

  @ApiProperty({ description: 'When the profile was created', type: String, format: 'date-time', example: '2026-10-19T10:00:00.000Z' })
  @IsOptional()
  createdAt: Date;

  @ApiProperty({
    description: 'Last change of the profile. Null when it never changed',
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
  })
  @IsOptional()
  updatedAt: Date | null;

  @ApiProperty({ description: 'Version of optimistic concurrency: send it back in the PATCH to detect a concurrent change', example: 0 })
  version: number;

  static fromEntity(user: User): UserDto {
    const dto = new UserDto();
    dto.id = user.id;
    dto.name = user.name;
    dto.email = user.email;
    dto.emailVerified = user.emailVerified;
    dto.enabled = user.enabled;
    dto.features = user.features;
    dto.settings = UserSettingsDto.fromEntity(user.settings);
    dto.imageUrl = user.imageUrl;
    dto.identityProvider = user.identityProvider;
    dto.firstName = user.firstName;
    dto.lastName = user.lastName;
    dto.lastLoginAt = user.lastLoginAt;
    dto.createdAt = user.createdAt;
    dto.updatedAt = user.updatedAt;
    dto.version = user.version;
    return dto;
  }
}
