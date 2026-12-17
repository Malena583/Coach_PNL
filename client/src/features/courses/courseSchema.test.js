import assert from 'node:assert/strict';
import test from 'node:test';
import { courseClientSchema } from './courseSchema.js';

test('course form requires bounded plain-text content', async () => {
  const course = {
    title: 'Curso de prueba',
    summary: 'Un resumen breve.',
    description: 'Descripción completa.',
    schedule: 'Sábados 10:00 hs',
  };
  assert.equal((await courseClientSchema.validate(course)).title, course.title);
  await assert.rejects(
    courseClientSchema.validate({ ...course, description: '<script>no</script>' }),
  );
  await assert.rejects(
    courseClientSchema.validate({ ...course, schedule: 'x'.repeat(501) }),
  );
});
