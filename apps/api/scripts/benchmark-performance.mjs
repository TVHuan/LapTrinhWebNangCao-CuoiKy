// EXPLAIN ANALYZE on disposable, transaction-scoped local fixtures. Never production.
import { Client } from 'pg';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const url =
  process.env.AUDIT_DATABASE_URL ?? 'postgresql://ltwnc:ltwnc@localhost:5435/ltwnc_perf_test';
assert.ok(['localhost', '127.0.0.1'].includes(new URL(url).hostname));
assert.equal(new URL(url).pathname, '/ltwnc_perf_test');
const db = new Client({ connectionString: url });
await db.connect();
const candidate = randomUUID(),
  recruiter = randomUUID(),
  company = randomUUID(),
  profile = randomUUID();
const prefix = `benchmark-${Date.now()}`;
async function plan(sql, params = []) {
  const result = await db.query('EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ' + sql, params);
  const value = result.rows[0]['QUERY PLAN'][0];
  const indexes = [];
  function visit(node) {
    if (node['Index Name']) indexes.push(node['Index Name']);
    for (const child of node.Plans ?? []) visit(child);
  }
  visit(value.Plan);
  return {
    executionMs: value['Execution Time'],
    rows: value.Plan['Actual Rows'],
    indexes: [...new Set(indexes)],
    plan: value.Plan,
  };
}
try {
  await db.query('BEGIN');
  await db.query(
    "INSERT INTO users(id,email,name,role) VALUES ($1,$2,'Candidate','CANDIDATE'),($3,$4,'Recruiter','RECRUITER')",
    [candidate, `${prefix}-c@test.local`, recruiter, `${prefix}-r@test.local`],
  );
  await db.query("INSERT INTO companies(id,owner_id,status) VALUES($1,$2,'APPROVED')", [
    company,
    recruiter,
  ]);
  await db.query(
    "INSERT INTO company_translations(company_id,locale,name,slug,search_text) VALUES($1,'vi','Benchmark company',$2,'benchmark')",
    [company, prefix],
  );
  await db.query(
    "INSERT INTO jobs(company_id,short_id,status,is_hidden,expires_at,published_at) SELECT $1,'bench'||lpad(i::text,7,'0'),'PUBLISHED',false,now()+interval '30 days',now() FROM generate_series(1,10000) i",
    [company],
  );
  await db.query(
    "INSERT INTO job_translations(job_id,locale,title,slug,description,search_text) SELECT id,'vi','Benchmark opportunity',short_id,repeat('long description ',50),CASE WHEN short_id::text LIKE '%000' THEN 'rareterm typescript' ELSE 'ordinary typescript' END FROM jobs WHERE company_id=$1",
    [company],
  );
  await db.query(
    "INSERT INTO job_translations(job_id,locale,title,slug,description,search_text) SELECT id,'en','Benchmark opportunity',short_id,'English',CASE WHEN short_id::text LIKE '%000' THEN 'rareterm typescript' ELSE 'ordinary typescript' END FROM jobs WHERE company_id=$1",
    [company],
  );
  await db.query(
    "INSERT INTO candidate_profiles(id,user_id,links,completed_steps) VALUES($1,$2,'[]','{}')",
    [profile, candidate],
  );
  await db.query(
    "INSERT INTO educations(profile_id,school,start_date) SELECT $1,'School '||i,'2020-01-01'::date FROM generate_series(1,10)i",
    [profile],
  );
  await db.query(
    'INSERT INTO candidate_skills(profile_id,skill_id,level) SELECT $1,id,3 FROM skills ORDER BY id LIMIT 30',
    [profile],
  );
  await db.query(
    "INSERT INTO projects(profile_id,name,tech_stack) SELECT $1,'Project '||i,ARRAY['TypeScript'] FROM generate_series(1,10)i",
    [profile],
  );
  // Analyze only the disposable test database; roll back fixtures afterwards.
  for (const table of [
    'jobs',
    'job_translations',
    'candidate_profiles',
    'educations',
    'candidate_skills',
    'projects',
  ])
    await db.query(`ANALYZE ${table}`);
  const base = `SELECT j.id FROM jobs j JOIN companies c ON c.id=j.company_id JOIN job_translations tv ON tv.job_id=j.id AND tv.locale='vi' LEFT JOIN job_translations tl ON tl.job_id=j.id AND tl.locale='vi' WHERE j.status='PUBLISHED' AND NOT j.is_hidden AND j.expires_at>now() AND c.status='APPROVED' AND `;
  await db.query("SELECT gin_clean_pending_list('idx_job_translations_search_trgm')");
  const originalSearch = await plan(
    base +
      "COALESCE(tl.search_text,tv.search_text) LIKE '%rareterm%' ORDER BY j.published_at DESC,j.id ASC LIMIT 12",
  );
  const indexedSearch = await plan(
    base + "tv.search_text LIKE '%rareterm%' ORDER BY j.published_at DESC,j.id ASC LIMIT 12",
  );
  assert.equal(originalSearch.rows, indexedSearch.rows);
  console.log(
    JSON.stringify({
      searchIndexes: indexedSearch.indexes,
      searchBeforeMs: originalSearch.executionMs,
      searchAfterMs: indexedSearch.executionMs,
    }),
  );
  const cartesian = await plan(
    'SELECT p.*,e.*,cs.*,s.*,pr.* FROM candidate_profiles p LEFT JOIN educations e ON e.profile_id=p.id LEFT JOIN candidate_skills cs ON cs.profile_id=p.id LEFT JOIN skills s ON s.id=cs.skill_id LEFT JOIN projects pr ON pr.profile_id=p.id WHERE p.user_id=$1',
    [candidate],
  );
  const batches = [
    await plan('SELECT * FROM candidate_profiles WHERE user_id=$1', [candidate]),
    await plan('SELECT * FROM educations WHERE profile_id=$1', [profile]),
    await plan(
      'SELECT cs.*,s.* FROM candidate_skills cs LEFT JOIN skills s ON s.id=cs.skill_id WHERE cs.profile_id=$1',
      [profile],
    ),
    await plan('SELECT * FROM projects WHERE profile_id=$1', [profile]),
  ];
  // This benchmark connection is serial; do not Promise.all real app transaction statements.
  assert.equal(cartesian.rows, 3000);
  assert.equal(
    batches.reduce((sum, item) => sum + item.rows, 0),
    51,
  );
  const report = {
    environment: 'PostgreSQL 16 local disposable fixtures; transaction rolled back',
    dataset: { jobs: 10000, translations: 20000, education: 10, skills: 30, projects: 10 },
    search: { original: originalSearch, rewrite: indexedSearch },
    profile: { original: cartesian, batches },
    limitations: [
      'Local execution samples, not production latency or a load test.',
      'The profile comparison measures SQL rows/plans, not ORM hydration or cross-region network time.',
    ],
  };
  mkdirSync(path.join(root, 'docs/performance'), { recursive: true });
  writeFileSync(
    path.join(root, 'docs/performance/sql-verification.json'),
    JSON.stringify(report, null, 2) + '\n',
  );
  console.log(
    JSON.stringify({
      searchMs: { before: originalSearch.executionMs, after: indexedSearch.executionMs },
      profileRows: {
        before: cartesian.rows,
        after: batches.reduce((sum, item) => sum + item.rows, 0),
      },
    }),
  );
} finally {
  await db.query('ROLLBACK');
  await db.end();
}
