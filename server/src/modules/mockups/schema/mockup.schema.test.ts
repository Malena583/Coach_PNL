import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createMockupSchema,
  updateMockupSchema,
} from './mockup.schema';

const validMockup = {
  title: 'Patrón de anclaje',
  description: 'Una ilustración para la práctica.',
  imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/mockups/anchor.svg',
  imagePublicId: 'mockups/anchor',
  imageAssetToken: 'signed-upload-token',
  techniqueIds: [],
};

test('mockup schemas accept text, Cloudinary asset metadata and technique links', async () => {
  assert.deepEqual(await createMockupSchema.validate(validMockup), validMockup);
  assert.deepEqual(
    await updateMockupSchema.validate({
      imageUrl: validMockup.imageUrl,
      imagePublicId: validMockup.imagePublicId,
    }),
    {
      imageUrl: validMockup.imageUrl,
      imagePublicId: validMockup.imagePublicId,
    },
  );
});

test('mockup schemas reject client-controlled type and HTML content', async () => {
  const typeIgnored = await createMockupSchema.validate({
    ...validMockup,
    type: 'IMAGE',
  });
  assert.equal('type' in typeIgnored, false);
  await assert.rejects(
    createMockupSchema.validate({
      ...validMockup,
      description: '<script>alert(1)</script>',
    }),
  );
  await assert.rejects(
    updateMockupSchema.validate({ imageUrl: validMockup.imageUrl }),
  );
});
