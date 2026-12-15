import assert from 'node:assert/strict';
import test from 'node:test';
import { createMusicTrackSchema } from './music.schema';
import { resolveMusicPlayerUrl } from '../musicUrl';

test('music links are embedded only for supported provider domains', () => {
  assert.deepEqual(
    resolveMusicPlayerUrl('https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC'),
    {
      provider: 'SPOTIFY',
      embedUrl: 'https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC',
    },
  );
  assert.deepEqual(
    resolveMusicPlayerUrl('https://youtu.be/dQw4w9WgXcQ'),
    {
      provider: 'YOUTUBE',
      embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    },
  );
});

test('music track validation rejects lookalike or unapproved domains', async () => {
  await assert.rejects(
    createMusicTrackSchema.validate({
      title: 'Pista',
      author: 'Autor',
      categoryId: '4a4b9b2f-ef18-4c12-8f00-bc3a95ac2231',
      url: 'https://open.spotify.com.attacker.invalid/track/4uLU6hMCjMI75M1A2tKUQC',
    }),
    /Dominio de música no permitido/,
  );
  assert.throws(
    () => resolveMusicPlayerUrl('http://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC'),
    { code: 'UNSUPPORTED_MUSIC_URL' },
  );
});
