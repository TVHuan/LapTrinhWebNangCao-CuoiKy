import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CloudinaryModule } from '../../infrastructure/cloudinary/cloudinary.module';
import { CvDocument } from '../cvs/entities/cv-document.entity';
import { CvFile } from '../cvs/entities/cv-file.entity';
import { Job } from '../jobs/entities/job.entity';
import { Position } from '../meta/entities/position.entity';
import { Skill } from '../meta/entities/skill.entity';
import { CandidateSkill } from '../profiles/entities/candidate-skill.entity';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { AiSettingsController } from './ai-settings.controller';
import { AiSettingsService } from './ai-settings.service';
import { AiProviderSetting } from './entities/ai-provider-setting.entity';
import { MultiLlmProvider } from './providers/multi-llm.provider';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AiProviderSetting,
      CvDocument,
      CvFile,
      Job,
      Position,
      Skill,
      CandidateSkill,
    ]),
    CloudinaryModule,
  ],
  controllers: [AiController, AiSettingsController],
  providers: [MultiLlmProvider, AiSettingsService, AiService],
  exports: [AiService, AiSettingsService],
})
export class AiModule {}
