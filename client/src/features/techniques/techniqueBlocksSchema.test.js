import assert from 'node:assert/strict';
import test from 'node:test';
import { techniqueBlocksSchema } from './techniqueBlocksSchema.js';

test('client technique schema accepts all block types and omits blank source', async () => {
  const validated = await techniqueBlocksSchema.validate([
    { type: 'TEXT', title: 'Marco', body: 'Contenido plano', source: '' },
    { type: 'STEPS', title: 'Práctica', items: ['Primero'] },
    {
      type: 'COMPARISON',
      title: 'Perfiles',
      poles: [
        { name: 'A', description: 'Perfil A', keywords: [] },
        { name: 'B', description: 'Perfil B', keywords: ['Dos'] },
      ],
    },
    { type: 'QUESTIONS', title: 'Reflexión', items: ['¿Qué observas?'] },
  ]);

  assert.equal('source' in validated[0], false);
  assert.equal(validated.length, 4);
});

test('client technique schema rejects HTML and one-pole comparisons', async () => {
  await assert.rejects(
    techniqueBlocksSchema.validate([
      { type: 'TEXT', title: 'Marco', body: '<b>HTML</b>' },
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
