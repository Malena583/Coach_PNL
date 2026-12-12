import argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import { dataSource } from '../dataSource';
import { env } from '../../config/env';
import { UserRole } from '../../common/permissions';
import { User } from '../../modules/auth/entity/User';

async function seedAdmin(): Promise<void> {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    console.error(
      'ADMIN_EMAIL: es obligatoria para el seed\nADMIN_PASSWORD: es obligatoria para el seed',
    );
    process.exitCode = 1;
    return;
  }

  try {
    await dataSource.initialize();
    const repository = dataSource.getRepository(User);
    const email = env.ADMIN_EMAIL.toLowerCase();
    const existingUser = await repository.findOne({ where: { email } });

    if (existingUser) {
      if (existingUser.role !== UserRole.ADMIN) {
        throw new Error('ADMIN_EMAIL ya está asociado a una cuenta CLIENT');
      }

      console.info('El ADMIN ya existe; no se realizaron cambios');
      return;
    }

    await repository.save(
      repository.create({
        id: randomUUID(),
        name: 'Administrador',
        email,
        passwordHash: await argon2.hash(env.ADMIN_PASSWORD),
        role: UserRole.ADMIN,
        isActive: true,
        privacyAcceptedAt: null,
      }),
    );
    console.info('ADMIN creado correctamente');
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

seedAdmin().catch((error: unknown) => {
  console.error(
    'No se pudo completar el seed:',
    error instanceof Error ? error.name : 'UnknownError',
  );
  process.exitCode = 1;
});
