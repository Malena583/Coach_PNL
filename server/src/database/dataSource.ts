import 'reflect-metadata';
import { resolve } from 'node:path';
import { DataSource } from 'typeorm';
import type { Logger } from 'typeorm';
import { env } from '../config/env';

class QuietDatabaseLogger implements Logger {
  logQuery(): void {}
  logQueryError(): void {}
  logQuerySlow(): void {}
  logSchemaBuild(): void {}
  logMigration(): void {}
  log(): void {}
}

export const dataSource = new DataSource({
  type: 'postgres',
  url: env.DATABASE_URL,
  synchronize: false,
  logging: false,
  logger: new QuietDatabaseLogger(),
  entities: [resolve(__dirname, '../modules/**/entity/*{.ts,.js}')],
  migrations: [`${__dirname}/migrations/*{.ts,.js}`],
});

