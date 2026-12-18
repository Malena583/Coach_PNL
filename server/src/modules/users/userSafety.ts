import { HttpError } from '../../common/HttpError';

export function ensureAnotherActiveAdmin(activeAdminCount: number): void {
  if (activeAdminCount <= 1) {
    throw new HttpError(
      409,
      'LAST_ACTIVE_ADMIN',
      'No se puede dejar el sistema sin un administrador activo',
    );
  }
}
