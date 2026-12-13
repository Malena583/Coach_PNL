import { HttpError } from '../HttpError';
import { ContentStatus } from './ContentStatus';

export interface PublicContentRecord {
  status: ContentStatus;
  deletedAt: Date | null;
}

export function assertPublicContent<T extends PublicContentRecord>(content: T): T {
  if (content.status !== ContentStatus.PUBLISHED || content.deletedAt) {
    throw new HttpError(404, 'CONTENT_NOT_FOUND', 'Contenido no encontrado');
  }

  return content;
}
