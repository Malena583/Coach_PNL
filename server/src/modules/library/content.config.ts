import express, { Router } from 'express';
import {
  cloudinaryUploadProfiles,
  uploadCloudinaryAsset,
  verifyCloudinaryImageToken,
} from '../../common/cloudinary/assetUpload';
import { createContentModule } from '../../common/crud/createContentModule';
import { HttpError } from '../../common/HttpError';
import { authenticate } from '../../common/middleware/authenticate';
import { authorize } from '../../common/middleware/authorize';
import { sendSuccess } from '../../common/response';
import { env } from '../../config/env';
import { LibraryItem } from './entity/LibraryItem';
import {
  createLibraryItemSchema,
  libraryItemQuerySchema,
  updateLibraryItemSchema,
} from './schema/library.schema';
import { createLibraryAssetLifecycleHooks } from './service/assetLifecycle';

const permissions = {
  read: 'library:manage',
  create: 'library:create',
  update: 'library:update',
  delete: 'library:delete',
} as const;

const lifecycleHooks = createLibraryAssetLifecycleHooks();
const libraryModule = createContentModule<LibraryItem>({
  path: '/api/library',
  entity: LibraryItem,
  searchFields: ['title', 'authors'],
  filterFields: ['type'],
  filterSchemas: { type: libraryItemQuerySchema },
  relations: ['techniques'],
  relationIdFields: { techniques: 'techniqueIds' },
  slugSource: (input) => input.title,
  prepareInput: (input) => prepareCoverInput(input as LibraryInput),
  prepareUpdateInput: (previous, input) =>
    prepareCoverInput(input as LibraryInput, previous),
  createSchema: createLibraryItemSchema,
  updateSchema: updateLibraryItemSchema,
  ...lifecycleHooks,
  permissions,
});

const router = Router();
router.get(
  '/admin/cover-upload-config',
  authenticate,
  authorize('library:create'),
  (_request, response) => {
    sendSuccess(response, {
      configured: Boolean(
        env.CLOUDINARY_CLOUD_NAME &&
          env.CLOUDINARY_API_KEY &&
          env.CLOUDINARY_API_SECRET,
      ),
      profiles: { cover: cloudinaryUploadProfiles.cover },
      maxRequestSizeBytes:
        cloudinaryUploadProfiles.cover.maxFileSizeBytes,
    });
  },
);
router.post(
  '/admin/cover-upload',
  authenticate,
  authorize('library:create'),
  express.raw({
    type: () => true,
    limit: cloudinaryUploadProfiles.cover.maxFileSizeBytes,
  }),
  async (request, response, next) => {
    try {
      if (!Buffer.isBuffer(request.body)) {
        throw new HttpError(400, 'INVALID_COVER_UPLOAD', 'Selecciona una portada');
      }
      const uploaded = await uploadCloudinaryAsset(request.body, 'cover');
      sendSuccess(response, uploaded, 201);
    } catch (error: unknown) {
      next(error);
    }
  },
);
router.use(libraryModule.router);

export const contentModule = { path: '/api/library', router };

interface LibraryInput extends Partial<LibraryItem> {
  coverAssetToken?: string;
}

function prepareCoverInput(
  input: LibraryInput,
  previous?: LibraryItem,
): Partial<LibraryItem> {
  const prepared = { ...input };
  delete prepared.coverAssetToken;
  const hasCoverUrl = 'coverUrl' in input;
  const hasCoverPublicId = 'coverPublicId' in input;
  if (!hasCoverUrl && !hasCoverPublicId) return prepared;

  const coverUrl = input.coverUrl || null;
  const coverPublicId = input.coverPublicId || null;
  if (!coverUrl && !coverPublicId) {
    prepared.coverUrl = null;
    prepared.coverPublicId = null;
    return prepared;
  }
  if (!coverUrl || !coverPublicId) {
    throw new HttpError(
      400,
      'INVALID_LIBRARY_COVER',
      'La portada no coincide con la subida realizada',
    );
  }
  if (
    previous &&
    previous.coverUrl === coverUrl &&
    previous.coverPublicId === coverPublicId
  ) {
    return prepared;
  }
  if (!input.coverAssetToken) {
    throw new HttpError(
      400,
      'INVALID_LIBRARY_COVER',
      'Vuelve a subir la portada antes de guardar',
    );
  }
  const mediaType = verifyCloudinaryImageToken(
    input.coverAssetToken,
    coverUrl,
    coverPublicId,
  );
  if (mediaType !== 'IMAGE') {
    throw new HttpError(
      400,
      'INVALID_LIBRARY_COVER',
      'La portada debe ser PNG, JPG o WEBP subida a Cloudinary',
    );
  }
  return prepared;
}
