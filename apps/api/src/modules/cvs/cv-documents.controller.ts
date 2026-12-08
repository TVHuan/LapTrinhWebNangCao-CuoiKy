import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UploadedFile,
} from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CV_MAX_MB, Role, type CvDocument } from '@ltwnc/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { UploadedPdfLike } from '../../common/files/pdf-file';
import { SingleFileUpload } from '../../common/files/single-file-upload';
import { ApiErrorResponses } from '../../common/swagger/api-response.decorators';
import type { RequestUser } from '../../common/types/request-user';
import { CvDocumentsService } from './cv-documents.service';
import { CreateCvDocumentDto, UpdateCvDocumentDto } from './dto/cv-document.dto';

const OWN_DOC_ERRORS = [
  HttpStatus.BAD_REQUEST,
  HttpStatus.UNAUTHORIZED,
  HttpStatus.FORBIDDEN,
  HttpStatus.NOT_FOUND,
];

@ApiTags('Candidate – CV Studio')
@ApiBearerAuth()
@Roles(Role.CANDIDATE)
@Controller('me/cv-documents')
export class CvDocumentsController {
  constructor(private readonly cvDocumentsService: CvDocumentsService) {}

  @Get()
  @ApiOperation({ summary: 'Danh sách CV tạo trên InternPath, mới cập nhật lên trước' })
  @ApiErrorResponses(HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN)
  list(@CurrentUser() user: RequestUser): Promise<CvDocument[]> {
    return this.cvDocumentsService.list(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Chi tiết một bản thiết kế CV của ứng viên' })
  @ApiErrorResponses(...OWN_DOC_ERRORS)
  findOne(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CvDocument> {
    return this.cvDocumentsService.findOne(user.id, id);
  }

  @Post()
  @ApiOperation({ summary: 'Tạo bản thiết kế CV mới (Template hoặc Canvas)' })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN)
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateCvDocumentDto): Promise<CvDocument> {
    return this.cvDocumentsService.create(user.id, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cập nhật nội dung, giao diện hoặc khối Canvas của CV' })
  @ApiErrorResponses(...OWN_DOC_ERRORS)
  update(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCvDocumentDto,
  ): Promise<CvDocument> {
    return this.cvDocumentsService.update(user.id, id, dto);
  }

  @Post(':id/duplicate')
  @ApiOperation({ summary: 'Nhân bản một CV hiện có' })
  @ApiErrorResponses(...OWN_DOC_ERRORS)
  duplicate(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CvDocument> {
    return this.cvDocumentsService.duplicate(user.id, id);
  }

  @Post(':id/publish-pdf')
  @SingleFileUpload(CV_MAX_MB)
  @ApiOperation({ summary: 'Xuất bản bản PDF từ CV Studio vào thư viện CV để ứng tuyển' })
  @ApiErrorResponses(...OWN_DOC_ERRORS, HttpStatus.SERVICE_UNAVAILABLE)
  publishPdf(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: UploadedPdfLike | undefined,
  ): Promise<CvDocument> {
    return this.cvDocumentsService.publishPdf(user.id, id, file);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa bản thiết kế CV (không xóa PDF đã gắn vào đơn đã nộp)' })
  @ApiNoContentResponse()
  @ApiErrorResponses(...OWN_DOC_ERRORS)
  remove(@CurrentUser() user: RequestUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.cvDocumentsService.remove(user.id, id);
  }
}
