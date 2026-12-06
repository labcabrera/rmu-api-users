import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

@ApiSchema({ description: 'The activation code to check or to redeem.' })
export class ActivateActivationCodeDto {
  @ApiProperty({ description: 'Value of the code: letters and digits', example: 'ABCD1234' })
  @IsString()
  @Matches(/^[a-zA-Z0-9]+$/)
  code: string;
}
