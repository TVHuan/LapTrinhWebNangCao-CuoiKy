import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiParam } from '@nestjs/swagger';
import { catalogInputSchema, catalogKindSchema, Role } from '@ltwnc/shared';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { Roles } from '../../common/decorators/roles.decorator';
import { ApiDataResponse } from '../../common/swagger/api-response.decorators';
import { CatalogAdminService } from '../meta/catalog-admin.service';

export class CatalogInputDto extends createZodDto(catalogInputSchema) {}
export class AdminCatalogItemDto extends createZodDto(
  z.object({
    id: z.uuid(),
    key: z.string(),
    nameVi: z.string(),
    nameEn: z.string(),
    industryId: z.uuid().nullable(),
  }),
) {}

@ApiTags('Admin – Catalogs')
@ApiBearerAuth()
@ApiParam({ name: 'kind', enum: catalogKindSchema.options })
@Roles(Role.ADMIN)
@Controller('admin/catalogs')
export class AdminCatalogsController {
  constructor(private readonly catalogs: CatalogAdminService) {}

  @Get(':kind')
  @ApiDataResponse(AdminCatalogItemDto, { isArray: true })
  list(@Param('kind') kind: string) {
    return this.catalogs.list(kind);
  }

  @Post(':kind')
  @ApiDataResponse(AdminCatalogItemDto, { status: 201 })
  create(@Param('kind') kind: string, @Body() input: CatalogInputDto) {
    return this.catalogs.save(kind, input);
  }

  @Patch(':kind/:id')
  @ApiDataResponse(AdminCatalogItemDto)
  update(
    @Param('kind') kind: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: CatalogInputDto,
  ) {
    return this.catalogs.save(kind, input, id);
  }

  @Delete(':kind/:id')
  @HttpCode(204)
  remove(@Param('kind') kind: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.catalogs.remove(kind, id);
  }
}
