import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

@ApiSchema({ description: 'Whether the account of a user is enabled.' })
export class UpdateUserDto {
  @ApiProperty({ description: 'Whether the account can sign in', example: false })
  @IsBoolean()
  enabled: boolean;
}
