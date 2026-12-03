// Local-only acceptance fixture. All writes use real API routes, scoped to a dedicated QA owner.
// Records are closed and company approval is revoked afterwards; no data is deleted.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { readWebEnv } from './local-env.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const require = createRequire(new URL('../package.json', import.meta.url));
const { JSDOM } = require('jsdom');
const backendEnv = parseEnv(readFileSync(path.join(root, 'apps/api/.env'), 'utf8'));
const webEnv = readWebEnv(root);
const api = 'http://localhost:4000/api/v1',
  web = 'http://localhost:3000';
const marker = 'IPPERFQA',
  email = 'recruiter.performance.qa@example.test',
  password = 'QAOnly2026!',
  companyName = 'InternPath Performance QA';
const count = 240,
  checks = [],
  owned = new Map();
async function call(url, { token, method = 'GET', body, expected = 200 } = {}) {
  const response = await fetch(url, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const result = response.status === 204 ? null : await response.json();
  assert.equal(
    response.status,
    expected,
    `${method} ${new URL(url).pathname}: ${result?.message ?? response.status}`,
  );
  return result;
}
async function parallel(items, work) {
  let index = 0;
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (index < items.length) {
        const item = items[index++];
        await work(item);
      }
    }),
  );
}
async function invalidate() {
  const r = await fetch(web + '/api/revalidate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-revalidate-secret': webEnv.REVALIDATE_SECRET,
    },
    body: JSON.stringify({ tags: ['jobs:list', 'companies:list', 'sitemap'] }),
  });
  assert.equal(r.status, 200);
}
let recruiter,
  admin,
  company,
  testPassed = false;
const report = {
  environment: 'Local Nest API + PostgreSQL + Next.js; 240 QA jobs created/reused through real API',
  checks,
};
try {
  const registration = await fetch(api + '/auth/register/recruiter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email,
      password,
      name: 'QA Performance Recruiter',
      company: {
        translations: {
          vi: {
            name: companyName,
            description:
              'Dữ liệu kiểm thử tải lớn tại local. Không phải công ty hoặc cơ hội tuyển dụng thực tế.',
          },
        },
      },
    }),
  });
  if (registration.status === 201) recruiter = (await registration.json()).data;
  else {
    assert.equal(registration.status, 409);
    recruiter = (await call(api + '/auth/login', { method: 'POST', body: { email, password } }))
      .data;
  }
  company = (await call(api + '/recruiter/company', { token: recruiter.accessToken })).data;
  assert.equal(recruiter.user.email, email);
  assert.equal(
    company.translations.vi.name,
    companyName,
    'Refusing to touch a company that is not the dedicated QA fixture',
  );
  admin = (
    await call(api + '/auth/login', {
      method: 'POST',
      body: { email: backendEnv.SEED_ADMIN_EMAIL, password: backendEnv.SEED_ADMIN_PASSWORD },
    })
  ).data;
  await call(api + `/admin/companies/${company.id}/approve`, {
    token: admin.accessToken,
    method: 'PATCH',
  });
  const skills = (await call(api + '/meta/skills?lang=vi')).data,
    skill = skills.find((s) => s.slug === 'typescript') ?? skills[0];
  assert.ok(skill);
  let page = 1,
    totalPages = 1;
  const existing = new Map();
  do {
    const result = await call(api + `/recruiter/jobs?q=${marker}&limit=50&page=${page}`, {
      token: recruiter.accessToken,
    });
    result.data.forEach((j) => {
      assert.ok(j.title.startsWith(marker));
      existing.set(j.title, j);
      owned.set(j.id, j.status);
    });
    totalPages = result.meta.totalPages;
    page++;
  } while (page <= totalPages);
  const expiresAt = new Date(Date.now() + 30 * 86400000).toISOString();
  let prepared = 0;
  await parallel(
    Array.from({ length: count }, (_, index) => index + 1),
    async (number) => {
      const title = `${marker} Thực tập sinh Frontend ${String(number).padStart(3, '0')}`;
      let job = existing.get(title);
      if (!job) {
        job = (
          await call(api + '/recruiter/jobs', {
            token: recruiter.accessToken,
            method: 'POST',
            expected: 201,
            body: {
              workMode: 'REMOTE',
              isPaid: true,
              salaryMin: 3000000,
              salaryMax: 5000000,
              currency: 'VND',
              quantity: 1,
              expiresAt,
              skills: [{ skillId: skill.id, isRequired: true }],
              translations: {
                vi: {
                  title,
                  description: '**Dữ liệu kiểm thử local — không phải tin tuyển dụng thực tế.**',
                  requirements: 'Kiến thức TypeScript căn bản.',
                  benefits: 'Bản ghi QA phục vụ kiểm tra phân trang.',
                },
              },
            },
          })
        ).data;
        owned.set(job.id, job.status);
      }
      if (job.status === 'DRAFT')
        job = (
          await call(api + `/recruiter/jobs/${job.id}/publish`, {
            token: recruiter.accessToken,
            method: 'POST',
          })
        ).data;
      else if (job.status === 'CLOSED')
        job = (
          await call(api + `/recruiter/jobs/${job.id}/reopen`, {
            token: recruiter.accessToken,
            method: 'POST',
            body: { expiresAt },
          })
        ).data;
      owned.set(job.id, job.status);
      if (++prepared % 40 === 0) console.log(`Prepared ${prepared}/${count} QA jobs.`);
    },
  );
  checks.push('240 QA jobs are published through real recruiter endpoints');
  const ids = new Set();
  let last;
  for (let n = 1; n <= 20; n++) {
    const result = await call(api + `/jobs?q=${marker}&lang=en&limit=12&page=${n}`);
    assert.equal(result.meta.total, count);
    assert.equal(result.meta.totalPages, 20);
    assert.equal(result.data.length, 12);
    result.data.forEach((j) => {
      assert.equal(j.locale, 'vi');
      ids.add(j.id);
    });
    last = result;
  }
  assert.equal(ids.size, count);
  checks.push(
    'All 20 API pages contain 240 unique jobs; each page has 12 items and correct totals',
  );
  checks.push('English search falls back to real Vietnamese-only jobs and preserves their locale');
  const pageUrl = `${web}/en/jobs?q=${marker}&page=20`;
  const htmlResponse = await fetch(pageUrl);
  assert.equal(htmlResponse.status, 200);
  const dom = new JSDOM(await htmlResponse.text()),
    document = dom.window.document;
  assert.equal(document.querySelectorAll('article.job-card').length, 12);
  assert.ok(document.querySelector('.pagination')?.textContent.includes('240'));
  const jobLinks = [...document.querySelectorAll('.job-title')].map((a) => a.getAttribute('href'));
  assert.ok(jobLinks.every((href) => href.startsWith('/vi/jobs/')));
  assert.ok(document.querySelector('.pagination a')?.getAttribute('href').includes('page=19'));
  dom.window.close();
  report.frontend = { url: pageUrl, renderedCards: 12, total: count, totalPages: 20 };
  checks.push(
    'Real Next.js page 20 renders exactly 12 cards, total 240, previous-page link and correct /vi job links',
  );
  const sample = last.data[0];
  report.sample = { id: sample.id, slug: sample.slug, companySlug: company.translations.vi.slug };
  for (const missing of [
    `/en/jobs/${sample.slug}`,
    `/en/companies/${company.translations.vi.slug}`,
  ]) {
    const response = await fetch(web + missing);
    assert.equal(response.status, 404, missing);
  }
  checks.push('Missing English job/company translations return actual HTTP 404 responses');
  if (process.argv.includes('--inspect')) {
    console.log(
      `Inspect ${pageUrl} now. Press Enter to continue and close QA jobs (automatic cleanup after 120 seconds).`,
    );
    await new Promise((resolve) => {
      const timer = setTimeout(done, 120000);
      function done() {
        clearTimeout(timer);
        process.stdin.off('data', done);
        process.stdin.pause();
        resolve();
      }
      process.stdin.once('data', done);
    });
  }
  await call(api + `/recruiter/jobs/${sample.id}/close`, {
    token: recruiter.accessToken,
    method: 'POST',
  });
  owned.set(sample.id, 'CLOSED');
  await invalidate();
  const closed = await fetch(web + `/vi/jobs/${sample.slug}`);
  assert.equal(closed.status, 200);
  const closedDom = new JSDOM(await closed.text());
  assert.ok(
    [...closedDom.window.document.querySelectorAll('meta[name="robots"]')].some((m) =>
      m.content.includes('noindex'),
    ),
  );
  assert.equal(
    closedDom.window.document.querySelectorAll('script[type="application/ld+json"]').length,
    0,
  );
  closedDom.window.close();
  checks.push(
    'A newly closed job returns 200/noindex with no JobPosting after authenticated cache invalidation',
  );
  testPassed = true;
} finally {
  const cleanupErrors = [];
  if (recruiter) {
    await parallel(
      [...owned].filter(([, status]) => status === 'PUBLISHED').map(([id]) => id),
      async (id) => {
        try {
          await call(api + `/recruiter/jobs/${id}/close`, {
            token: recruiter.accessToken,
            method: 'POST',
          });
          owned.set(id, 'CLOSED');
        } catch (error) {
          cleanupErrors.push({ id, message: error.message });
        }
      },
    );
  }
  if (admin && company) {
    try {
      await call(api + `/admin/companies/${company.id}/reject`, {
        token: admin.accessToken,
        method: 'PATCH',
        body: {
          reason: 'Local performance QA completed; hide test-only company from public search.',
        },
      });
      await invalidate();
    } catch (error) {
      cleanupErrors.push({ companyId: company.id, message: error.message });
    }
  }
  report.passed = testPassed;
  report.cleanup = {
    recordsDeleted: 0,
    closedJobs: [...owned.values()].filter((s) => s === 'CLOSED').length,
    companyApprovalRevoked: !!admin && cleanupErrors.length === 0,
    errors: cleanupErrors,
  };
  writeFileSync(
    path.join(root, 'docs/fe/evidence/large-api-list.json'),
    JSON.stringify(report, null, 2) + '\n',
  );
  console.log(JSON.stringify(report, null, 2));
  if (cleanupErrors.length) process.exitCode = 1;
}
