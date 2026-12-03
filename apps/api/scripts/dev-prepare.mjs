// Chỉ chuẩn bị kết nối cho dev; không reset hoặc seed lại dữ liệu hiện có.
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const root = fileURLToPath(new URL('../', import.meta.url));
const envPath = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envPath)) process.loadEnvFile(envPath);

async function checkDatabase() {
  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000,
  });
  // Nếu server đóng kết nối ngay sau SELECT, vẫn đóng client trong finally.
  client.on('error', () => {});
  try {
    await client.connect();
    await client.query('SELECT 1');
  } finally {
    await client.end();
  }
}

async function prepare() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'Lệnh dev chỉ dành cho development. Production dùng npm run build và npm start.',
    );
  }
  if (!process.env.DATABASE_URL) {
    throw new Error('Thiếu DATABASE_URL. Chạy npm run env trong apps/api rồi điền apps/api/.env.');
  }
  const url = new URL(process.env.DATABASE_URL);
  try {
    await checkDatabase();
  } catch (error) {
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    const composePort = process.env.POSTGRES_PORT || '5435';
    if (!local || (url.port || '5432') !== composePort || error.code !== 'ECONNREFUSED') {
      throw new Error(
        `Không kết nối được PostgreSQL tại ${url.hostname}:${url.port || '5432'} (${error.code || 'lỗi kết nối'}). Kiểm tra DATABASE_URL và trạng thái database.`,
      );
    }
    console.log(`PostgreSQL chưa chạy ở cổng ${composePort}. Đang bật PostgreSQL và Mailpit…`);
    const result = spawnSync('docker', ['compose', 'up', '-d', '--wait', '--wait-timeout', '60'], {
      cwd: root,
      stdio: 'inherit',
      timeout: 90000,
      windowsHide: true,
    });
    if (result.error || result.status !== 0) {
      throw new Error(
        'Không bật được Docker Compose. Mở Docker Desktop, chờ engine sẵn sàng rồi chạy lại npm run dev:api từ gốc repo.',
      );
    }
    await checkDatabase();
  }
  console.log('PostgreSQL đã sẵn sàng. Đang khởi động API…');
}

prepare().catch((error) => {
  console.error(`[dev] ${error.message}`);
  process.exitCode = 1;
});
