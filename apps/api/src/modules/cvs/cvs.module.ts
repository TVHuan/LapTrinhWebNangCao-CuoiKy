import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CloudinaryModule } from '../../infrastructure/cloudinary/cloudinary.module';
import { CvDocumentsController } from './cv-documents.controller';
import { CvDocumentsService } from './cv-documents.service';
import { CvsController } from './cvs.controller';
import { CvsService } from './cvs.service';
import { CvDocument } from './entities/cv-document.entity';
import { CvFile } from './entities/cv-file.entity';
import { FilesController } from './files.controller';

@Module({
  imports: [TypeOrmModule.forFeature([CvFile, CvDocument]), CloudinaryModule],
  controllers: [CvsController, CvDocumentsController, FilesController],
  providers: [CvsService, CvDocumentsService],
  exports: [CvsService, CvDocumentsService],
})
export class CvsModule {}
