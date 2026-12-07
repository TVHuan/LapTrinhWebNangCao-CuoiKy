import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { AdminCatalogItem, AuthResponse } from '@ltwnc/shared';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { seedCatalogs } from '../src/database/seeds/catalogs.seed';
import { adminSession, type AdminSession } from './utils/admin-session';

describe('Dynamic catalogs (e2e)', () => {
  let app: INestApplication<App>;
  let db: DataSource;
  let admin: AdminSession;
  let industry: AdminCatalogItem;
  let otherIndustry: AdminCatalogItem;
  let skill: AdminCatalogItem;
  let mode: AdminCatalogItem;
  let candidate: AuthResponse;
  let recruiter: AuthResponse;
  const run = String(Date.now());
  const path = '/api/v1/admin/catalogs';
  const http = () => request(app.getHttpServer());
  const auth = () => ({ Authorization: `Bearer ${admin.token}` });

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    db = app.get(DataSource);
    admin = await adminSession(app, db);
  });

  afterAll(async () => {
    for (const session of [recruiter, candidate])
      if (session) await db.query('DELETE FROM users WHERE id=$1', [session.user.id]);
    if (skill) await db.query('DELETE FROM skills WHERE id=$1', [skill.id]);
    if (mode) await db.query('DELETE FROM work_modes WHERE id=$1', [mode.id]);
    for (const row of [industry, otherIndustry])
      if (row) await db.query('DELETE FROM industries WHERE id=$1', [row.id]);
    await admin?.cleanup();
    await app?.close();
  });

  it('allows only Admin to manage catalogs', async () => {
    await http().get(`${path}/industries`).expect(401);
    const registered = await http()
      .post('/api/v1/auth/register/candidate')
      .send({ email: `catalog-${run}@test.local`, password: 'abc12345', name: 'Catalog candidate' })
      .expect(201);
    candidate = (registered.body as { data: AuthResponse }).data;
    await http()
      .post(`${path}/industries`)
      .set('Authorization', `Bearer ${candidate.accessToken}`)
      .send({ key: 'forbidden', nameVi: 'Forbidden', nameEn: 'Forbidden' })
      .expect(403);
  });

  it('creates localized catalogs and requires a real parent for skills', async () => {
    for (const suffix of ['a', 'b']) {
      const res = await http()
        .post(`${path}/industries`)
        .set(auth())
        .send({
          key: `test-${run}-${suffix}`,
          nameVi: `Lĩnh vực ${suffix}`,
          nameEn: `Industry ${suffix}`,
        })
        .expect(201);
      if (suffix === 'a') industry = (res.body as { data: AdminCatalogItem }).data;
      else otherIndustry = (res.body as { data: AdminCatalogItem }).data;
    }
    const payload = { key: `skill-${run}`, nameVi: 'Kỹ năng động', nameEn: 'Dynamic skill' };
    await http().post(`${path}/skills`).set(auth()).send(payload).expect(400);
    await http()
      .post(`${path}/skills`)
      .set(auth())
      .send({ ...payload, industryId: '00000000-0000-4000-8000-000000000000' })
      .expect(400);
    const res = await http()
      .post(`${path}/skills`)
      .set(auth())
      .send({ ...payload, industryId: industry.id })
      .expect(201);
    skill = (res.body as { data: AdminCatalogItem }).data;
    await http()
      .post(`${path}/skills`)
      .set(auth())
      .send({ ...payload, industryId: industry.id })
      .expect(409);
    const modes = await http()
      .post(`${path}/work-modes`)
      .set(auth())
      .send({ key: `FLEX_${run}`, nameVi: 'Linh hoạt', nameEn: 'Flexible' })
      .expect(201);
    mode = (modes.body as { data: AdminCatalogItem }).data;
    await http()
      .get('/api/v1/meta/work-modes?lang=en')
      .expect(200)
      .expect(({ body }: { body: { data: unknown[] } }) =>
        expect(body.data).toContainEqual(
          expect.objectContaining({ code: mode.key, name: 'Flexible' }),
        ),
      );
  });

  it('updates names and parent, and filters public skills by parent', async () => {
    const updated = { ...skill, nameVi: 'Kỹ năng đã sửa', industryId: otherIndustry.id };
    const response = await http()
      .patch(`${path}/skills/${skill.id}`)
      .set(auth())
      .send(updated)
      .expect(200);
    expect((response.body as { data: AdminCatalogItem }).data).toEqual(updated);
    await http()
      .patch(`${path}/skills/${skill.id}`)
      .set(auth())
      .send({ ...updated, key: 'changed-key' })
      .expect(400);
    const old = await http().get(`/api/v1/meta/skills?industryId=${industry.id}`).expect(200);
    expect((old.body as { data: unknown[] }).data).not.toContainEqual(
      expect.objectContaining({ id: skill.id }),
    );
    const next = await http().get(`/api/v1/meta/skills?industryId=${otherIndustry.id}`).expect(200);
    expect((next.body as { data: unknown[] }).data).toContainEqual(
      expect.objectContaining({
        id: skill.id,
        name: 'Kỹ năng đã sửa',
        industryId: otherIndustry.id,
      }),
    );
    await http().get('/api/v1/meta/skills?industryId=invalid').expect(400);
    await http().delete(`${path}/industries/${otherIndustry.id}`).set(auth()).expect(409);
  });

  it('accepts custom work modes and filters jobs using the skill industry', async () => {
    const registered = await http()
      .post('/api/v1/auth/register/recruiter')
      .send({
        email: `catalog-hr-${run}@test.local`,
        password: 'abc12345',
        name: 'Catalog HR',
        company: { translations: { vi: { name: `Catalog Co ${run}` } } },
      })
      .expect(201);
    recruiter = (registered.body as { data: AuthResponse }).data;
    await http()
      .patch(`/api/v1/admin/companies/${recruiter.user.companyId}/approve`)
      .set(auth())
      .expect(200);
    const created = await http()
      .post('/api/v1/recruiter/jobs')
      .set('Authorization', `Bearer ${recruiter.accessToken}`)
      .send({
        workMode: mode.key,
        expiresAt: '2035-01-01T00:00:00.000Z',
        skills: [{ skillId: skill.id }],
        translations: { vi: { title: `Dynamic catalog job ${run}` } },
      })
      .expect(201);
    const job = (created.body as { data: { id: string } }).data;
    await http()
      .post(`/api/v1/recruiter/jobs/${job.id}/publish`)
      .set('Authorization', `Bearer ${recruiter.accessToken}`)
      .expect(200);
    const found = await http()
      .get(`/api/v1/jobs?industryId=${otherIndustry.id}&skills=${skill.id}&workMode=${mode.key}`)
      .expect(200);
    expect((found.body as { data: unknown[] }).data).toContainEqual(
      expect.objectContaining({ id: job.id, workModeName: 'Linh hoạt' }),
    );
    const absent = await http()
      .get(`/api/v1/jobs?industryId=${industry.id}&skills=${skill.id}`)
      .expect(200);
    expect((absent.body as { data: unknown[] }).data).not.toContainEqual(
      expect.objectContaining({ id: job.id }),
    );
    await http().delete(`${path}/skills/${skill.id}`).set(auth()).expect(409);
    await http().delete(`${path}/work-modes/${mode.id}`).set(auth()).expect(409);
  });

  it('deletes an unused item without affecting related catalogs', async () => {
    await http().delete(`${path}/industries/${industry.id}`).set(auth()).expect(204);
    await http().delete(`${path}/industries/${industry.id}`).set(auth()).expect(404);
    await http()
      .get('/api/v1/meta/skills')
      .expect(200)
      .expect(({ body }: { body: { data: unknown[] } }) =>
        expect(body.data).toContainEqual(expect.objectContaining({ id: skill.id })),
      );
  });

  it('manages locations and protects the default work mode', async () => {
    const created = await http()
      .post(`${path}/locations`)
      .set(auth())
      .send({ key: `place-${run}`, nameVi: 'Địa điểm mới', nameEn: 'New location' })
      .expect(201);
    const location = (created.body as { data: AdminCatalogItem }).data;
    try {
      await http()
        .patch(`${path}/locations/${location.id}`)
        .set(auth())
        .send({ ...location, nameVi: 'Địa điểm đã sửa' })
        .expect(200);
      const locations = await http().get('/api/v1/meta/locations').expect(200);
      expect((locations.body as { data: unknown[] }).data).toContainEqual(
        expect.objectContaining({ id: location.id, name: 'Địa điểm đã sửa' }),
      );
    } finally {
      await http().delete(`${path}/locations/${location.id}`).set(auth()).expect(204);
    }
    const modes = await http().get(`${path}/work-modes`).set(auth()).expect(200);
    const onsite = (modes.body as { data: AdminCatalogItem[] }).data.find(
      (item) => item.key === 'ONSITE',
    );
    expect(onsite).toBeDefined();
    await http().delete(`${path}/work-modes/${onsite?.id}`).set(auth()).expect(409);
    await http().get('/api/v1/jobs?workMode=UNKNOWN_CATALOG_CODE').expect(400);
  });

  it('does not overwrite administrator edits when catalog seeds run again', async () => {
    const runner = db.createQueryRunner();
    await runner.connect();
    await runner.startTransaction();
    try {
      await seedCatalogs(runner.manager);
      await runner.manager.query(
        "UPDATE skills SET name_vi='Tên Admin đã sửa' WHERE slug='nodejs'",
      );
      await seedCatalogs(runner.manager);
      const rows = await runner.manager.query<{ name_vi: string }[]>(
        "SELECT name_vi FROM skills WHERE slug='nodejs'",
      );
      expect(rows[0]?.name_vi).toBe('Tên Admin đã sửa');
    } finally {
      await runner.rollbackTransaction();
      await runner.release();
    }
  });
});
