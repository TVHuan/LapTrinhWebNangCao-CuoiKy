// Run against a production Next build + the local API using ltwnc_perf_test only.
// Creates isolated fixtures, checks actual HTTP/API counts, then deletes its fixtures.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { encode } from 'next-auth/jwt';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const api = process.env.AUDIT_API_URL ?? 'http://127.0.0.1:4100/api/v1';
const web = process.env.AUDIT_WEB_URL ?? 'http://localhost:3010';
const database =
  process.env.AUDIT_DATABASE_URL ?? 'postgresql://ltwnc:ltwnc@localhost:5435/ltwnc_perf_test';
for (const address of [api, web, database])
  assert.ok(['localhost', '127.0.0.1'].includes(new URL(address).hostname));
assert.equal(new URL(database).pathname, '/ltwnc_perf_test');
const authSecret = process.env.AUTH_SECRET;
const revalidateSecret = process.env.REVALIDATE_SECRET;
assert.ok(authSecret && revalidateSecret, 'Supply the same local secrets used by the Next server.');
const db = new Client({ connectionString: database });
await db.connect();
const manifest = JSON.parse(
  readFileSync(path.join(root, 'apps/web/.next/prerender-manifest.json'), 'utf8'),
);
assert.notEqual(
  manifest.dynamicRoutes['/[locale]/jobs/[slug]']?.fallback,
  false,
  'New job slugs must be renderable after deployment',
);
assert.ok(
  !manifest.dynamicRoutes['/[locale]/jobs/[slug]'],
  'Job HTML reads request headers; cache the public data instead of prerendering the route',
);
const prefix = `runtime-performance-${Date.now()}`;
const checks = [];
async function backend(route, { method = 'GET', body, token, status = 200 } = {}) {
  const response = await fetch(api + route, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const json = await response.json();
  assert.equal(response.status, status, `${method} ${route}: ${json.code ?? ''}`);
  return json.data;
}
async function cookie(session) {
  const value = await encode({
    secret: authSecret,
    salt: 'authjs.session-token',
    token: {
      sub: session.user.id,
      name: session.user.name,
      email: session.user.email,
      backend: session,
    },
    maxAge: 3600,
  });
  return `authjs.session-token=${value}`;
}
const log = path.join(root, 'runtime-api-audit.log');
const mark = () => readFileSync(log, 'utf8').length;
async function measured(route, headers = {}) {
  const offset = mark();
  const start = performance.now();
  const response = await fetch(web + route, {
    headers,
    redirect: 'manual',
    signal: AbortSignal.timeout(30000),
  });
  const html = await response.text();
  await new Promise((resolve) => setTimeout(resolve, 50));
  const entries = readFileSync(log, 'utf8')
    .slice(offset)
    .split('\n')
    .filter((line) => line.includes('[HTTP]'));
  return {
    status: response.status,
    headers: response.headers,
    html,
    elapsedMs: Math.round(performance.now() - start),
    entries,
  };
}
const count = (entries, pattern) => entries.filter((line) => pattern.test(line)).length;
try {
  const skills = await backend('/meta/skills');
  const candidate = await backend('/auth/register/candidate', {
    method: 'POST',
    status: 201,
    body: {
      email: `${prefix}-candidate@test.local`,
      password: 'abc12345',
      name: 'Runtime candidate',
    },
  });
  const jobs = [];
  let recruiter;
  for (let index = 0; index < 2; index++) {
    const account = await backend('/auth/register/recruiter', {
      method: 'POST',
      status: 201,
      body: {
        email: `${prefix}-hr${index}@test.local`,
        password: 'abc12345',
        name: `Runtime recruiter ${index}`,
        company: { translations: { vi: { name: `Runtime ${prefix} ${index}` } } },
      },
    });
    if (index === 0) recruiter = account;
    await db.query("UPDATE companies SET status='APPROVED' WHERE id=$1", [account.user.companyId]);
    const job = await backend('/recruiter/jobs', {
      method: 'POST',
      status: 201,
      token: account.accessToken,
      body: {
        expiresAt: '2031-12-01T00:00:00.000Z',
        skills: [{ skillId: skills[0].id, isRequired: true }],
        translations: {
          vi: {
            title: `Runtime opportunity ${index}`,
            description: '## Runtime performance fixture',
          },
        },
      },
    });
    await backend(`/recruiter/jobs/${job.id}/publish`, {
      method: 'POST',
      token: account.accessToken,
    });
    jobs.push(job);
  }
  for (const [step, body] of [
    ['basic', { headline: 'Runtime candidate', links: [] }],
    ['education', { items: [{ school: 'Runtime university', startDate: '2020-01' }] }],
    ['skills', { items: [{ skillId: skills[0].id, level: 3 }] }],
  ])
    await backend(`/me/profile/${step}`, { method: 'PUT', body, token: candidate.accessToken });
  const cvId = randomUUID();
  await db.query(
    'INSERT INTO cv_files (id,candidate_id,original_name,cloudinary_public_id,size,is_default) VALUES ($1,$2,$3,$4,100,true)',
    [cvId, candidate.user.id, 'local-runtime.pdf', 'local-runtime-only.pdf'],
  );
  await backend(`/jobs/${jobs[0].id}/applications`, {
    method: 'POST',
    status: 201,
    token: candidate.accessToken,
    body: { cvFileId: cvId },
  });
  const candidateCookie = await cookie(candidate);
  const recruiterCookie = await cookie(recruiter);
  const overview = await measured('/vi/recruiter', { Cookie: recruiterCookie });
  assert.equal(overview.status, 200);
  assert.ok(overview.html.includes('Runtime recruiter'));
  assert.equal(
    count(overview.entries, /GET \/api\/v1\/auth\/me(?:\?| )/),
    1,
    'nested layouts and page must share /auth/me',
  );
  assert.equal(count(overview.entries, /GET \/api\/v1\/recruiter\/stats/), 1);
  checks.push({
    check: 'Recruiter initial HTML: one identity request across all layouts/page',
    apiCalls: overview.entries.length,
    elapsedMs: overview.elapsedMs,
  });
  for (const job of jobs) {
    const route = `/vi/jobs/${job.translations.vi.slug}`;
    const cold = await measured(route);
    assert.equal(cold.status, 200);
    assert.equal(count(cold.entries, /\/identity(?:\?| )/), 1);
    const warm = await measured(route);
    assert.equal(warm.status, 200);
    assert.equal(count(warm.entries, /\/identity(?:\?| )/), 1, 'canonical status still verified');
    assert.equal(
      count(warm.entries, /GET \/api\/v1\/jobs\/[^/? ]+(?:\?| )/),
      0,
      'warm detail must use data cache',
    );
    checks.push({
      check: `Warm detail ${job.id}: only lightweight identity, zero content refetch`,
      elapsedMs: warm.elapsedMs,
    });
  }
  const invalidation = await fetch(web + '/api/revalidate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-revalidate-secret': revalidateSecret },
    body: JSON.stringify({ tags: [`job:${jobs[0].id}`] }),
  });
  assert.equal(invalidation.status, 200);
  const related = await measured(`/vi/jobs/${jobs[0].translations.vi.slug}`);
  const unrelated = await measured(`/vi/jobs/${jobs[1].translations.vi.slug}`);
  assert.equal(count(related.entries, /GET \/api\/v1\/jobs\/[^/? ]+(?:\?| )/), 1);
  assert.equal(count(unrelated.entries, /GET \/api\/v1\/jobs\/[^/? ]+(?:\?| )/), 0);
  checks.push({ check: 'Entity webhook refreshes one job and retains an unrelated job cache' });
  const recommendations = await measured('/vi/candidate/recommended-jobs', {
    Cookie: candidateCookie,
  });
  assert.equal(recommendations.status, 200);
  assert.ok(!recommendations.html.includes('Application error'));
  assert.equal(count(recommendations.entries, /GET \/api\/v1\/me\/profile(?:\?| )/), 0);
  checks.push({
    check: 'Recommendations render without profile preflight or missing pagination metadata',
  });
  const context = await measured(`/api/job-context?slug=${jobs[0].translations.vi.slug}&lang=vi`, {
    Cookie: candidateCookie,
  });
  assert.equal(context.status, 200);
  assert.equal(JSON.parse(context.html).hasApplied, true);
  assert.equal(count(context.entries, /GET \/api\/v1\/auth\/me(?:\?| )/), 0);
  assert.equal(count(context.entries, /\/context(?:\?| )/), 1);
  checks.push({
    check: 'Job context: one protected backend request, zero identity/profile/detail preflights',
  });
  const notifications = await measured('/api/notifications?page=1&limit=8&lang=vi', {
    Cookie: recruiterCookie,
  });
  assert.equal(notifications.status, 200);
  assert.ok(Array.isArray(JSON.parse(notifications.html).data));
  assert.equal(count(notifications.entries, /GET \/api\/v1\/auth\/me(?:\?| )/), 0);
  checks.push({ check: 'Notification list GET avoids action dispatch and /auth/me preflight' });
  const missing = await measured('/vi/jobs/no-such-opportunity-zzzzzz');
  assert.equal(missing.status, 404);
  const redirect = await measured(`/vi/jobs/old-title-${jobs[0].shortId}`);
  assert.equal(redirect.status, 308);
  const privatePage = await measured('/vi/candidate');
  assert.equal(privatePage.status, 307);
  const session = await measured('/api/auth/session', { Cookie: candidateCookie });
  assert.ok(!session.html.includes('accessToken') && !session.html.includes('refreshToken'));
  checks.push({ check: 'Preserved 404, canonical 308, private redirect and browser-safe session' });
  const report = {
    environment: 'Local production Next.js build + NestJS/PostgreSQL',
    checks,
    limitation:
      'Initial HTTP/RSC behavior and API counts; client interactions/SSE covered separately by regression tests. Timings are local samples, not production p95.',
  };
  mkdirSync(path.join(root, 'docs/performance'), { recursive: true });
  writeFileSync(
    path.join(root, 'docs/performance/runtime-verification.json'),
    JSON.stringify(report, null, 2) + '\n',
  );
  console.log(JSON.stringify(report, null, 2));
} finally {
  await db.query('DELETE FROM users WHERE email LIKE $1', [`${prefix}%`]);
  await db.end();
}
