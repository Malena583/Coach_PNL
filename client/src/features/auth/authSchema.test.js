import assert from 'node:assert/strict';
import test from 'node:test';
import { profileSchema } from './authSchema.js';

test('profile validation requires a plain-text name and the registration password policy', async () => {
  await assert.rejects(
    profileSchema.validate({
      name: '<strong>Nombre</strong>',
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    }),
  );
  await assert.rejects(
    profileSchema.validate({
      name: 'Nombre válido',
      currentPassword: 'actual',
      newPassword: '12345678901',
      confirmPassword: '12345678901',
    }),
  );
  await assert.doesNotReject(
    profileSchema.validate({
      name: 'Nombre válido',
      currentPassword: 'actual',
      newPassword: '123456789012',
      confirmPassword: '123456789012',
    }),
  );
});
