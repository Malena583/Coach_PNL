import { Router } from 'express';
import { dataSource } from '../database/dataSource';
import { sendSuccess } from './response';

const healthRouter = Router();

healthRouter.get('/health', async (_request, response, next) => {
  try {
    await dataSource.query('SELECT 1');
    return sendSuccess(response, { status: 'ok', database: 'ok' });
  } catch (error) {
    return next(error);
  }
});

export default healthRouter;
