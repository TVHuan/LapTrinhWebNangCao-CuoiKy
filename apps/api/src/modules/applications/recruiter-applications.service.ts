import { ApplicationStatusHistory } from './entities/application-status-history.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  ApplicationActor,
  ErrorCode,
  NotificationType,
  type ApplicationNote as ApplicationNoteDto,
  type ChangeApplicationStatusInput,
  type CreateApplicationNoteInput,
  type Locale,
  type Paginated,
  type PaginationQuery,
  type RecruiterApplication,
  type CompanyApplicationsQuery,
  type RecruiterApplicationListItem,
  type RecruiterApplicationsQuery,
  type RecruiterCompanyApplicationListItem,
} from '@ltwnc/shared';
import { Repository } from 'typeorm';
import { AppException } from '../../common/exceptions/app.exception';
import { localizedText } from '../../common/utils/localized-text';
import { paginate, toSkipTake } from '../../common/utils/paginate';
import { Job } from '../jobs/entities/job.entity';
import { ApplicationStatusEmailService } from './application-status-email.service';
import { ApplicationTransitionService } from './application-transition.service';
import { toNotes, toRecruiterApplication } from './application.mapper';
import { ApplicationNote } from './entities/application-note.entity';
import { Application } from './entities/application.entity';

/**
 * Đơn ứng tuyển phía nhà tuyển dụng: chỉ đơn nộp vào tin của công ty mình. Đơn hay tin của công ty
 * khác trả 404 như không tồn tại (mục 2 của đặc tả). Trạng thái công ty và tin không chặn việc xử lý
 * đơn đã có: đóng tin hay bị thu hồi duyệt chỉ ngừng nhận đơn mới, ứng viên vẫn cần nhận kết quả.
 */
@Injectable()
export class RecruiterApplicationsService {
  constructor(
    @InjectRepository(Application) private readonly applications: Repository<Application>,
    @InjectRepository(Job) private readonly jobs: Repository<Job>,
    @InjectRepository(ApplicationNote) private readonly notes: Repository<ApplicationNote>,
    private readonly transitions: ApplicationTransitionService,
    private readonly statusEmails: ApplicationStatusEmailService,
  ) {}

  /** Đơn của một tin, mới nộp lên trước; lọc theo `status`. */
  async listForJob(
    companyId: string | null,
    jobId: string,
    query: RecruiterApplicationsQuery,
  ): Promise<Paginated<RecruiterApplicationListItem>> {
    const owned = await this.jobs.existsBy({ id: jobId, companyId: requireCompany(companyId) });
    if (!owned) throw new AppException(ErrorCode.NOT_FOUND);
    // Mỗi đơn có thêm `job` (cùng một tin); client cũ bỏ qua trường thừa.
    return this.listRows({ jobId }, query, 'vi');
  }

  /**
   * Mọi đơn vào các tin của công ty, mới nộp lên trước; lọc theo tin, trạng thái, từ khoá (tên
   * hoặc email ứng viên). Mỗi đơn kèm tên tin theo `lang`.
   */
  async listForCompany(
    companyId: string | null,
    query: CompanyApplicationsQuery,
    lang: Locale,
  ): Promise<Paginated<RecruiterCompanyApplicationListItem>> {
    return this.listRows(
      { companyId: requireCompany(companyId), jobId: query.jobId, keyword: query.keyword },
      query,
      lang,
    );
  }

  private async listRows(
    filter: { jobId?: string; companyId?: string; keyword?: string },
    query: RecruiterApplicationsQuery,
    lang: Locale,
  ): Promise<Paginated<RecruiterCompanyApplicationListItem>> {
    const { skip, take } = toSkipTake(query);
    const builder = this.applications
      .createQueryBuilder('application')
      .innerJoin('application.cvFile', 'cv')
      .innerJoin('application.job', 'job')
      .select('application.id', 'id')
      .addSelect('application.status', 'status')
      .addSelect('application.submittedAt', 'submittedAt')
      .addSelect('application.updatedAt', 'updatedAt')
      .addSelect("application.profileSnapshot #>> '{candidate,name}'", 'name')
      .addSelect("application.profileSnapshot #>> '{candidate,email}'", 'email')
      .addSelect("application.profileSnapshot #>> '{candidate,avatarUrl}'", 'avatarUrl')
      .addSelect("application.profileSnapshot #>> '{profile,basic,headline}'", 'headline')
      .addSelect('cv.id', 'cvId')
      .addSelect('cv.originalName', 'originalName')
      .addSelect('job.id', 'jobId')
      .addSelect(
        `COALESCE(
          (SELECT t.title FROM job_translations t WHERE t.job_id = job.id AND t.locale = :lang),
          (SELECT t.title FROM job_translations t WHERE t.job_id = job.id ORDER BY t.locale DESC LIMIT 1)
        )`,
        'jobTitle',
      )
      .setParameter('lang', lang)
      .where('1 = 1');
    if (filter.jobId) builder.andWhere('application.jobId = :jobId', { jobId: filter.jobId });
    if (filter.companyId)
      builder.andWhere('job.companyId = :companyId', { companyId: filter.companyId });
    if (filter.keyword) {
      builder.andWhere(
        `(application.profileSnapshot #>> '{candidate,name}' ILIKE :kw
          OR application.profileSnapshot #>> '{candidate,email}' ILIKE :kw)`,
        { kw: `%${filter.keyword.replace(/[%_\\]/g, (c) => `\\${c}`)}%` },
      );
    }
    if (query.status) builder.andWhere('application.status = :status', { status: query.status });
    type Row = {
      id: string;
      status: RecruiterApplicationListItem['status'];
      submittedAt: Date;
      updatedAt: Date;
      name: string;
      email: string;
      avatarUrl: string | null;
      headline: string | null;
      cvId: string;
      originalName: string;
      jobId: string;
      jobTitle: string | null;
    };
    const [total, rows] = await Promise.all([
      builder.clone().getCount(),
      builder
        .orderBy('application.submittedAt', 'DESC')
        .addOrderBy('application.id', 'ASC')
        .offset(skip)
        .limit(take)
        .getRawMany<Row>(),
    ]);
    return paginate(
      rows.map((row) => ({
        id: row.id,
        status: row.status,
        submittedAt: row.submittedAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        candidate: {
          name: row.name,
          email: row.email,
          avatarUrl: row.avatarUrl,
          headline: row.headline,
        },
        cv: { id: row.cvId, originalName: row.originalName },
        job: { id: row.jobId, title: row.jobTitle ?? '' },
      })),
      total,
      query,
    );
  }

  async get(companyId: string | null, id: string, lang: Locale): Promise<RecruiterApplication> {
    const application = await this.findOwned(companyId, id);
    const total = await this.notes.countBy({ applicationId: id });
    return {
      ...toRecruiterApplication(application, lang),
      notesMeta: paginate([], total, { page: 1, limit: 20 }).meta,
    };
  }

  /** Đổi trạng thái theo bảng mục 5.4; `note` ghi vào lịch sử, ứng viên cũng thấy. */
  async changeStatus(
    recruiterId: string,
    companyId: string | null,
    id: string,
    input: ChangeApplicationStatusInput,
    lang: Locale,
  ): Promise<RecruiterApplication> {
    const application = await this.findOwned(companyId, id, false);
    await this.transitions.transition({
      application,
      to: input.to,
      actor: ApplicationActor.RECRUITER,
      changedById: recruiterId,
      note: input.note ?? null,
      interview: input.interview ?? null,
      notify: {
        userId: application.candidateId,
        payload: {
          type: NotificationType.APPLICATION_STATUS_CHANGED,
          data: {
            applicationId: application.id,
            jobId: application.jobId,
            jobTitle: localizedText(application.job?.translations, 'title'),
            fromStatus: application.status,
            toStatus: input.to,
            note: input.note ?? null,
            candidateName: null,
          },
        },
      },
    });
    // Sau khi đổi trạng thái đã commit (409 thì đã ném lỗi ở trên, không tới đây).
    this.statusEmails.notify(application, input.to, input.note ?? null, input.interview ?? null);
    return this.get(companyId, id, lang);
  }

  /** Ghi chú nội bộ của đơn, mới nhất lên trước. */
  async listNotes(
    companyId: string | null,
    id: string,
    query: PaginationQuery = { page: 1, limit: 20 },
  ): Promise<Paginated<ApplicationNoteDto>> {
    await this.assertOwned(companyId, id);
    const { skip, take } = toSkipTake(query);
    const [rows, total] = await this.notes.findAndCount({
      where: { applicationId: id },
      relations: { author: true },
      order: { createdAt: 'DESC', id: 'ASC' },
      skip,
      take,
    });
    return paginate(toNotes(rows), total, query);
  }

  /** Thêm ghi chú nội bộ; trả ghi chú vừa tạo, không nạp lại toàn bộ lịch sử. */
  async addNote(
    recruiterId: string,
    companyId: string | null,
    id: string,
    input: CreateApplicationNoteInput,
  ): Promise<ApplicationNoteDto> {
    await this.assertOwned(companyId, id);
    const inserted = await this.notes.save(
      this.notes.create({ applicationId: id, authorId: recruiterId, content: input.content }),
    );
    const note = toNotes([
      await this.notes.findOneOrFail({ where: { id: inserted.id }, relations: { author: true } }),
    ])[0];
    if (!note) throw new AppException(ErrorCode.INTERNAL_ERROR);
    return note;
  }

  /** Đơn vào tin của công ty mình; không thì 404. Nhẹ hơn findOwned khi không cần dữ liệu đơn. */
  private async assertOwned(companyId: string | null, id: string): Promise<void> {
    const owned = await this.applications.existsBy({
      id,
      job: { companyId: requireCompany(companyId) },
    });
    if (!owned) throw new AppException(ErrorCode.NOT_FOUND);
  }

  private async findOwned(
    companyId: string | null,
    id: string,
    detail = true,
  ): Promise<Application> {
    const application = await this.applications.findOne({
      where: { id, job: { companyId: requireCompany(companyId) } },
      relations: {
        job: { translations: true, company: { translations: true } },
        cvFile: true,
      },
    });
    if (!application) throw new AppException(ErrorCode.NOT_FOUND);
    if (detail) {
      const [history, notes] = await Promise.all([
        this.applications.manager
          .getRepository(ApplicationStatusHistory)
          .find({ where: { applicationId: id } }),
        this.notes.find({
          where: { applicationId: id },
          relations: { author: true },
          order: { createdAt: 'DESC', id: 'ASC' },
          take: 20,
        }),
      ]);
      Object.assign(application, { history, notes });
    }
    return application;
  }
}

/** Nhà tuyển dụng luôn có công ty (tạo cùng lúc đăng ký); thiếu là token không hợp lệ. */
function requireCompany(companyId: string | null): string {
  if (!companyId) throw new AppException(ErrorCode.FORBIDDEN);
  return companyId;
}
