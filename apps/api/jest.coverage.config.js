/**
 * Coverage tổng hợp của backend: chạy unit test (src/**\/*.spec.ts) và e2e (test/**\/*.e2e-spec.ts)
 * trong một lần Jest, nên số liệu được gộp sẵn, không cần công cụ ngoài.
 * Chạy: `npm run test:cov:all` (cần Postgres như test e2e). Báo cáo HTML ở coverage/all/.
 * Dưới ngưỡng `coverageThreshold` thì lệnh trả lỗi.
 */
const unit = require('./jest.config.js');
const e2e = require('./test/jest-e2e.config.js');

const shared = {
  testEnvironment: 'node',
  rootDir: __dirname,
  moduleFileExtensions: ['js', 'json', 'ts'],
  setupFiles: ['<rootDir>/test/setup-env.ts'],
  transform: {
    '^.+\.ts$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.json' }],
  },
};

/** Cùng phạm vi đo với jest.config.js (ở đó rootDir là src/). */
const fromSrc = (pattern) =>
  pattern.startsWith('!') ? `!src/${pattern.slice(1)}` : `src/${pattern}`;

/** @type {import('jest').Config} */
module.exports = {
  rootDir: __dirname,
  projects: [
    { ...shared, displayName: 'unit', roots: ['<rootDir>/src'], testRegex: unit.testRegex },
    { ...shared, displayName: 'e2e', roots: ['<rootDir>/test'], testRegex: e2e.testRegex },
  ],
  collectCoverageFrom: unit.collectCoverageFrom.map(fromSrc),
  coverageDirectory: '<rootDir>/coverage/all',
  coverageReporters: ['text-summary', 'json-summary', 'html'],
  // Ngưỡng tối thiểu, đặt thấp hơn số đo thực tế vài điểm để chặn tụt coverage
  // (đo ngày 09/12/2026: statements 96,96%, branches 85,04%, functions 96,95%, lines 98,21%).
  coverageThreshold: {
    global: { statements: 95, branches: 80, functions: 95, lines: 95 },
  },
};
