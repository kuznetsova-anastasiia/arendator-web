import { Controller, Get, Header } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { Public } from '../auth/decorators/auth.decorators.js';
import { type City, CITIES } from './cities.js';

@ApiTags('dictionaries')
@Public()
@Controller('dictionaries')
export class DictionariesController {
  @Get('cities')
  @Header('Cache-Control', 'public, max-age=3600')
  @ApiOkResponse({
    description: 'Cities and their districts with names in uk and en',
  })
  cities(): City[] {
    return CITIES;
  }
}
