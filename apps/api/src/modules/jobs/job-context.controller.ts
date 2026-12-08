import { ApiDataResponse, ApiErrorResponses } from '../../common/swagger/api-response.decorators';
import { JobViewerContextDto } from '../../common/swagger/public.dto';
import { Controller, Get, Param, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role, type Locale, type JobViewerContext } from '@ltwnc/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Lang } from '../../common/decorators/lang.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { RequestUser } from '../../common/types/request-user';
import { CvDocumentsService } from '../cvs/cv-documents.service';
import { CvsService } from '../cvs/cvs.service';
import { PublicJobsService } from './public-jobs.service';

@Controller('me/jobs')
@ApiTags('Candidate – Job context')
@ApiBearerAuth()
@Roles(Role.CANDIDATE)
export class JobContextController {
  constructor(
    private readonly jobs: PublicJobsService,
    private readonly cvs: CvsService,
    private readonly cvDocuments: CvDocumentsService,
  ) {}
  @Get(':slug/context')
  @ApiOperation({
    summary: 'Personalized job flags and application readiness without public content',
  })
  @ApiDataResponse(JobViewerContextDto)
  @ApiErrorResponses(HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  async get(
    @CurrentUser() user: RequestUser,
    @Param('slug') slug: string,
    @Lang() lang: Locale,
  ): Promise<JobViewerContext> {
    const [job, cvs, docs] = await Promise.all([
      this.jobs.viewerContext(slug, lang, user),
      this.cvs.list(user.id),
      this.cvDocuments.list(user.id),
    ]);
    return {
      ...job,
      role: Role.CANDIDATE,
      canApply: true,
      cvs,
      cvDocuments: docs.map((d) => ({
        id: d.id,
        title: d.title,
        mode: d.mode,
        templateKey: d.templateKey,
        updatedAt: d.updatedAt,
        publishedCvFileId: d.publishedCvFileId,
      })),
    };
  }
}
