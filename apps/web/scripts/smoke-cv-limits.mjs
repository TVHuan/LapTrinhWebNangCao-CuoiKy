// Synthetic local QA only. Retains original CVs and soft-deletes only files created by this run.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const previous = JSON.parse(
  readFileSync(path.join(root, 'docs/fe/evidence/storage-flow.json'), 'utf8'),
);
assert.equal(previous.passed, true, 'Run the real storage acceptance first');
const email = previous.fixture.email;
assert.match(email, /^candidate\.storage\.\d+@example\.test$/);
const pdf = readFileSync(path.join(os.tmpdir(), 'internpath-qa-cv.pdf'));
assert.ok(pdf.length < 2048 && pdf.includes('InternPath synthetic QA CV - no personal data'));
const base = 'http://localhost:4000/api/v1';
const report = { checks: [], passed: false, cleanup: { softDeleted: 0, errors: [] } };
const created = [];
let token, baseline;
async function request(endpoint, { method = 'GET', body, status = 200 } = {}) {
  const multipart = body instanceof FormData;
  const response = await fetch(base + endpoint, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(!multipart && body && { 'Content-Type': 'application/json' }),
    },
    body: multipart ? body : body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(45000),
  });
  assert.equal(response.status, status, `${method} ${endpoint}: HTTP ${response.status}`);
  return response.status === 204 ? null : response.json();
}
const upload = (content, name, type = 'application/pdf', status = 201) => {
  const body = new FormData();
  body.set('file', new File([content], name, { type }));
  return request('/me/cvs', { method: 'POST', body, status });
};
function passed(message) {
  report.checks.push(message);
  console.log(`PASS ${message}`);
}
try {
  token = (
    await request('/auth/login', { method: 'POST', body: { email, password: 'QAOnly2026!' } })
  ).data.accessToken;
  baseline = (await request('/me/cvs')).data;
  assert.ok(baseline.length > 0 && baseline.length < 5);
  const fake = await upload('This is not a PDF', 'renamed.pdf', 'application/pdf', 400);
  assert.equal(fake.code, 'FILE_INVALID_TYPE');
  passed('Renaming a non-PDF file to .pdf cannot bypass server content validation');
  const oversized = Buffer.alloc(5 * 1024 * 1024 + 1, 32);
  pdf.copy(oversized);
  const tooLarge = await upload(oversized, 'oversized.pdf', 'application/pdf', 400);
  assert.equal(tooLarge.code, 'FILE_TOO_LARGE');
  passed('PDF larger than 5 MiB is rejected with FILE_TOO_LARGE');
  const empty = await upload('', 'empty.pdf', 'application/pdf', 400);
  assert.equal(empty.code, 'FILE_INVALID_TYPE');
  assert.equal((await request('/me/cvs')).data.length, baseline.length);
  passed('Empty file is rejected; invalid uploads do not change the CV library');
  while (baseline.length + created.length < 5) {
    const result = await upload(pdf, `qa-limit-${Date.now()}-${created.length}.pdf`);
    created.push(result.data.id);
  }
  assert.equal((await request('/me/cvs')).data.length, 5);
  const sixth = await upload(pdf, 'qa-limit-sixth.pdf', 'application/pdf', 400);
  assert.equal(sixth.code, 'CV_LIMIT_REACHED');
  assert.equal((await request('/me/cvs')).data.length, 5);
  passed('Five real Cloudinary CVs are allowed; sixth is rejected with CV_LIMIT_REACHED');
  report.passed = true;
} catch (error) {
  report.failure = error instanceof Error ? error.message : 'CV limit acceptance failed';
  console.error(report.failure);
  process.exitCode = 1;
} finally {
  for (const id of created) {
    try {
      await request(`/me/cvs/${id}`, { method: 'DELETE', status: 204 });
      report.cleanup.softDeleted++;
    } catch {
      report.cleanup.errors.push('Unable to soft-delete a CV created by this run');
    }
  }
  if (token && baseline) {
    try {
      const after = (await request('/me/cvs')).data;
      assert.deepEqual(after.map((cv) => cv.id).sort(), baseline.map((cv) => cv.id).sort());
      assert.equal(after.find((cv) => cv.isDefault)?.id, baseline.find((cv) => cv.isDefault)?.id);
      report.cleanup.originalLibraryRestored = true;
    } catch {
      report.cleanup.errors.push('Original CV library/default verification failed');
    }
  }
  if (report.cleanup.errors.length) {
    report.passed = false;
    process.exitCode = 1;
  }
  writeFileSync(
    path.join(root, 'docs/fe/evidence/cv-limits.json'),
    JSON.stringify(report, null, 2) + '\n',
  );
  console.log(
    'Evidence saved to docs/fe/evidence/cv-limits.json; no tokens or signed URLs logged.',
  );
}
