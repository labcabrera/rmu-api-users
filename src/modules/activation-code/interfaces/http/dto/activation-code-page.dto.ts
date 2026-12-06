import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { Page } from '../../../../shared/application/pagination/page.js';
import { PaginationDto } from '../../../../shared/interfaces/http/dto/page.dto.js';
import { ActivationCode } from '../../../domain/aggregates/activation-code.js';
import { ActivationCodeDto } from './activation-code.dto.js';

@ApiSchema({ description: 'A page of activation codes.' })
export class ActivationCodePageDto {
  @ApiProperty({ type: [ActivationCodeDto], description: 'The activation codes of the page' })
  content: ActivationCodeDto[];

  @ApiProperty({ type: PaginationDto, description: 'Position of the page in the collection' })
  pagination: PaginationDto;

  static fromPage(page: Page<ActivationCode>): ActivationCodePageDto {
    const dto = new ActivationCodePageDto();
    dto.content = page.content.map(activationCode => ActivationCodeDto.fromEntity(activationCode));
    dto.pagination = page.pagination;
    return dto;
  }
}
