import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import type { Router } from 'express';
import { errorHandler } from './common/errorHandler';
import healthRouter from './common/health.routes';
import authRouter from './modules/auth/routes/auth.routes';
import caseFileRouter from './modules/consultorio/routes/caseFile.routes';
import usersRouter from './modules/users/routes/users.routes';
import inquiriesRouter from './modules/inquiries/routes/inquiries.routes';

export const app = express();
app.set('trust proxy', 1);
app.use(express.json());
app.use(cookieParser());
app.use((_request, response, next) => {
  response.setHeader(
    'Content-Security-Policy',
    "frame-src 'self' https://open.spotify.com https://www.youtube-nocookie.com https://w.soundcloud.com; img-src 'self' https://res.cloudinary.com",
  );
  next();
});
app.use('/api', (_request, response, next) => {
  response.setHeader('Cache-Control', 'no-store');
  next();
});
app.use('/api', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/consultorio', caseFileRouter);
app.use('/api/users', usersRouter);
app.use('/api/inquiries', inquiriesRouter);
const modulesPath = join(__dirname, 'modules');
const contentConfigFile = `content.config.${__filename.endsWith('.ts') ? 'ts' : 'js'}`;
const loadModule = createRequire(__filename);
for (const moduleDirectory of readdirSync(modulesPath, { withFileTypes: true })) {
  if (!moduleDirectory.isDirectory()) continue;
  const configPath = join(modulesPath, moduleDirectory.name, contentConfigFile);
  if (!existsSync(configPath)) continue;
  const moduleConfig = loadModule(configPath) as {
    contentModule?: { path: string; router: Router };
  };
  if (!moduleConfig.contentModule) {
    throw new Error(`Missing contentModule export in ${configPath}`);
  }
  app.use(moduleConfig.contentModule.path, moduleConfig.contentModule.router);

}
const clientDist = join(__dirname, '../../client/dist');
if (existsSync(join(clientDist, 'index.html'))) {
  app.use(express.static(clientDist, { index: false }));
  app.use((request, response, next) => {
    if (request.method !== 'GET' || request.path.startsWith('/api')) {
      return next();
    }
    response.setHeader('Cache-Control', 'no-cache');
    response.sendFile(join(clientDist, 'index.html'));
  });
}
app.use(errorHandler);
