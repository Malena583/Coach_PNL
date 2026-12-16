import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createLibraryItemSchema,
  libraryItemQuerySchema,
  updateLibraryItemSchema,
} from './library.schema';

const validItem = {
  title: 'Libro de ejemplo',
  type: 'BOOK',
  authors: 'Autora de prueba',
  year: 2020,
  publisher: 'Editorial de prueba',
  edition: '2.ª edición',
  summary: 'Resumen propio en texto plano.',
  coverUrl: null,
  coverPublicId: null,
  externalUrl: 'https://books.example.org/record/123',
  rightsStatus: 'UNKNOWN',
  techniqueIds: [],
};

test('library schema accepts HTTPS source links and optional metadata', async () => {
  const result = await createLibraryItemSchema.validate(validItem);
  assert.equal(result.externalUrl, validItem.externalUrl);
  assert.equal(result.rightsStatus, 'UNKNOWN');
  assert.equal(await libraryItemQuerySchema.validate('ARTICLE'), 'ARTICLE');
  assert.equal(await libraryItemQuerySchema.validate(''), undefined);
});

test('library schema rejects non-HTTPS source links and non-Cloudinary covers', async () => {
  for (const unsafeUrl of [
    'http://books.example.org/record/123',
    'javascript:alert(1)',
    'data:image/png;base64,abc',
  ]) {
    await assert.rejects(
      createLibraryItemSchema.validate({
        ...validItem,
        externalUrl: unsafeUrl,
      }),
    );
    await assert.rejects(
      createLibraryItemSchema.validate({
        ...validItem,
        coverUrl: unsafeUrl,
        coverPublicId: 'covers/123',
        coverAssetToken: 'signed-token',
      }),
    );
  }
});

test('library schema requires the cover upload metadata as a complete set', async () => {
  const completeCover = await createLibraryItemSchema.validate({
    ...validItem,
    coverUrl: 'https://res.cloudinary.com/demo/image/upload/v1/covers/a.jpg',
    coverPublicId: 'covers/a',
    coverAssetToken: 'signed-token',
  });
  assert.equal(completeCover.coverPublicId, 'covers/a');
  await assert.rejects(
    createLibraryItemSchema.validate({
      ...validItem,
      coverUrl: 'https://res.cloudinary.com/demo/image/upload/v1/covers/a.jpg',
      coverPublicId: 'covers/a',
    }),
  );
  await assert.rejects(
    createLibraryItemSchema.validate({
      ...validItem,
      coverPublicId: 'covers/a',
    }),
  );
  const update = await updateLibraryItemSchema.validate({
    title: 'Nuevo título',
    coverUrl: '',
    coverPublicId: '',
  });
  assert.equal(update.coverUrl, null);
  assert.equal(update.coverPublicId, null);
});

test('library year must be from 1000 through next calendar year', async () => {
  const nextYear = new Date().getFullYear() + 1;
  for (const invalidYear of [999, nextYear + 1, 2020.5]) {
    await assert.rejects(
      createLibraryItemSchema.validate({ ...validItem, year: invalidYear }),
    );
  }
  assert.equal(
    (await createLibraryItemSchema.validate({ ...validItem, year: nextYear }))
      .year,
    nextYear,
  );
});
