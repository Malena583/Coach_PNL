import express, { Router } from 'express';
import { ContentStatus } from '../../common/crud/ContentStatus';
import { createContentModule } from '../../common/crud/createContentModule';
import { HttpError } from '../../common/HttpError';
import { authenticate } from '../../common/middleware/authenticate';
import { authorize } from '../../common/middleware/authorize';
import { validate } from '../../common/middleware/validate';
import { sendSuccess } from '../../common/response';
import { dataSource } from '../../database/dataSource';
import { env } from '../../config/env';
import { MusicCategory } from './entity/MusicCategory';
import { MusicTrack } from './entity/MusicTrack';
import {
  createMusicCategorySchema,
  createMusicTrackSchema,
  musicPreviewSchema,
  musicTrackQuerySchema,
  updateMusicCategorySchema,
  updateMusicTrackSchema,
} from './schema/music.schema';
import { deleteCloudinaryAsset } from '../../common/cloudinary/assetUpload';
import {
  cloudinaryAudioConfig,
  uploadMusicAudio,
} from './service/cloudinaryUpload';
import { resolveMusicPlayerUrl } from './musicUrl';

const permissions = {
  read: 'music:manage',
  create: 'music:create',
  update: 'music:update',
  delete: 'music:delete',
} as const;

const categoriesModule = createContentModule<MusicCategory>({
  path: '/api/music/categories',
  entity: MusicCategory,
  searchFields: ['title'],
  filterFields: [],
  slugSource: (input) => input.title,
  createSchema: createMusicCategorySchema,
  updateSchema: updateMusicCategorySchema,
  permissions,
});

const musicModule = createContentModule<MusicTrack>({
  path: '/api/music',
  entity: MusicTrack,
  searchFields: ['title', 'author', 'notes'],
  filterFields: ['categoryId'],
  filterSchemas: {
    categoryId: musicTrackQuerySchema,
  },
  relations: ['category', 'techniques'],
  requiredPublicRelations: ['category'],
  relationIdFields: { techniques: 'techniqueIds' },
  slugSource: (input) => input.title,
  prepareInput: async (input) => {
    const prepared: Partial<MusicTrack> = { ...input };
    if (input.url !== undefined) {
      const player = resolveMusicPlayerUrl(input.url);
      prepared.provider = player.provider;
      prepared.embedUrl = player.embedUrl;
      if (player.provider !== 'UPLOAD') {
        prepared.audioPublicId = null;
      }
    }
    if (input.categoryId) {
      const category = await dataSource
        .getRepository(MusicCategory)
        .findOneBy({ id: input.categoryId });
      if (
        !category ||
        category.deletedAt ||
        category.status !== ContentStatus.PUBLISHED
      ) {
        throw new HttpError(
          400,
          'INVALID_MUSIC_CATEGORY',
          'Selecciona una categoría publicada',
        );
      }
    }
    return prepared;
  },
  createSchema: createMusicTrackSchema,
  updateSchema: updateMusicTrackSchema,
  afterUpdate: async (previous, updated) => {
    if (
      previous.audioPublicId &&
      previous.audioPublicId !== updated.audioPublicId
    ) {
      await deletePreviousMusicAsset(previous.audioPublicId);
    }
  },
  afterDelete: async (deleted) => {
    if (deleted.audioPublicId) {
      await deletePreviousMusicAsset(deleted.audioPublicId);
    }
  },
  permissions,
});

const router = Router();
router.use('/categories', categoriesModule.router);
router.post(
  '/admin/preview',
  authenticate,
  authorize('music:create'),
  validate(musicPreviewSchema),
  (request, response) => {
    sendSuccess(response, resolveMusicPlayerUrl(request.body.url));
  },
);
router.get('/admin/upload-config', authenticate, authorize('music:create'), (_request, response) => {
    const configured = Boolean(
      env.CLOUDINARY_CLOUD_NAME &&
        env.CLOUDINARY_API_KEY &&
        env.CLOUDINARY_API_SECRET,
    );
    sendSuccess(response, {
      configured,
      mimeTypes: cloudinaryAudioConfig.mimeTypes,
      maxFileSizeBytes: cloudinaryAudioConfig.maxFileSizeBytes,
    });
});
router.post(
  '/admin/upload',
  authenticate,
  authorize('music:create'),
  express.raw({
    type: () => true,
    limit: cloudinaryAudioConfig.maxFileSizeBytes,
  }),
  async (request, response, next) => {
    try {
      const mimeType = request.get('content-type')?.split(';')[0].trim().toLowerCase();
      if (!Buffer.isBuffer(request.body) || !mimeType) {
        throw new HttpError(400, 'INVALID_AUDIO_UPLOAD', 'Envía un archivo de audio');
      }
      const result = await uploadMusicAudio(request.body, mimeType);
      sendSuccess(
        response,
        { url: result.url, provider: result.provider, publicId: result.publicId },
        201,
      );
    } catch (error: unknown) {
      next(error);
    }
  },
);
router.use(musicModule.router);

export const contentModule = { path: '/api/music', router };

async function deletePreviousMusicAsset(publicId: string): Promise<void> {
  try {
    await deleteCloudinaryAsset(publicId, 'video');
  } catch (error: unknown) {
    console.error('Cloudinary music asset cleanup failed', {
      code:
        typeof error === 'object' && error !== null && 'code' in error
          ? error.code
          : 'CLOUDINARY_DELETE_FAILED',
    });
  }
}
