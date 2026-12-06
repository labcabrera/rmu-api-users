import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { Page } from '../../../../shared/application/pagination/page.js';
import { PaginationDto } from '../../../../shared/interfaces/http/dto/page.dto.js';
import { Friendship } from '../../../domain/aggregates/friendship.js';
import { FriendshipDto } from './friendship.dto.js';

@ApiSchema({ description: 'A page of friendships.' })
export class FriendshipPageDto {
  @ApiProperty({ type: [FriendshipDto], description: 'The friendships of the page' })
  content: FriendshipDto[];

  @ApiProperty({ type: PaginationDto, description: 'Position of the page in the collection' })
  pagination: PaginationDto;

  static fromPage(page: Page<Friendship>): FriendshipPageDto {
    const dto = new FriendshipPageDto();
    dto.content = page.content.map(friendship => FriendshipDto.fromEntity(friendship));
    dto.pagination = page.pagination;
    return dto;
  }
}
