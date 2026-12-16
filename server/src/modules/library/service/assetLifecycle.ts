import { deleteCloudinaryAsset } from '../../../common/cloudinary/assetUpload';
import type { LibraryItem } from '../entity/LibraryItem';

type DeleteAsset = (publicId: string, resourceType: 'image') => Promise<void>;

export function createLibraryAssetLifecycleHooks(
  deleteAsset: DeleteAsset = deleteCloudinaryAsset,
) {
  return {
    afterUpdate: async (
      previous: LibraryItem,
      updated: LibraryItem,
    ): Promise<void> => {
      if (
        previous.coverPublicId &&
        previous.coverPublicId !== updated.coverPublicId
      ) {
        await deletePreviousCover(previous.coverPublicId, deleteAsset);
      }
    },
    afterDelete: async (deleted: LibraryItem): Promise<void> => {
      if (deleted.coverPublicId) {
        await deletePreviousCover(deleted.coverPublicId, deleteAsset);
      }
    },
  };
}

async function deletePreviousCover(
  publicId: string,
  deleteAsset: DeleteAsset,
): Promise<void> {
  try {
    await deleteAsset(publicId, 'image');
  } catch (error: unknown) {
    console.error('Cloudinary library cover cleanup failed', {
      code:
        typeof error === 'object' && error !== null && 'code' in error
          ? error.code
          : 'CLOUDINARY_DELETE_FAILED',
    });
  }
}
