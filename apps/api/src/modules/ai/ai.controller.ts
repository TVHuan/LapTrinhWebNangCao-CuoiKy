import { Body, Controller, Post, UploadedFile } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import {
  CV_MAX_MB,
  Role,
  evaluateCvRequestSchema,
  evaluateJobMatchRequestSchema,
  type CvReviewResult,
  type JobMatchEvaluationResult,
  type Locale,
} from '@ltwnc/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Lang } from '../../common/decorators/lang.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { SingleFileUpload } from '../../common/files/single-file-upload';
import type { UploadedPdfLike } from '../../common/files/pdf-file';
import type { RequestUser } from '../../common/types/request-user';
import { AiService } from './ai.service';

export class EvaluateCvDto extends createZodDto(evaluateCvRequestSchema) {}
export class EvaluateJobMatchDto extends createZodDto(evaluateJobMatchRequestSchema) {}
export class EvaluateJobMatchUploadDto extends createZodDto(z.object({ jobId: z.uuid() })) {}

@ApiTags('AI Evaluation')
@ApiBearerAuth()
@Roles(Role.CANDIDATE)
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('evaluate-cv')
  @ApiOperation({
    summary: 'AI đánh giá CV toàn diện (ATS + nhận xét + gợi ý vị trí phù hợp)',
  })
  evaluateCv(
    @CurrentUser() user: RequestUser,
    @Lang() lang: Locale,
    @Body() dto: EvaluateCvDto,
  ): Promise<CvReviewResult> {
    return this.aiService.evaluateCv(user.id, dto, lang);
  }

  @Post('evaluate-job-match')
  @ApiOperation({
    summary: 'AI đánh giá mức độ phù hợp giữa CV (online hoặc đã tải lên) và tin tuyển dụng',
  })
  evaluateJobMatch(
    @CurrentUser() user: RequestUser,
    @Lang() lang: Locale,
    @Body() dto: EvaluateJobMatchDto,
  ): Promise<JobMatchEvaluationResult> {
    return this.aiService.evaluateJobMatch(user.id, dto, lang);
  }

  @Post('evaluate-job-match-upload')
  @SingleFileUpload(CV_MAX_MB)
  @ApiOperation({
    summary: 'AI đánh giá mức độ phù hợp bằng tệp PDF tải trực tiếp từ máy tính',
  })
  evaluateJobMatchUpload(
    @CurrentUser() user: RequestUser,
    @Lang() lang: Locale,
    @Body() dto: EvaluateJobMatchUploadDto,
    @UploadedFile() file: UploadedPdfLike | undefined,
  ): Promise<JobMatchEvaluationResult> {
    return this.aiService.evaluateJobMatch(user.id, { jobId: dto.jobId }, lang, file);
  }
}
