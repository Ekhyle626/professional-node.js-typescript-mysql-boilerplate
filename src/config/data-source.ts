import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { User } from '../entities/User';

const isProduction = process.env.NODE_ENV === 'production';

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  username: process.env.DB_USERNAME || process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || process.env.DB_NAME || 'boilerplate_db',
  synchronize: !isProduction,
  logging: false,
  entities: [User],
  migrations: ['dist/migrations/**/*.js'],
  ...(isProduction && {
    ssl: { rejectUnauthorized: false },
  }),
});