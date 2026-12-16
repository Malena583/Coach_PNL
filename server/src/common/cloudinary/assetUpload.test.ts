import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HttpError } from '../HttpError';
import {
  cloudinaryUploadProfiles,
  prepareCloudinaryUpload,
  uploadCloudinaryAsset,
  deleteCloudinaryAsset,
} from './assetUpload';
import { env } from '../../config/env';

test('SVG upload sanitation removes scripts, event handlers and external references', () => {
  const maliciousSvg = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)">' +
      '<script>alert(1)</script><foreignObject><p>unsafe</p></foreignObject>' +
      '<rect width="100" height="100" fill="red" ' +
      'onclick="alert(2)" />' +
      '<a href="javascript:alert(3)">link</a></svg>',
  );
  const prepared = prepareCloudinaryUpload(maliciousSvg, 'image');
  const sanitized = prepared.file.toString('utf8');

  assert.equal(prepared.mediaType, 'SVG');
  assert.match(sanitized, /<rect/);
  assert.doesNotMatch(sanitized, /<script|foreignObject|onload|onclick|javascript:/i);
  assert.doesNotMatch(sanitized, /href=/i);
});

test('sanitized SVG keeps a Cloudinary-recognizable SVG document prefix and attributes', () => {
  const svg = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 20" ' +
      'preserveAspectRatio="xMidYMid meet"><title>Probe</title>' +
      '<rect width="40" height="20"/></svg>',
  );
  const sanitized = prepareCloudinaryUpload(svg, 'image').file.toString('utf8');

  assert.ok(sanitized.startsWith('<svg'));
  assert.ok(sanitized.includes('xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(sanitized.includes('viewBox="0 0 40 20"'));
  assert.ok(sanitized.includes('preserveAspectRatio="xMidYMid meet"'));
  assert.equal(sanitized.charCodeAt(0), '<'.charCodeAt(0));
  assert.doesNotMatch(sanitized, /^<\?xml|^\uFEFF|^\s+<svg/i);
});

test(
  'Cloudinary accepts a sanitized SVG upload',
  {
    skip: !(
      env.CLOUDINARY_CLOUD_NAME &&
      env.CLOUDINARY_API_KEY &&
      env.CLOUDINARY_API_SECRET
    ),
  },
  async () => {
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 20">' +
        '<title>Upload regression</title><rect width="40" height="20"/></svg>',
    );
    const uploaded = await uploadCloudinaryAsset(svg, 'image');
    try {
      assert.equal(uploaded.mediaType, 'SVG');
      assert.equal(uploaded.resourceType, 'image');
      assert.match(uploaded.url, /^https:\/\/res\.cloudinary\.com\//);
    } finally {
      await deleteCloudinaryAsset(uploaded.publicId, uploaded.resourceType);
    }
  },
);

test('upload preparation rejects unsupported file signatures', () => {
  assert.throws(
    () => prepareCloudinaryUpload(Buffer.from('not an image'), 'image'),
    (error: unknown) =>
      error instanceof HttpError &&
      error.status === 415 &&
      error.code === 'UNSUPPORTED_IMAGE_TYPE',
  );
});

test('upload size limits are checked before parsing SVG content', () => {
  const oversized = Buffer.alloc(
    cloudinaryUploadProfiles.svg.maxFileSizeBytes + 1,
    0x3c,
  );
  assert.throws(
    () => prepareCloudinaryUpload(oversized, 'svg'),
    (error: unknown) =>
      error instanceof HttpError &&
      error.status === 413 &&
      error.code === 'FILE_TOO_LARGE',
  );
  const oversizedImageProfileSvg = Buffer.alloc(
    cloudinaryUploadProfiles.svg.maxFileSizeBytes + 1,
    0x20,
  );
  oversizedImageProfileSvg.write('<svg', 0);
  assert.throws(
    () => prepareCloudinaryUpload(oversizedImageProfileSvg, 'image'),
    (error: unknown) =>
      error instanceof HttpError &&
      error.status === 413 &&
      error.code === 'FILE_TOO_LARGE',
  );
});

test('SVG sanitation rejects external URL references', () => {
  const svg = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg"><rect width="1" height="1" ' +
      'fill="url(https://example.invalid/paint.svg#gradient)" /></svg>',
  );
  assert.throws(
    () => prepareCloudinaryUpload(svg, 'image'),
    (error: unknown) =>
      error instanceof HttpError &&
      error.status === 400 &&
      error.code === 'INVALID_SVG',
  );
});

test('raster file type comes from its signature and audio keeps its video profile', () => {
  const pngSignature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  const png = prepareCloudinaryUpload(pngSignature, 'image', 'image/svg+xml');
  assert.equal(png.mimeType, 'image/png');
  assert.equal(png.mediaType, 'IMAGE');

  const audio = prepareCloudinaryUpload(
    Buffer.from('audio payload'),
    'audio',
    'audio/mpeg',
  );
  assert.equal(audio.config.resourceType, 'video');
  assert.equal(audio.mediaType, 'AUDIO');
});

test('cover profile rejects disguised executables and oversized uploads', () => {
  const executable = Buffer.from('MZ this is not an image');
  assert.throws(
    () => prepareCloudinaryUpload(executable, 'cover', 'image/png'),
    (error: unknown) =>
      error instanceof HttpError &&
      error.status === 415 &&
      error.code === 'UNSUPPORTED_IMAGE_TYPE',
  );

  const oversized = Buffer.alloc(
    cloudinaryUploadProfiles.cover.maxFileSizeBytes + 1,
  );
  assert.throws(
    () => prepareCloudinaryUpload(oversized, 'cover', 'image/png'),
    (error: unknown) =>
      error instanceof HttpError &&
      error.status === 413 &&
      error.code === 'FILE_TOO_LARGE',
  );
});
