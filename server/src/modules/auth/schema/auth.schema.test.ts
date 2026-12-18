import assert from 'node:assert/strict';
import test from 'node:test';
import { registerSchema, updateProfileSchema } from './auth.schema';

test('profile password changes use the registration minimum length', async () => {
  const common = {
    name: 'Nombre válido',
    currentPassword: 'contraseña actual',
    confirmPassword: '12345678901',
  };
  await assert.rejects(
    registerSchema.validate({
      name: 'Nombre válido',
      email: 'cliente@example.invalid',
      password: '12345678901',
      privacyAccepted: true,
    }),
  );
  await assert.rejects(
    updateProfileSchema.validate({ ...common, newPassword: '12345678901' }),
  );
  await assert.doesNotReject(
    updateProfileSchema.validate({
      ...common,
      newPassword: '123456789012',
      confirmPassword: '123456789012',
    }),
  );
});

test('profile rejects HTML and incomplete or mismatched password changes', async () => {
  await assert.rejects(
    updateProfileSchema.validate({ name: '<b>Nombre</b>' }),
  );
  await assert.rejects(
    updateProfileSchema.validate({ name: 'Nombre', newPassword: '123456789012' }),
  );
  await assert.rejects(
    updateProfileSchema.validate({
      name: 'Nombre',
      currentPassword: 'actual',
      newPassword: '123456789012',
      confirmPassword: 'different',
    }),
  );
});
