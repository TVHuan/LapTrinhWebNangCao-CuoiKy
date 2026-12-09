/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  rootDir: 'src',
  moduleFileExtensions: ['js', 'json', 'ts'],
  testRegex: '.*\\.spec\\.ts$',
  setupFiles: ['<rootDir>/../test/setup-env.ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/../tsconfig.json' }],
  },
  // Phạm vi đo coverage: mã chạy trong ứng dụng. Loại ra, kèm lý do:
  // - main.ts, *.module.ts: chỉ khởi động và khai báo DI, không có logic.
  // - database/migrations, database/seeds: script dữ liệu chạy một lần bằng CLI.
  // - *.cli.ts, *-check.ts: lệnh chạy tay (cron, kiểm tra kết nối Cloudinary/SMTP thật).
  // - modules/ai/benchmark: bộ chấm benchmark chạy tay, không nằm trong API.
  collectCoverageFrom: [
    '**/*.ts',
    '!**/*.spec.ts',
    '!main.ts',
    '!**/*.module.ts',
    '!database/migrations/**',
    '!database/seeds/**',
    '!**/*.cli.ts',
    '!**/*-check.ts',
    '!modules/ai/benchmark/**',
  ],
  coverageDirectory: '../coverage',
};
