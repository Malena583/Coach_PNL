import assert from 'node:assert/strict';
import test from 'node:test';
import { getMockupImageUrl } from './mockupImageUrl.js';

test('raster mockups use optimized Cloudinary delivery transformations', () => {
  assert.equal(
    getMockupImageUrl(
      'https://res.cloudinary.com/demo/image/upload/v1/mockups/diagram.png',
      'IMAGE',
      900,
    ),
    'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_900,c_limit/v1/mockups/diagram.png',
  );
});

test('SVG mockups are never transformed', () => {
  const svgUrl =
    'https://res.cloudinary.com/demo/image/upload/v1/mockups/diagram.svg';
  assert.equal(getMockupImageUrl(svgUrl, 'SVG'), svgUrl);
});
