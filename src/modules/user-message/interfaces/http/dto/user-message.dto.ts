import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { UserMessage } from '../../../domain/aggregates/user-message.js';
import { MESSAGE_TYPES } from '../../../domain/value-objects/message-type.vo.js';
import type { MessageType } from '../../../domain/value-objects/message-type.vo.js';

@ApiSchema({ description: 'A message a user received.' })
export class UserMessageDto {
  @ApiProperty({ description: 'Unique identifier of the message', example: '2d7f1e0c-8c5d-4e91-9c1b-4e0c0cf7211e' })
  @IsString()
  id: string;

  @ApiProperty({ description: 'Identifier of the user that received the message', example: 'b9d2b52d-5b4d-4ab7-a59d-93bb67e32ce1' })
  userId: string;

  @ApiProperty({ description: 'Identifier of the user that sent the message', example: 'a1b2c3d4-1234-5678-9abc-def012345678' })
  from: string;

  @ApiProperty({ description: 'Message text', example: 'Your activation code has been redeemed' })
  message: string;

  @ApiProperty({
    type: String,
    description: 'Kind of message: a plain notice or one that asks for attention',
    enum: MESSAGE_TYPES,
    example: 'info',
  })
  type: MessageType;

  @ApiPropertyOptional({
    description: 'Date when the message was read. Null means unread',
    example: '2026-05-14T10:30:00.000Z',
    nullable: true,
    type: String,
    format: 'date-time',
  })
  readed: Date | null;

  @ApiProperty({
    description: 'Date when the message was created',
    example: '2026-05-14T10:00:00.000Z',
    type: String,
    format: 'date-time',
  })
  createdAt: Date;

  @ApiProperty({ description: 'Version of the stored message, which grows with each change', example: 0 })
  version: number;

  static fromEntity(message: UserMessage): UserMessageDto {
    const dto = new UserMessageDto();
    dto.id = message.id;
    dto.userId = message.userId;
    dto.from = message.from;
    dto.message = message.message;
    dto.type = message.type;
    dto.readed = message.readed;
    dto.createdAt = message.createdAt;
    dto.version = message.version;
    return dto;
  }
}
