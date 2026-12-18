import { randomUUID } from 'node:crypto';
import { IsNull } from 'typeorm';
import { HttpError } from '../../../common/HttpError';
import { UserRole } from '../../../common/permissions';
import { dataSource } from '../../../database/dataSource';
import { RefreshToken } from '../../auth/entity/RefreshToken';
import { User } from '../../auth/entity/User';
import { UserAudit } from '../entity/UserAudit';
import type { UsersQuery } from '../schema/users.schema';
import { ensureAnotherActiveAdmin } from '../userSafety';

export interface AdminUserDto {
  id: string;
  name: string;
  email: string;
  role: User['role'];
  isActive: boolean;
  createdAt: Date;
}

function toAdminUserDto(user: User): AdminUserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export const usersService = {
  async list(query: UsersQuery): Promise<{
    items: AdminUserDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    const builder = dataSource
      .getRepository(User)
      .createQueryBuilder('user')
      .select([
        'user.id',
        'user.name',
        'user.email',
        'user.role',
        'user.isActive',
        'user.createdAt',
      ]);

    if (query.search) {
      builder.andWhere('(user.name ILIKE :search OR user.email ILIKE :search)', {
        search: `%${query.search}%`,
      });
    }
    if (query.role) {
      builder.andWhere('user.role = :role', { role: query.role });
    }

    const [users, total] = await builder
      .orderBy('user.createdAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return {
      items: users.map(toAdminUserDto),
      total,
      page: query.page,
      limit: query.limit,
    };
  },

  async updateRole(
    actorUserId: string,
    targetUserId: string,
    role: UserRole,
  ): Promise<AdminUserDto> {
    return dataSource.transaction(async (manager) => {
      await manager.query('LOCK TABLE "users" IN SHARE ROW EXCLUSIVE MODE');
      const users = manager.getRepository(User);
      const target = await users.findOne({ where: { id: targetUserId } });
      if (!target) {
        throw new HttpError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
      }
      if (actorUserId === targetUserId) {
        throw new HttpError(403, 'SELF_ROLE_CHANGE_FORBIDDEN', 'No puedes cambiar tu propio rol');
      }
      if (target.role === role) {
        return toAdminUserDto(target);
      }

      if (
        target.role === UserRole.ADMIN &&
        role !== UserRole.ADMIN &&
        target.isActive
      ) {
        ensureAnotherActiveAdmin(
          await users.countBy({ role: UserRole.ADMIN, isActive: true }),
        );
      }

      const previousValue = target.role;
      target.role = role;
      const updated = await users.save(target);
      await manager.getRepository(UserAudit).save({
        id: randomUUID(),
        targetUserId,
        actorUserId,
        action: 'ROLE_CHANGED',
        previousValue,
        newValue: role,
      });
      return toAdminUserDto(updated);
    });
  },

  async updateStatus(
    actorUserId: string,
    targetUserId: string,
    isActive: boolean,
  ): Promise<AdminUserDto> {
    return dataSource.transaction(async (manager) => {
      await manager.query('LOCK TABLE "users" IN SHARE ROW EXCLUSIVE MODE');
      const users = manager.getRepository(User);
      const target = await users.findOne({ where: { id: targetUserId } });
      if (!target) {
        throw new HttpError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
      }
      if (actorUserId === targetUserId && !isActive) {
        throw new HttpError(403, 'SELF_DEACTIVATION_FORBIDDEN', 'No puedes desactivar tu propia cuenta');
      }
      if (target.isActive === isActive) {
        return toAdminUserDto(target);
      }

      if (
        target.role === UserRole.ADMIN &&
        target.isActive &&
        !isActive
      ) {
        ensureAnotherActiveAdmin(
          await users.countBy({ role: UserRole.ADMIN, isActive: true }),
        );
      }

      const previousValue = String(target.isActive);
      target.isActive = isActive;
      const updated = await users.save(target);
      if (!isActive) {
        await manager.getRepository(RefreshToken).update(
          { userId: targetUserId, revokedAt: IsNull() },
          { revokedAt: new Date() },
        );
      }
      await manager.getRepository(UserAudit).save({
        id: randomUUID(),
        targetUserId,
        actorUserId,
        action: 'STATUS_CHANGED',
        previousValue,
        newValue: String(isActive),
      });
      return toAdminUserDto(updated);
    });
  },
};
