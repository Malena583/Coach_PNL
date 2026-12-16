import express, { Router } from 'express';
import {
  cloudinaryUploadProfiles,
  deleteCloudinaryAsset,
  maxImageRequestSizeBytes,
  uploadCloudinaryAsset,
  verifyCloudinaryImageToken,
} from '../../common/cloudinary/assetUpload';
import { createContentModule } from '../../common/crud/createContentModule';
import { HttpError } from '../../common/HttpError';
import { authenticate } from '../../common/middleware/authenticate';
import { authorize } from '../../common/middleware/authorize';
import { sendSuccess } from '../../common/response';
import { env } from '../../config/env';
import { Mockup, MockupType } from './entity/Mockup';
import {
  createMockupSchema,
  updateMockupSchema,
} from './schema/mockup.schema';

const permissions = {
  read: 'mockup:manage',
  create: 'mockup:create',
  update: 'mockup:update',
  delete: 'mockup:delete',
} as const;

const mockupModule = createContentModule<Mockup>({
  path: '/api/mockups',
  entity: Mockup,
  searchFields: ['title', 'description'],
  filterFields: [],
  relations: ['techniques'],
  relationIdFields: { techniques: 'techniqueIds' },
  slugSource: (input) => input.title,
  prepareInput: (input) => prepareMockupInput(input as MockupInput),
  prepareUpdateInput: (previous, input) =>
    prepareMockupInput(input as MockupInput, previous),
  createSchema: createMockupSchema,
  updateSchema: updateMockupSchema,
  afterUpdate: async (previous, updated) => {
    if (previous.imagePublicId !== updated.imagePublicId) {
      await deletePreviousMockupAsset(previous.imagePublicId);
    }
  },
  afterDelete: async (deleted) => {
    await deletePreviousMockupAsset(deleted.imagePublicId);
  },
  permissions,
});

const router = Router();
router.get('/admin/upload-config', authenticate, authorize('mockup:create'), (_request, response) => {
    sendSuccess(response, {
      configured: Boolean(
        env.CLOUDINARY_CLOUD_NAME &&
          env.CLOUDINARY_API_KEY &&
          env.CLOUDINARY_API_SECRET,
      ),
      profiles: {
        image: cloudinaryUploadProfiles.image,
        svg: cloudinaryUploadProfiles.svg,
      },
      maxRequestSizeBytes: maxImageRequestSizeBytes,
    });
});
router.post(
  '/admin/upload',
  authenticate,
  authorize('mockup:create'),
  express.raw({ type: () => true, limit: maxImageRequestSizeBytes }),
  async (request, response, next) => {
    try {
      if (!Buffer.isBuffer(request.body)) {
        throw new HttpError(400, 'INVALID_IMAGE_UPLOAD', 'Selecciona un archivo');
      }
      const uploaded = await uploadCloudinaryAsset(request.body, 'image');
      sendSuccess(response, uploaded, 201);
    } catch (error: unknown) {
      next(error);
    }
  },
);
router.use(mockupModule.router);

export const contentModule = { path: '/api/mockups', router };

function inferMockupType(
  imageUrl: string,
  imagePublicId: string | null | undefined,
  imageAssetToken: string | undefined,
): MockupType {
  if (!imagePublicId) {
    throw new HttpError(
      400,
      'MOCKUP_ASSET_REQUIRED',
      'Sube el archivo antes de guardar la maqueta',
    );
  }
  if (!imageAssetToken) {
    throw new HttpError(
      400,
      'INVALID_MOCKUP_ASSET',
      'Vuelve a subir la imagen antes de guardar la maqueta',
    );
  }
  const mediaType = verifyCloudinaryImageToken(
    imageAssetToken,
    imageUrl,
    imagePublicId,
  );
  return mediaType === 'SVG' ? MockupType.SVG : MockupType.IMAGE;
}

interface MockupInput extends Partial<Mockup> {
  imageAssetToken?: string;
}

function prepareMockupInput(
  input: MockupInput,
  previous?: Mockup,
): Partial<Mockup> {
  const prepared = { ...input };
  delete prepared.imageAssetToken;
  if (input.imageUrl === undefined) return prepared;
  if (
    previous &&
    input.imageUrl === previous.imageUrl &&
    input.imagePublicId === previous.imagePublicId
  ) {
    prepared.type = previous.type;
    return prepared;
  }
  prepared.type = inferMockupType(
    input.imageUrl,
    input.imagePublicId,
    input.imageAssetToken,
  );
  return prepared;
}

async function deletePreviousMockupAsset(publicId: string): Promise<void> {
  try {
    await deleteCloudinaryAsset(publicId, 'image');
  } catch (error: unknown) {
    console.error('Cloudinary mockup asset cleanup failed', {
      code:
        typeof error === 'object' && error !== null && 'code' in error
          ? error.code
          : 'CLOUDINARY_DELETE_FAILED',
    });
  }
}
