import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import {
  CvCanvasBlockType,
  CvDocumentMode,
  type AuthResponse,
  type CvDocument,
} from '@ltwnc/shared';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { CloudinaryService } from '../src/infrastructure/cloudinary/cloudinary.service';

const PDF = Buffer.from('%PDF-1.7\n1 0 obj << >> endobj\n%%EOF');

class FakeCloudinary {
  uploaded: string[] = [];
  uploadPrivateFile(buffer: Buffer, options: { folder: string; fileName: string }) {
    const publicId = `${options.folder}/${options.fileName}`;
    this.uploaded.push(publicId);
    return Promise.resolve({ publicId, bytes: buffer.length });
  }
  deletePrivateFile() {
    return Promise.resolve();
  }
}

describe('CV Studio: cv_documents CRUD & publish-pdf (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  const runId = Date.now();
  let counter = 0;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CloudinaryService)
      .useValue(new FakeCloudinary())
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    dataSource = app.get<DataSource>(getDataSourceToken());
  });

  afterAll(async () => {
    await dataSource.query(`DELETE FROM users WHERE email LIKE 'e2e-cvdoc-${runId}%'`);
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const bearer = (session: AuthResponse) => ({ Authorization: `Bearer ${session.accessToken}` });

  async function newCandidate(): Promise<AuthResponse> {
    counter += 1;
    const res = await http()
      .post('/api/v1/auth/register/candidate')
      .send({
        email: `e2e-cvdoc-${runId}-${counter}@test.local`,
        password: 'Password123',
        name: `Ứng viên CV ${counter}`,
      })
      .expect(201);
    return (res.body as { data: AuthResponse }).data;
  }

  it('tạo, đọc, cập nhật, nhân bản, xuất PDF (kể cả xuất lại không tốn slot) và xóa CV Studio', async () => {
    const owner = await newCandidate();
    const other = await newCandidate();

    // 1. Tạo CV chế độ CANVAS với Avatar borderRadius = 64
    const createRes = await http()
      .post('/api/v1/me/cv-documents')
      .set(bearer(owner))
      .send({
        title: 'CV Canvas E2E',
        mode: CvDocumentMode.CANVAS,
        templateKey: 'simple-clean',
        locale: 'vi',
        canvasBlocks: [
          {
            id: 'blk-avatar',
            type: CvCanvasBlockType.AVATAR,
            x: 40,
            y: 40,
            w: 120,
            h: 120,
            zIndex: 2,
            title: 'CV',
            imageUrl: '',
            style: { borderRadius: 64, borderColor: '#ffffff', backgroundColor: '#334155' },
          },
        ],
      })
      .expect(201);
    const created = (createRes.body as { data: CvDocument }).data;
    expect(created.mode).toBe(CvDocumentMode.CANVAS);
    expect(created.canvasBlocks).toHaveLength(1);

    // 2. Ownership: người khác không xem/sửa/xóa được (404)
    await http().get(`/api/v1/me/cv-documents/${created.id}`).set(bearer(other)).expect(404);
    await http().delete(`/api/v1/me/cv-documents/${created.id}`).set(bearer(other)).expect(404);

    // 3. Cập nhật tiêu đề & chế độ
    const patchRes = await http()
      .patch(`/api/v1/me/cv-documents/${created.id}`)
      .set(bearer(owner))
      .send({ title: 'CV Canvas Updated' })
      .expect(200);
    expect((patchRes.body as { data: CvDocument }).data.title).toBe('CV Canvas Updated');

    // 4. Nhân bản
    const dupRes = await http()
      .post(`/api/v1/me/cv-documents/${created.id}/duplicate`)
      .set(bearer(owner))
      .expect(201);
    const dup = (dupRes.body as { data: CvDocument }).data;
    expect(dup.id).not.toBe(created.id);
    expect(dup.title).toContain('CV Canvas Updated');

    // 5. Xuất bản PDF lần 1 và lần 2 (xóa mềm bản cũ, giữ đúng 1 CV active)
    const pub1 = await http()
      .post(`/api/v1/me/cv-documents/${created.id}/publish-pdf`)
      .set(bearer(owner))
      .attach('file', PDF, { filename: 'cv-v1.pdf', contentType: 'application/pdf' })
      .expect(201);
    const firstFileId = (pub1.body as { data: CvDocument }).data.publishedCvFileId;
    expect(firstFileId).toBeTruthy();

    const pub2 = await http()
      .post(`/api/v1/me/cv-documents/${created.id}/publish-pdf`)
      .set(bearer(owner))
      .attach('file', PDF, { filename: 'cv-v2.pdf', contentType: 'application/pdf' })
      .expect(201);
    const secondFileId = (pub2.body as { data: CvDocument }).data.publishedCvFileId;
    expect(secondFileId).toBeTruthy();
    expect(secondFileId).not.toBe(firstFileId);

    const activeFiles = await http().get('/api/v1/me/cvs').set(bearer(owner)).expect(200);
    expect((activeFiles.body as { data: unknown[] }).data).toHaveLength(1);

    // 6. Xóa bản thiết kế
    await http().delete(`/api/v1/me/cv-documents/${created.id}`).set(bearer(owner)).expect(204);
    await http().delete(`/api/v1/me/cv-documents/${dup.id}`).set(bearer(owner)).expect(204);
    const listAfter = await http().get('/api/v1/me/cv-documents').set(bearer(owner)).expect(200);
    expect((listAfter.body as { data: unknown[] }).data).toHaveLength(0);
  });

  it('từ chối tiêu đề rỗng và mã màu không hợp lệ (400)', async () => {
    const owner = await newCandidate();
    await http()
      .post('/api/v1/me/cv-documents')
      .set(bearer(owner))
      .send({ title: '   ' })
      .expect(400);
    await http()
      .post('/api/v1/me/cv-documents')
      .set(bearer(owner))
      .send({
        title: 'Bad Theme',
        theme: { primaryColor: 'not-a-hex', fontFamily: 'sans', fontSize: 'md', lineHeight: 1.4 },
      })
      .expect(400);
  });
});
