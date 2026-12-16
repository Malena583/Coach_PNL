import assert from 'node:assert/strict';
import test from 'node:test';
import { libraryClientSchema } from './librarySchema.js';

const validItem = {
  title: 'Libro de ejemplo',
  type: 'BOOK',
  authors: 'Autora de prueba',
  year: 2020,
  publisher: 'Editorial de prueba',
  edition: '126',
  summary: 'Resumen propio.',
  coverUrl: '',
  coverPublicId: '',
  coverAssetToken: '',
  externalUrl: 'https://books.example.org/record/123',
  rightsStatus: 'UNKNOWN',
  techniqueIds: [],
};

test('library client schema accepts an external HTTPS source domain', async () => {
  const result = await libraryClientSchema.validate(validItem);
  assert.equal(result.externalUrl, validItem.externalUrl);
  assert.equal(result.rightsStatus, 'UNKNOWN');
});

test('library client schema rejects insecure source links and non-Cloudinary covers', async () => {
  for (const unsafeUrl of [
    'http://books.example.org/record/123',
    'javascript:alert(1)',
    'data:image/png;base64,abc',
  ]) {
    await assert.rejects(
      libraryClientSchema.validate({
        ...validItem,
        externalUrl: unsafeUrl,
      }),
    );
    await assert.rejects(
      libraryClientSchema.validate({
        ...validItem,
        coverUrl: unsafeUrl,
        coverPublicId: 'covers/123',
        coverAssetToken: 'signed-upload-token',
      }),
    );
  }
  await assert.rejects(
    libraryClientSchema.validate({
      ...validItem,
      coverUrl: 'https://images.example.org/cover.jpg',
      coverPublicId: 'covers/123',
      coverAssetToken: 'signed-upload-token',
    }),
  );
});

test('library client schema enforces years from 1000 through next year', async () => {
  const nextYear = new Date().getFullYear() + 1;
  assert.equal(
    (await libraryClientSchema.validate({
      ...validItem,
      year: nextYear,
    })).year,
    nextYear,
  );
  for (const year of [999, nextYear + 1, 2020.5]) {
    await assert.rejects(
      libraryClientSchema.validate({ ...validItem, year }),
    );
  }
});
