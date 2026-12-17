import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createCourseSchema,
  updateCourseSchema,
} from './course.schema';

test('course schemas require plain text fields and permit partial updates', async () => {
  const validCourse = {
    title: 'Curso de prueba',
    summary: 'Resumen propio.',
    description: 'Descripción del curso.',
    schedule: 'Sábados 10:00 hs',
    techniqueIds: [],
  };
  assert.deepEqual(await createCourseSchema.validate(validCourse), validCourse);
  assert.deepEqual(
    await updateCourseSchema.validate({ schedule: 'Martes 18:00 hs' }),
    { schedule: 'Martes 18:00 hs' },
  );
  await assert.rejects(
    createCourseSchema.validate({ ...validCourse, description: '<b>HTML</b>' }),
  );
  await assert.rejects(
    createCourseSchema.validate({ ...validCourse, schedule: 'x'.repeat(501) }),
  );
});
