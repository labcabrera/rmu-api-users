import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { Page } from '../../../../shared/application/pagination/page.js';
import { PaginationDto } from '../../../../shared/interfaces/http/dto/page.dto.js';
import { User } from '../../../domain/aggregates/user.js';
import { UserDto } from './user.dto.js';

@ApiSchema({ description: 'A page of user profiles.' })
export class UserPageDto {
  @ApiProperty({ type: [UserDto], description: 'The profiles of the page' })
  content: UserDto[];

  @ApiProperty({ type: PaginationDto, description: 'Position of the page in the collection' })
  pagination: PaginationDto;

  static fromPage(page: Page<User>): UserPageDto {
    const dto = new UserPageDto();
    dto.content = page.content.map(user => UserDto.fromEntity(user));
    dto.pagination = page.pagination;
    return dto;
  }
}
