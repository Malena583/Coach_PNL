import assert from 'node:assert/strict';
import test from 'node:test';
import { techniqueBlocksSchema } from './technique.schema';

test('technique blocks accepts each supported block shape', async () => {
  const blocks = [
    { type: 'TEXT', title: 'Marco', body: 'Contenido plano', source: '' },
    { type: 'STEPS', title: 'Práctica', items: ['Primero', 'Después'] },
    {
      type: 'COMPARISON',
      title: 'Perfiles',
      poles: [
        { name: 'A', description: 'Perfil A', keywords: ['Uno'] },
        { name: 'B', description: 'Perfil B', keywords: [] },
      ],
    },
    { type: 'QUESTIONS', title: 'Reflexión', items: ['¿Qué observas?'] },
  ];

  assert.deepEqual(await techniqueBlocksSchema.validate(blocks), [
    { type: 'TEXT', title: 'Marco', body: 'Contenido plano' },
    { type: 'STEPS', title: 'Práctica', items: ['Primero', 'Después'] },
    {
      type: 'COMPARISON',
      title: 'Perfiles',
      poles: [
        { name: 'A', description: 'Perfil A', keywords: ['Uno'] },
        { name: 'B', description: 'Perfil B', keywords: [] },
      ],
    },
    { type: 'QUESTIONS', title: 'Reflexión', items: ['¿Qué observas?'] },
  ]);
});

test('technique blocks reject HTML and comparisons with fewer than two poles', async () => {
  await assert.rejects(
    techniqueBlocksSchema.validate([
      { type: 'TEXT', title: 'Marco', body: '<script>alert(1)</script>' },
    ]),
  );
  await assert.rejects(
    techniqueBlocksSchema.validate([
      {
        type: 'COMPARISON',
        title: 'Perfiles',
        poles: [{ name: 'A', description: 'Perfil A', keywords: [] }],
      },
    ]),
  );
});
