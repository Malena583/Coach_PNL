import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { env } from '../config/env';
import { RefreshToken } from '../modules/auth/entity/RefreshToken';
import { User } from '../modules/auth/entity/User';

export const dataSource = new DataSource({
  type: 'postgres',
  url: env.DATABASE_URL,
  synchronize: false,
  logging: env.NODE_ENV === 'development',
  entities: [User, RefreshToken],
  migrations: [`${__dirname}/migrations/*{.ts,.js}`],
});


