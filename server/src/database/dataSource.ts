import 'reflect-metadata';
import { resolve } from 'node:path';
import { DataSource } from 'typeorm';
import { env } from '../config/env';

export const dataSource = new DataSource({
  type: 'postgres',
  url: env.DATABASE_URL,
  synchronize: false,
   logging: ['error'],
  entities: [resolve(__dirname, '../modules/**/entity/*{.ts,.js}')],
  migrations: [`${__dirname}/migrations/*{.ts,.js}`],
});

