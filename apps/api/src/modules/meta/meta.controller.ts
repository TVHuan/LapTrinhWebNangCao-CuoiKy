import { Controller, Get, Header, Query } from '@nestjs/common';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  LOCALES,
  type IndustryItem,
  type Locale,
  type LocationItem,
  type PositionItem,
  type SkillItem,
} from '@ltwnc/shared';
import { Lang } from '../../common/decorators/lang.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { ApiDataResponse } from '../../common/swagger/api-response.decorators';
import {
  IndustryItemDto,
  LocationItemDto,
  PositionItemDto,
  SkillItemDto,
  WorkModeItemDto,
} from './dto/meta.dto';
import { MetaService } from './meta.service';

/** Next caches by tag; browsers must revalidate after administrators edit catalogs. */
const CATALOG_CACHE_CONTROL = 'public, max-age=0, must-revalidate';
export class SkillsQueryDto extends createZodDto(z.object({ industryId: z.uuid().optional() })) {}

@ApiTags('Meta')
@ApiQuery({ name: 'lang', enum: LOCALES, required: false })
@Public()
@Controller('meta')
export class MetaController {
  constructor(private readonly metaService: MetaService) {}

  @Get('skills')
  @Header('Cache-Control', CATALOG_CACHE_CONTROL)
  @ApiOperation({ summary: 'Danh sách kỹ năng, xếp theo tên' })
  @ApiDataResponse(SkillItemDto, { isArray: true })
  skills(@Lang() lang: Locale, @Query() query: SkillsQueryDto): Promise<SkillItem[]> {
    return this.metaService.listSkills(lang, query.industryId);
  }

  @Get('industries')
  @Header('Cache-Control', CATALOG_CACHE_CONTROL)
  @ApiOperation({ summary: 'Danh sách ngành, xếp theo tên' })
  @ApiDataResponse(IndustryItemDto, { isArray: true })
  industries(@Lang() lang: Locale): Promise<IndustryItem[]> {
    return this.metaService.listIndustries(lang);
  }

  @Get('locations')
  @Header('Cache-Control', CATALOG_CACHE_CONTROL)
  @ApiOperation({ summary: 'Danh sách địa điểm do Admin quản lý, xếp theo tên' })
  @ApiDataResponse(LocationItemDto, { isArray: true })
  locations(@Lang() lang: Locale): Promise<LocationItem[]> {
    return this.metaService.listLocations(lang);
  }

  @Get('work-modes')
  @ApiDataResponse(WorkModeItemDto, { isArray: true })
  @Header('Cache-Control', CATALOG_CACHE_CONTROL)
  workModes(@Lang() lang: Locale) {
    return this.metaService.listWorkModes(lang);
  }

  @Get('positions')
  @Header('Cache-Control', CATALOG_CACHE_CONTROL)
  @ApiOperation({ summary: 'Danh sách vị trí công việc, xếp theo tên' })
  @ApiDataResponse(PositionItemDto, { isArray: true })
  positions(@Lang() lang: Locale, @Query() query: SkillsQueryDto): Promise<PositionItem[]> {
    return this.metaService.listPositions(lang, query.industryId);
  }
}
