import { ApiProperty, ApiSchema } from '@nestjs/swagger';

@ApiSchema({ description: 'An error of the API.' })
export class ErrorDto {
  @ApiProperty({ description: 'HTTP status code', example: 404 })
  statusCode: number;

  @ApiProperty({ description: 'Error class', example: 'NotFoundError' })
  error: string;

  @ApiProperty({
    description:
      'Stable error code for clients: not-found, forbidden, validation, bad-request, conflict, version-conflict, duplicate-key...',
    example: 'not-found',
  })
  code: string;

  @ApiProperty({
    description: 'Error message; a list of messages for request validation errors',
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: 'Friendship 2d7f1e0c-8c5d-4e91-9c1b-4e0c0cf7211e not found',
  })
  message: string | string[];

  @ApiProperty({ description: 'When the error happened', example: '2026-05-14T10:00:00.000Z' })
  timestamp: string;

  @ApiProperty({ description: 'Request path, without the query string', example: '/v1/friendships/2d7f1e0c-8c5d-4e91-9c1b-4e0c0cf7211e' })
  path: string;
}
