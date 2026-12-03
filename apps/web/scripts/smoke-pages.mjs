import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { readWebEnv } from './local-env.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const report = JSON.parse(
  readFileSync(path.join(root, 'docs/fe/evidence/local-smoke.json'), 'utf8'),
);
const env = readWebEnv(root);
const base = 'http://localhost:3000',
  checks = [];
for (const route of [
  '/vi',
  '/en',
  '/vi/jobs',
  '/en/jobs?q=React',
  '/vi/companies',
  '/vi/companies/internpath-qa-studio',
  '/vi/register',
  '/vi/register/candidate',
  '/vi/register/recruiter',
  '/vi/login',
  '/robots.txt',
  '/favicon.ico',
  '/sitemap.xml',
]) {
  const r = await fetch(base + route);
  assert.equal(r.status, 200, route);
  if (route === '/favicon.ico') {
    assert.match(r.headers.get('content-type') ?? '', /icon/i);
    assert.deepEqual([...new Uint8Array(await r.arrayBuffer())].slice(0, 6), [0, 0, 1, 0, 1, 0]);
  }
  checks.push(`200 ${route}`);
}
const detail = await fetch(report.jobUrl);
const html = await detail.text();
assert.equal(detail.status, 200);
assert.ok(html.includes('application/ld+json'));
assert.ok(html.includes('JobPosting'));
assert.ok(html.toLowerCase().includes('hreflang="en"'));
checks.push('Job detail JSON-LD and actual English alternate');
const slug = new URL(report.jobUrl).pathname.split('/').at(-1),
  shortId = slug.split('-').at(-1);
const oldSlug = await fetch(`${base}/vi/jobs/old-title-${shortId}`, { redirect: 'manual' });
assert.equal(oldSlug.status, 308);
assert.ok(oldSlug.headers.get('location').endsWith(slug));
checks.push('Old slug redirects 308 to canonical');
assert.equal((await fetch(base + '/fr/jobs')).status, 404);
checks.push('Unknown locale returns 404');
for (const route of ['/vi/jobs/khong-ton-tai-zzzzzz', '/vi/companies/qa-company-not-found']) {
  const r = await fetch(base + route);
  assert.equal(r.status, 404, route);
  assert.ok(r.headers.get('x-robots-tag')?.includes('noindex'));
}
checks.push('Missing job/company pages return HTTP 404 before streaming and are noindex');
const privatePage = await fetch(base + '/vi/candidate', { redirect: 'manual' });
assert.ok([302, 307].includes(privatePage.status));
assert.ok(privatePage.headers.get('location').includes('/vi/login'));
checks.push('Unauthenticated candidate URL redirects to login');
const session = await (await fetch(base + '/api/auth/session')).text();
assert.ok(!session.includes('accessToken'));
assert.ok(!session.includes('refreshToken'));
checks.push('Public Auth.js session endpoint does not expose backend tokens');
assert.equal(
  (
    await fetch(base + '/api/revalidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"tags":["jobs:list"]}',
    })
  ).status,
  401,
);
checks.push('Revalidate rejects missing secret');
for (const [tags, expected] of [
  [['unknown:tag'], 400],
  [['jobs:list', 'companies:list', 'sitemap'], 200],
]) {
  const r = await fetch(base + '/api/revalidate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-revalidate-secret': env.REVALIDATE_SECRET },
    body: JSON.stringify({ tags }),
  });
  assert.equal(r.status, expected);
}
checks.push('Authenticated webhook validates tags and invalidates public cache');
const output = { environment: 'Real Next.js HTTP routes backed by local Nest API', checks };
writeFileSync(
  path.join(root, 'docs/fe/evidence/pages-smoke.json'),
  JSON.stringify(output, null, 2) + '\n',
);
console.log(JSON.stringify(output, null, 2));
