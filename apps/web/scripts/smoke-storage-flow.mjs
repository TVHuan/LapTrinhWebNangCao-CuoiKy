// Local acceptance only. Uses synthetic QA files and accounts, never logs tokens or signed URLs.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const env = parseEnv(readFileSync(path.join(root, 'apps/api/.env'), 'utf8'));
assert.ok(['localhost', '127.0.0.1'].includes(new URL(env.DATABASE_URL).hostname));
assert.notEqual(env.NODE_ENV, 'production');
const base = 'http://localhost:4000/api/v1';
const report = { environment: 'Real local Nest/PostgreSQL/Cloudinary', checks: [], passed: false };
const check = (message) => {
  report.checks.push(message);
  console.log(`PASS ${message}`);
};
async function call(endpoint, { token, method = 'GET', body, expected = 200 } = {}) {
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
  assert.equal(response.status, expected, `${method} ${endpoint}: HTTP ${response.status}`);
  return response.status === 204 ? null : response.json();
}
// Generate a valid one-page PDF containing no personal data.
function pdf() {
  const stream = 'BT /F1 14 Tf 30 700 Td (InternPath synthetic QA CV - no personal data) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let content = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, i) => {
    offsets.push(Buffer.byteLength(content));
    content += `${i + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = Buffer.byteLength(content);
  content += `xref\n0 6\n0000000000 65535 f \n${offsets
    .slice(1)
    .map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)
    .join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(content);
}
const bytes = pdf();
const fixture = path.join(os.tmpdir(), 'internpath-qa-cv.pdf');
writeFileSync(fixture, bytes);
async function download(cvId, token) {
  const { data } = await call(`/files/cvs/${cvId}`, { token });
  const url = new URL(data.url);
  assert.equal(url.hostname, 'api.cloudinary.com', 'Signed download must target Cloudinary');
  assert.ok(Date.parse(data.expiresAt) > Date.now());
  assert.ok(Date.parse(data.expiresAt) <= Date.now() + 65000);
  const response = await fetch(url, { signal: AbortSignal.timeout(45000) });
  assert.equal(response.status, 200, 'Cloudinary private PDF download response');
  assert.deepEqual(
    Buffer.from(await response.arrayBuffer()),
    bytes,
    'Downloaded PDF bytes match upload',
  );
}
try {
  const email = `candidate.storage.${Date.now()}@example.test`;
  const candidate = (
    await call('/auth/register/candidate', {
      method: 'POST',
      expected: 201,
      body: { email, name: 'QA Storage Candidate', password: 'QAOnly2026!' },
    })
  ).data;
  const login = async (email, password) =>
    (await call('/auth/login', { method: 'POST', body: { email, password } })).data;
  const recruiter = await login('recruiter.qa@example.test', 'QAOnly2026!');
  const stranger = await login('candidate.empty.qa@example.test', 'QAOnly2026!');
  const admin = await login(env.SEED_ADMIN_EMAIL, env.SEED_ADMIN_PASSWORD);
  const token = candidate.accessToken;
  const jobs = (await call('/recruiter/jobs?limit=50', { token: recruiter.accessToken })).data;
  const job = jobs.find((j) => j.status === 'PUBLISHED');
  assert.ok(job, 'An existing published QA vacancy is required');
  const detail = (await call(`/recruiter/jobs/${job.id}`, { token: recruiter.accessToken })).data;
  report.fixture = { email, jobId: job.id, jobSlug: detail.translations.vi.slug, pdfPath: fixture };
  const skill = (await call('/meta/skills')).data[0];
  const basic = { headline: 'QA headline at application time', links: [] };
  await call('/me/profile/basic', { token, method: 'PUT', body: basic });
  await call('/me/profile/education', {
    token,
    method: 'PUT',
    body: { items: [{ school: 'Synthetic QA University', startDate: '2023-09' }] },
  });
  const ready = (
    await call('/me/profile/skills', {
      token,
      method: 'PUT',
      body: { items: [{ skillId: skill.id, level: 3 }] },
    })
  ).data;
  assert.equal(ready.completion.canApply, true);
  check('Three required profile steps allow applying without projects');
  const upload = async (name) => {
    const body = new FormData();
    body.set('file', new File([bytes], name, { type: 'application/pdf' }));
    return (await call('/me/cvs', { token, method: 'POST', body, expected: 201 })).data;
  };
  const first = await upload('qa-original.pdf'),
    second = await upload('qa-application.pdf');
  assert.equal(first.isDefault, true);
  assert.equal(second.isDefault, false);
  assert.equal((await call('/me/cvs', { token })).data.length, 2);
  check('Two real private PDFs upload to Cloudinary; first is default');
  await call(`/me/cvs/${second.id}/default`, { token, method: 'PATCH' });
  assert.equal(
    (await call('/me/cvs', { token })).data.find((c) => c.id === second.id).isDefault,
    true,
  );
  await download(second.id, token);
  check('Default CV can be changed; fresh signed download returns exact PDF bytes');
  for (const denied of [stranger.accessToken, admin.accessToken, recruiter.accessToken])
    await call(`/files/cvs/${second.id}`, { token: denied, expected: 404 });
  check('Other candidate, admin and recruiter without application cannot download the private CV');
  const application = (
    await call(`/jobs/${job.id}/applications`, {
      token,
      method: 'POST',
      expected: 201,
      body: { cvFileId: second.id, coverLetter: 'Synthetic local acceptance application.' },
    })
  ).data;
  report.fixture.applicationId = application.id;
  assert.equal(application.status, 'SUBMITTED');
  await call(`/jobs/${job.id}/applications`, {
    token,
    method: 'POST',
    expected: 409,
    body: { cvFileId: second.id },
  });
  check('Application with real stored CV succeeds; duplicate application is rejected');
  await call('/me/profile/basic', {
    token,
    method: 'PUT',
    body: { ...basic, headline: 'QA headline changed after submission' },
  });
  const snapshot = (
    await call(`/recruiter/applications/${application.id}`, { token: recruiter.accessToken })
  ).data;
  assert.equal(snapshot.profile.basic.headline, basic.headline);
  await download(second.id, recruiter.accessToken);
  check('Recruiter sees the original profile snapshot and can download the attached CV');
  await call(`/recruiter/applications/${application.id}/notes`, {
    token: recruiter.accessToken,
    method: 'POST',
    expected: 201,
    body: { content: 'QA internal note must remain private' },
  });
  await call(`/recruiter/applications/${application.id}/status`, {
    token: recruiter.accessToken,
    method: 'PATCH',
    body: { to: 'REVIEWING', note: 'QA visible status update' },
  });
  const updated = (await call(`/me/applications/${application.id}`, { token })).data;
  assert.equal(updated.status, 'REVIEWING');
  assert.ok(updated.history.some((h) => h.note === 'QA visible status update'));
  assert.equal(JSON.stringify(updated).includes('QA internal note must remain private'), false);
  check('Candidate timeline shows recruiter status note but never internal notes');
  await call(`/me/cvs/${second.id}`, { token, method: 'DELETE', expected: 204 });
  const remaining = (await call('/me/cvs', { token })).data;
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].isDefault, true);
  await call(`/files/cvs/${second.id}`, { token, expected: 404 });
  await download(second.id, recruiter.accessToken);
  check(
    'Soft-deleted CV leaves the library, falls back to remaining default and remains downloadable for its application',
  );
  const withdrawn = (
    await call(`/me/applications/${application.id}/withdraw`, { token, method: 'POST' })
  ).data;
  assert.equal(withdrawn.status, 'WITHDRAWN');
  await call(`/jobs/${job.id}/applications`, {
    token,
    method: 'POST',
    expected: 409,
    body: { cvFileId: first.id },
  });
  check('Candidate withdraws and cannot reapply to the same vacancy');
  const avatar = new FormData();
  avatar.set(
    'file',
    new File(
      [
        Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
          'base64',
        ),
      ],
      'qa-avatar.png',
      { type: 'image/png' },
    ),
  );
  const avatarResponse = (await call('/auth/me/avatar', { token, method: 'POST', body: avatar }))
    .data;
  assert.ok(avatarResponse.avatarUrl?.startsWith('https://res.cloudinary.com/'));
  check('Real avatar image uploads and updates account data');
  const providers = await (await fetch('http://localhost:3000/api/auth/providers')).json();
  assert.equal(providers.google?.id, 'google');
  check(
    'Auth.js exposes the configured Google provider (consent still requires browser verification)',
  );
  report.passed = true;
} catch (error) {
  report.failure = error instanceof Error ? error.message : 'Acceptance failed';
  console.error(report.failure);
  process.exitCode = 1;
} finally {
  writeFileSync(
    path.join(root, 'docs/fe/evidence/storage-flow.json'),
    JSON.stringify(report, null, 2) + '\n',
  );
  console.log('Evidence saved to docs/fe/evidence/storage-flow.json (no tokens or signed URLs).');
}
