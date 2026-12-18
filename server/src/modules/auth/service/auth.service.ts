import argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import { IsNull } from 'typeorm';
import jwt from 'jsonwebtoken';
import { dataSource } from '../../../database/dataSource';
import { HttpError } from '../../../common/HttpError';
import { UserRole } from '../../../common/permissions';
import { env } from '../../../config/env';
import { RefreshToken } from '../entity/RefreshToken';
import { User } from '../entity/User';
import {
  createRefreshTokenPair,
  hashRefreshToken,
  rotateRefreshToken,
} from './refreshToken';

const ACCESS_TOKEN_TTL = '15m';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: User['role'];
  isActive: boolean;
  privacyAcceptedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  user: PublicUser;
}

export interface ProfileDto {
  id: string;
  name: string;
  email: string;
  role: User['role'];
  updatedAt: Date;
}

interface LoginInput {
  email: string;
  password: string;
}

interface RegisterInput extends LoginInput {
  name: string;
  privacyAccepted: true;
}

interface UpdateProfileInput {
  name: string;
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
}

function publicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    privacyAcceptedAt: user.privacyAcceptedAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function createAccessToken(user: Pick<User, 'id' | 'role'>): string {
  return jwt.sign({ role: user.role }, env.ACCESS_TOKEN_SECRET, {
    subject: user.id,
    expiresIn: ACCESS_TOKEN_TTL,
  });
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === '23505'
  );
}

export class AuthService {
  async register(input: RegisterInput): Promise<PublicUser> {
    if (input.privacyAccepted !== true) {
      throw new HttpError(
        400,
        'PRIVACY_CONSENT_REQUIRED',
        'Debes aceptar la política de privacidad',
      );
    }

    const repository = dataSource.getRepository(User);
    const email = input.email.toLowerCase();
    const exists = await repository.exist({ where: { email } });

    if (exists) {
      throw new HttpError(409, 'EMAIL_IN_USE', 'El correo ya está registrado');
    }

    const user = repository.create({
      id: randomUUID(),
      name: input.name,
      email,
      passwordHash: await argon2.hash(input.password),
      role: UserRole.CLIENT,
      isActive: true,
      privacyAcceptedAt: new Date(),
    });

    try {
      await repository.save(user);
    } catch (error: unknown) {
      if (isUniqueViolation(error)) {
        throw new HttpError(409, 'EMAIL_IN_USE', 'El correo ya está registrado');
      }

      throw error;
    }

    return publicUser(user);
  }

  async login(input: LoginInput): Promise<Session> {
    const repository = dataSource.getRepository(User);
    const user = await repository.findOne({
      where: { email: input.email.toLowerCase() },
      select: [
        'id',
        'name',
        'email',
        'passwordHash',
        'role',
        'isActive',
        'privacyAcceptedAt',
        'createdAt',
        'updatedAt',
      ],
    });

    if (
      !user ||
      !user.isActive ||
      !(await argon2.verify(user.passwordHash, input.password))
    ) {
      throw new HttpError(401, 'INVALID_CREDENTIALS', 'Correo o contraseña incorrectos');
    }

    const refreshPair = createRefreshTokenPair(user.id);
    await dataSource.getRepository(RefreshToken).save(refreshPair.record);

    return {
      accessToken: createAccessToken(user),
      refreshToken: refreshPair.token,
      user: publicUser(user),
    };
  }

    async refresh(rawToken: string): Promise<Session> {
    return dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(RefreshToken);
      const current = await repository.findOne({
        where: { tokenHash: hashRefreshToken(rawToken) },
        lock: { mode: 'pessimistic_write' },
      });

      const user = current
        ? await manager.getRepository(User).findOne({
            where: { id: current.userId, isActive: true },
          })
        : null;

      if (!current || !user) {
        throw new HttpError(401, 'INVALID_REFRESH_TOKEN', 'La sesión expiró');
      }

      const refreshPair = rotateRefreshToken(current, new Date());
      await repository.save(current);
      await repository.save(repository.create(refreshPair.record));

      return {
        accessToken: createAccessToken(user),
        refreshToken: refreshPair.token,
        user: publicUser(user),
      };
    });
  }

  async logout(rawToken?: string): Promise<void> {
    if (!rawToken) {
      return;
    }

    await dataSource.getRepository(RefreshToken).update(
      { tokenHash: hashRefreshToken(rawToken), revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  async me(userId: string): Promise<PublicUser> {
    const user = await dataSource.getRepository(User).findOne({
      where: { id: userId, isActive: true },
    });

    if (!user) {
      throw new HttpError(401, 'UNAUTHENTICATED', 'Inicia sesión para continuar');
    }

    return publicUser(user);
  }

  async updateProfile(
    userId: string,
    input: UpdateProfileInput,
  ): Promise<ProfileDto> {
    const { currentPassword, newPassword, confirmPassword } = input;
    const changePassword = Boolean(currentPassword || newPassword || confirmPassword);
    if (
      changePassword &&
      (!currentPassword || !newPassword || !confirmPassword)
    ) {
      throw new HttpError(
        400,
        'INVALID_PROFILE_UPDATE',
        'Completa los tres campos para cambiar la contraseña',
      );
    }

    return dataSource.transaction(async (manager) => {
      const users = manager.getRepository(User);
      const user = await users.findOne({
        where: { id: userId, isActive: true },
        select: ['id', 'name', 'email', 'passwordHash', 'role', 'updatedAt'],
        lock: { mode: 'pessimistic_write' },
      });

      if (!user) {
        throw new HttpError(401, 'UNAUTHENTICATED', 'Inicia sesión para continuar');
      }

      if (changePassword && currentPassword && newPassword && confirmPassword &&
        !(await argon2.verify(user.passwordHash, currentPassword))) {
        throw new HttpError(
          400,
          'CURRENT_PASSWORD_INVALID',
          'La contraseña actual es incorrecta',
        );
      }

      user.name = input.name;
      if (changePassword && newPassword) {
        user.passwordHash = await argon2.hash(newPassword);
      }
      const updatedUser = await users.save(user);

      if (changePassword) {
        await manager.getRepository(RefreshToken).update(
          { userId, revokedAt: IsNull() },
          { revokedAt: new Date() },
        );
      }

      return {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        updatedAt: updatedUser.updatedAt,
      };
    });
  }
}

export const authService = new AuthService();
