import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

@ApiSchema({ description: 'A friendship request to another user.' })
export class CreateFriendshipRequestDto {
  @ApiProperty({
    description:
      'Exact display name (case-insensitive) of the user receiving the request; email addresses and Keycloak usernames find nobody',
    example: 'alice',
  })
  @IsString()
  @MaxLength(254)
  addresseeName: string;

  @ApiPropertyOptional({
    type: String,
    description: 'Text the addressee reads with the request',
    example: 'Want to connect?',
    maxLength: 500,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  message?: string | null;
}
