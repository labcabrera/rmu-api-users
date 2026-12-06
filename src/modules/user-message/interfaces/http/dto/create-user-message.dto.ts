import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsIn, IsString, MaxLength } from 'class-validator';
import { MESSAGE_TYPES } from '../../../domain/value-objects/message-type.vo.js';
import type { MessageType } from '../../../domain/value-objects/message-type.vo.js';

@ApiSchema({ description: 'A message to send to a user.' })
export class CreateUserMessageDto {
  @ApiProperty({ description: 'Message text', example: 'Your activation code has been redeemed', maxLength: 1000 })
  @IsString()
  @MaxLength(1000)
  message: string;

  @ApiProperty({ description: 'Identifier of the user that receives the message', example: 'b9d2b52d-5b4d-4ab7-a59d-93bb67e32ce1' })
  @IsString()
  recipientId: string;

  @ApiProperty({
    type: String,
    description: 'Kind of message: a plain notice or one that asks for attention',
    enum: MESSAGE_TYPES,
    example: 'info',
  })
  @IsIn(MESSAGE_TYPES)
  type: MessageType;
}
