import { Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseConfig } from '../config/database.config';
import { buildDataSourceOptions } from './data-source-options';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [databaseConfig.KEY],
      useFactory: (config: ConfigType<typeof databaseConfig>) => ({
        ...buildDataSourceOptions(config.url),
        // Mặc định thử lại 9 lần; giảm xuống để quên bật Docker thì báo lỗi nhanh.
        maxQueryExecutionTime: 500,
        extra: {
          max: config.poolMax,
          connectionTimeoutMillis: config.connectTimeoutMs,
          idleTimeoutMillis: 30000,
          statement_timeout: config.statementTimeoutMs,
          query_timeout: config.statementTimeoutMs + 2000,
          application_name: 'internpath-api',
        },
        retryAttempts: 3,
        retryDelay: 2000,
      }),
    }),
  ],
})
export class DatabaseModule {}
