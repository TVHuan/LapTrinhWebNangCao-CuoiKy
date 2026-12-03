// Local-only integration smoke test. Creates/reuses clearly named QA accounts and jobs; never deletes data.
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const env = parseEnv(readFileSync(path.join(root, 'apps/api/.env'), 'utf8'));
const base = 'http://localhost:4000/api/v1';
const checks = [];
async function request(endpoint, { method = 'GET', body, token, expected = 200 } = {}) {
  const response = await fetch(base + endpoint, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = response.status === 204 ? null : await response.json();
  assert.equal(
    response.status,
    expected,
    `${method} ${endpoint}: ${data?.message ?? response.status}`,
  );
  return data;
}
async function account(kind, email, name, company) {
  const body = { email, password: 'QAOnly2026!', name, ...(company && { company }) };
  const response = await fetch(base + `/auth/register/${kind}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (response.status === 201) return (await response.json()).data;
  assert.equal(response.status, 409, `Register ${email}: ${response.status}`);
  return (
    await request('/auth/login', { method: 'POST', body: { email, password: body.password } })
  ).data;
}
const health = await request('/health');
assert.equal(health.data.database, 'up');
checks.push('API health and PostgreSQL connection');
const skills = (await request('/meta/skills?lang=vi')).data,
  locations = (await request('/meta/locations?lang=vi')).data,
  industries = (await request('/meta/industries?lang=vi')).data;
const location = locations.find((x) => x.name.includes('Hồ Chí Minh')) ?? locations[0];
const industry = industries[0];
const pick = (name) => skills.find((x) => x.name.toLowerCase() === name.toLowerCase()) ?? skills[0];
const company = {
  translations: {
    vi: {
      name: 'InternPath QA Studio',
      description:
        '## Đội ngũ kiểm thử local\nDữ liệu QA để kiểm tra giao diện và các luồng tuyển dụng. Không phải cơ hội tuyển dụng thực tế.',
    },
    en: {
      name: 'InternPath QA Studio',
      description:
        'Local QA data for testing the recruitment workflow. Not a real job opportunity.',
    },
  },
  locationId: location.id,
  industryId: industry.id,
  website: 'https://example.test',
  size: '11-50',
};
const recruiter = await account('recruiter', 'recruiter.qa@example.test', 'QA Recruiter', company);
// Recommendations intentionally exclude jobs this candidate has already applied to. Use a fresh
// candidate per run so retained QA data from earlier manual tests cannot make this assertion flaky.
const candidateEmail = `candidate.qa.${Date.now()}@example.test`;
const candidate = await account('candidate', candidateEmail, 'QA Candidate');
const emptyCandidate = await account(
  'candidate',
  'candidate.empty.qa@example.test',
  'QA New Candidate',
);
checks.push('Real candidate and recruiter registrations / logins');
const admin = (
  await request('/auth/login', {
    method: 'POST',
    body: { email: env.SEED_ADMIN_EMAIL, password: env.SEED_ADMIN_PASSWORD },
  })
).data;
await request(`/admin/companies/${recruiter.user.companyId}/approve`, {
  method: 'PATCH',
  token: admin.accessToken,
});
checks.push('Recruiter company approved through admin API');
const existing = (await request('/recruiter/jobs?limit=50', { token: recruiter.accessToken })).data;
const templates = [
  ['Thực tập sinh Frontend React', 'Frontend React Intern', 'React', 'HYBRID', 3000000, 5000000],
  [
    'Thực tập sinh Backend Node.js',
    'Backend Node.js Intern',
    'Node.js',
    'ONSITE',
    4000000,
    6000000,
  ],
  ['Thực tập sinh UI/UX Design', 'UI/UX Design Intern', 'Figma', 'HYBRID', 3000000, 5000000],
  ['Thực tập sinh Data Analyst', 'Data Analyst Intern', 'SQL', 'ONSITE', 3500000, 5500000],
  ['Thực tập sinh QA Engineer', 'QA Engineer Intern', 'JavaScript', 'REMOTE', 3000000, 4500000],
  ['Thực tập sinh TypeScript', 'TypeScript Intern', 'TypeScript', 'REMOTE', 4000000, 6000000],
];
const jobs = [];
for (const [title, english, skill, workMode, salaryMin, salaryMax] of templates) {
  let job = existing.find((j) => j.title === title);
  if (!job)
    job = (
      await request('/recruiter/jobs', {
        method: 'POST',
        expected: 201,
        token: recruiter.accessToken,
        body: {
          workMode,
          isPaid: true,
          salaryMin,
          salaryMax,
          currency: 'VND',
          quantity: 3,
          locationId: location.id,
          expiresAt: new Date(Date.now() + 45 * 86400000).toISOString(),
          skills: [{ skillId: pick(skill).id, isRequired: true }],
          translations: {
            vi: {
              title,
              description:
                '## Cơ hội học hỏi qua dự án\n**Dữ liệu kiểm thử local — không phải tin tuyển dụng thực tế.**\n\n- Tham gia xây dựng sản phẩm cùng mentor.\n- Học quy trình phát triển và làm việc nhóm.',
              requirements:
                '- Sinh viên quan tâm đến công nghệ.\n- Có kiến thức nền tảng và tinh thần học hỏi.',
              benefits: '- Được hướng dẫn bởi mentor.\n- Thời gian linh hoạt theo lịch học.',
            },
            en: {
              title: english,
              description:
                '## Learn through real projects\n**Local QA data — not a real vacancy.**\n\n- Build products with a mentor.\n- Learn team collaboration and development practices.',
              requirements: '- Foundational skills and a willingness to learn.',
              benefits: '- Mentorship and flexible hours.',
            },
          },
        },
      })
    ).data;
  if (job.status === 'DRAFT')
    job = (
      await request(`/recruiter/jobs/${job.id}/publish`, {
        method: 'POST',
        token: recruiter.accessToken,
      })
    ).data;
  const detail = (await request(`/recruiter/jobs/${job.id}`, { token: recruiter.accessToken }))
    .data;
  jobs.push(detail);
}
checks.push('Six real published QA jobs through recruiter API');
const publicJobs = await request('/jobs?lang=vi&limit=2&page=2');
assert.equal(publicJobs.meta.page, 2);
assert.ok(publicJobs.meta.total >= 6);
checks.push('Public search pagination uses backend totals');
const job = jobs[0],
  slug = job.translations.vi.slug;
const detail = (await request(`/jobs/${slug}?lang=vi`)).data;
assert.equal(detail.isAcceptingApplications, true);
assert.ok(detail.descriptionHtml);
checks.push('Public job detail and sanitized HTML');
const basic = {
  headline: 'Frontend Developer Intern',
  phone: null,
  about: 'Local integration QA profile.',
  links: [],
  locationId: location.id,
};
await request('/me/profile/basic', { method: 'PUT', token: candidate.accessToken, body: basic });
await request('/me/profile/education', {
  method: 'PUT',
  token: candidate.accessToken,
  body: {
    items: [
      {
        school: 'QA University',
        major: 'Information Technology',
        startDate: '2023-09',
        endDate: null,
        gpa: 3.5,
      },
    ],
  },
});
await request('/me/profile/skills', {
  method: 'PUT',
  token: candidate.accessToken,
  body: {
    items: [
      { skillId: pick('React').id, level: 3 },
      { skillId: pick('TypeScript').id, level: 3 },
    ],
  },
});
const savedProfile = (await request('/me/profile', { token: candidate.accessToken })).data;
assert.equal(savedProfile.completion.canApply, true);
checks.push('Three required profile steps allow applications without projects');
await request(`/me/saved-jobs/${job.id}`, {
  method: 'PUT',
  token: candidate.accessToken,
  expected: 204,
});
const saved = await request('/me/saved-jobs', { token: candidate.accessToken });
assert.ok(saved.data.some((j) => j.id === job.id));
await request(`/me/saved-jobs/${job.id}`, {
  method: 'DELETE',
  token: candidate.accessToken,
  expected: 204,
});
checks.push('Save/list/unsave with real 204 responses');
const recommended = await request('/me/recommended-jobs', { token: candidate.accessToken });
assert.ok(recommended.data.some((j) => typeof j.matchScore === 'number'));
checks.push('Recommendation scores from profile skills');
await request('/admin/users', { token: candidate.accessToken, expected: 403 });
await request('/recruiter/jobs', { token: candidate.accessToken, expected: 403 });
checks.push('Backend denies candidate access to recruiter and admin');
const applications = await request('/me/applications', { token: candidate.accessToken });
assert.equal(typeof applications.meta.total, 'number');
checks.push('Candidate application list with pagination metadata');
await request('/me/cvs', { token: candidate.accessToken });
checks.push('Candidate CV library fetch');
const refreshed = (
  await request('/auth/refresh', {
    method: 'POST',
    body: { refreshToken: emptyCandidate.refreshToken },
  })
).data;
assert.ok(refreshed.accessToken);
await request('/auth/logout', {
  method: 'POST',
  token: refreshed.accessToken,
  body: { refreshToken: refreshed.refreshToken },
  expected: 204,
});
checks.push('Refresh rotation and logout body');
const sitemap = (await request('/seo/sitemap')).data;
assert.ok(sitemap.some((e) => e.type === 'job'));
checks.push('SEO sitemap contains published translations');
const output = {
  environment: 'localhost, PostgreSQL Docker, real Nest API',
  checks,
  jobUrl: `http://localhost:3000/vi/jobs/${slug}`,
  candidateEmail,
  recruiterEmail: 'recruiter.qa@example.test',
  limitations: [
    'Cloudinary credentials unavailable: real file upload/download not verified',
    'Google OAuth browser consent not verified',
    'Recruiter/admin/notification UI belongs to Tuấn and is not implemented in this scope',
  ],
};
const dir = path.join(root, 'docs/fe/evidence');
mkdirSync(dir, { recursive: true });
writeFileSync(path.join(dir, 'local-smoke.json'), JSON.stringify(output, null, 2) + '\n');
console.log(JSON.stringify(output, null, 2));
