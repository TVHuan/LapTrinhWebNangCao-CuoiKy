import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Industry } from './entities/industry.entity';
import { Location } from './entities/location.entity';
import { Position } from './entities/position.entity';
import { Skill } from './entities/skill.entity';
import { MetaController } from './meta.controller';
import { MetaService } from './meta.service';
import { WorkModeCatalog } from './entities/work-mode.entity';
import { CatalogAdminService } from './catalog-admin.service';

@Module({
  imports: [TypeOrmModule.forFeature([Skill, Industry, Location, WorkModeCatalog, Position])],
  controllers: [MetaController],
  providers: [MetaService, CatalogAdminService],
  exports: [CatalogAdminService],
})
export class MetaModule {}
