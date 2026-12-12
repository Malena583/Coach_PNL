import express from 'express';
import cookieParser from 'cookie-parser';
import { errorHandler } from './common/errorHandler';
import healthRouter from './common/health.routes';
import authRouter from './modules/auth/routes/auth.routes';

export const app = express();

app.use(express.json());
app.use(cookieParser());
app.use('/api', (_request, response, next) => {
  response.setHeader('Cache-Control', 'no-store');
  next();
});
app.use('/api', healthRouter);
app.use('/api/auth', authRouter);
app.use(errorHandler);
