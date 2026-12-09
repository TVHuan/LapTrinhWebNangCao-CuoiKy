import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import request from 'supertest';
import type { App } from 'supertest/types';
import { randomUUID } from 'node:crypto';
import {
  CompanyStatus,
  JobStatus,
  type PublicPageIdentity,
  type CandidateProfile,
  type JobViewerContext,
  type RecommendedJob,
  type RecruiterStats,
  type RecruiterApplication,
  type ApplicationNote as ApplicationNoteDto,
  type Paginated,
  type AuthResponse,
} from '@ltwnc/shared';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { seedCatalogs } from '../src/database/seeds/catalogs.seed';
import { Company } from '../src/modules/companies/entities/company.entity';
import { Job } from '../src/modules/jobs/entities/job.entity';
import { JobTranslation } from '../src/modules/jobs/entities/job-translation.entity';
import { JobSkill } from '../src/modules/jobs/entities/job-skill.entity';
import { Skill } from '../src/modules/meta/entities/skill.entity';
import { ProfilesService } from '../src/modules/profiles/profiles.service';
import { CvFile } from '../src/modules/cvs/entities/cv-file.entity';
import { ApplicationsService } from '../src/modules/applications/applications.service';
import { ApplicationNote } from '../src/modules/applications/entities/application-note.entity';

const data = <T>(response: { body: unknown }): T => (response.body as { data: T }).data;

describe('Performance regressions against PostgreSQL', () => {
  let app: INestApplication<App>;
  let db: DataSource;
  let candidate: AuthResponse;
  let recruiter: AuthResponse;
  let jobId: string;
  let slug: string;
  let applicationId: string;
  const emailPrefix = `e2e-performance-${Date.now()}`;
  const bearer = (session: AuthResponse) => ({ Authorization: `Bearer ${session.accessToken}` });
  const sql = () => jest.spyOn(db.logger, 'logQuery').mockImplementation(() => undefined);
  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    db = app.get(DataSource);
    await seedCatalogs(db.manager);
    const http = request(app.getHttpServer());
    candidate = data<AuthResponse>(
      await http
        .post('/api/v1/auth/register/candidate')
        .send({
          email: `${emailPrefix}-candidate@test.local`,
          name: 'Perf candidate',
          password: 'abc12345',
        })
        .expect(201),
    );
    recruiter = data<AuthResponse>(
      await http
        .post('/api/v1/auth/register/recruiter')
        .send({
          email: `${emailPrefix}-recruiter@test.local`,
          name: 'Perf recruiter',
          password: 'abc12345',
          company: {
            translations: {
              vi: { name: `Perf ${emailPrefix}` },
              en: { name: `English ${emailPrefix}` },
            },
          },
        })
        .expect(201),
    );
    await db
      .getRepository(Company)
      .update(recruiter.user.companyId as string, { status: CompanyStatus.APPROVED });
    const skills = await db.getRepository(Skill).find({ take: 30 });
    const profiles = app.get(ProfilesService);
    await profiles.saveBasic(candidate.user.id, { headline: 'Complete profile', links: [] }, 'vi');
    await profiles.saveEducation(
      candidate.user.id,
      {
        items: Array.from({ length: 10 }, (_, i) => ({
          school: `School ${i}`,
          startDate: '2020-01',
        })),
      },
      'vi',
    );
    await profiles.saveSkills(
      candidate.user.id,
      { items: skills.map((skill) => ({ skillId: skill.id, level: 3 })) },
      'vi',
    );
    await profiles.saveProjects(
      candidate.user.id,
      {
        items: Array.from({ length: 10 }, (_, i) => ({
          name: `Project ${i}`,
          techStack: ['TypeScript'],
        })),
      },
      'vi',
    );
    for (let i = 0; i < 25; i++) {
      const id = randomUUID();
      const shortId = id.replaceAll('-', '').slice(0, 6);
      const name = `perf-job-${shortId}`;
      await db.getRepository(Job).insert({
        id,
        shortId,
        companyId: recruiter.user.companyId as string,
        status: JobStatus.PUBLISHED,
        expiresAt: new Date('2031-12-01'),
        publishedAt: new Date(),
        workMode: 'REMOTE',
        isPaid: false,
        quantity: 1,
      });
      await db.getRepository(JobTranslation).insert([
        {
          jobId: id,
          locale: 'vi',
          slug: name,
          title: `Vietnamese job ${i}`,
          description: 'Long content '.repeat(1000),
          searchText: 'performance typescript',
        },
        {
          jobId: id,
          locale: 'en',
          slug: `english-${name}`,
          title: `English job ${i}`,
          description: 'English description',
          searchText: 'performance typescript',
        },
      ]);
      await db
        .getRepository(JobSkill)
        .insert({ jobId: id, skillId: skills[0]?.id, isRequired: true });
      if (i === 0) {
        jobId = id;
        slug = name;
      }
    }
    const cvId = randomUUID();
    await db.getRepository(CvFile).insert({
      id: cvId,
      candidateId: candidate.user.id,
      originalName: 'perf.pdf',
      cloudinaryPublicId: 'local-only-fixture.pdf',
      size: 100,
      isDefault: true,
    });
    applicationId = (
      await app.get(ApplicationsService).apply(candidate.user.id, jobId, { cvFileId: cvId }, 'vi')
    ).id;
    await db.getRepository(ApplicationNote).insert(
      Array.from({ length: 45 }, (_, i) => ({
        applicationId,
        authorId: recruiter.user.id,
        content: `Note ${i}`,
        createdAt: new Date(Date.now() + i),
      })),
    );
  });
  afterEach(() => jest.restoreAllMocks());
  afterAll(async () => {
    await db.query('DELETE FROM users WHERE email LIKE $1', [`${emailPrefix}%`]);
    await app.close();
  });

  it('/auth/me reads the verified user once, including the guard', async () => {
    const queries = sql();
    await request(app.getHttpServer()).get('/api/v1/auth/me').set(bearer(candidate)).expect(200);
    // Chỉ đếm truy vấn đọc user này: email thông báo gửi nền (từ bước nộp đơn ở beforeAll)
    // cũng đọc bảng users nhưng cho nhà tuyển dụng, có thể rơi đúng lúc đo khi máy chậm.
    const ownUserReads = queries.mock.calls.filter(
      ([query, parameters]) =>
        query.startsWith('SELECT') &&
        Array.isArray(parameters) &&
        parameters.includes(candidate.user.id),
    );
    expect(ownUserReads).toHaveLength(1);
  });
  it('identity lookup does not select descriptions or skill collections', async () => {
    const queries = sql();
    const res = await request(app.getHttpServer())
      .get(`/api/v1/jobs/${slug}/identity?lang=en`)
      .expect(200);
    expect(data<PublicPageIdentity>(res)).toMatchObject({
      id: jobId,
      canonicalSlug: `english-${slug}`,
    });
    const queryText = queries.mock.calls.map(([query]) => query).join('\n');
    expect(queryText).not.toContain('description');
    expect(queryText).not.toContain('job_skills');
  });
  it('large profiles use separate bounded collections, without a Cartesian JOIN', async () => {
    const queries = sql();
    const res = await request(app.getHttpServer())
      .get('/api/v1/me/profile')
      .set(bearer(candidate))
      .expect(200);
    expect(data<CandidateProfile>(res).education).toHaveLength(10);
    expect(data<CandidateProfile>(res).projects).toHaveLength(10);
    const statements = queries.mock.calls.map(([query]) => query);
    expect(
      statements.some((query) => query.includes('educations') && query.includes('projects')),
    ).toBe(false);
    expect(statements.filter((query) => query.startsWith('SELECT'))).toHaveLength(5);
  });
  it('job context uses the lightweight contract and recommendations remain an array', async () => {
    const queries = sql();
    const context = await request(app.getHttpServer())
      .get(`/api/v1/me/jobs/${slug}/context`)
      .set(bearer(candidate))
      .expect(200);
    expect(data<JobViewerContext>(context)).toMatchObject({
      role: 'CANDIDATE',
      canApply: true,
      hasApplied: true,
    });
    expect(queries.mock.calls.map(([query]) => query).join('\n')).not.toContain('description');
    const list = await request(app.getHttpServer())
      .get('/api/v1/me/recommended-jobs')
      .set(bearer(candidate))
      .expect(200);
    expect(Array.isArray(data<RecommendedJob[]>(list))).toBe(true);
    expect(data<RecommendedJob[]>(list).length).toBeLessThanOrEqual(20);
  });
  it('statistics paginate jobs while retaining totals for the entire company and localized titles', async () => {
    const first = await request(app.getHttpServer())
      .get('/api/v1/recruiter/stats?limit=10&page=1&lang=en')
      .set(bearer(recruiter))
      .expect(200);
    const second = await request(app.getHttpServer())
      .get('/api/v1/recruiter/stats?limit=10&page=2&lang=en')
      .set(bearer(recruiter))
      .expect(200);
    expect(data<RecruiterStats>(first).jobs).toHaveLength(10);
    expect(data<RecruiterStats>(first).jobsMeta).toMatchObject({ total: 25, totalPages: 3 });
    expect(data<RecruiterStats>(first).jobs[0]?.title).toContain('English');
    expect(data<RecruiterStats>(first).totals.total).toBe(1);
    expect(data<RecruiterStats>(second).totals.total).toBe(1);
    expect(
      new Set(
        [...data<RecruiterStats>(first).jobs, ...data<RecruiterStats>(second).jobs].map(
          (job: { jobId: string }) => job.jobId,
        ),
      ).size,
    ).toBe(20);
  });
  it('detail and note endpoints bound note payloads, and recruiter lists exclude full snapshots', async () => {
    const queries = sql();
    await request(app.getHttpServer())
      .get(`/api/v1/recruiter/jobs/${jobId}/applications`)
      .set(bearer(recruiter))
      .expect(200);
    expect(queries.mock.calls.map(([query]) => query).some((query) => query.includes('#>>'))).toBe(
      true,
    );
    const detail = await request(app.getHttpServer())
      .get(`/api/v1/recruiter/applications/${applicationId}`)
      .set(bearer(recruiter))
      .expect(200);
    expect(data<RecruiterApplication>(detail).notes).toHaveLength(20);
    expect(data<RecruiterApplication>(detail).notesMeta?.total).toBe(45);
    const notes = await request(app.getHttpServer())
      .get(`/api/v1/recruiter/applications/${applicationId}/notes?page=3&limit=20`)
      .set(bearer(recruiter))
      .expect(200);
    expect(data<ApplicationNoteDto[]>(notes)).toHaveLength(5);
    expect((notes.body as Paginated<ApplicationNoteDto>).meta).toMatchObject({
      page: 3,
      total: 45,
      totalPages: 3,
    });
  });
});
