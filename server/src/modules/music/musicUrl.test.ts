import assert from 'node:assert/strict';
import test from 'node:test';
import { HttpError } from '../../common/HttpError';
import { MusicProvider } from './entity/MusicTrack';
import { resolveMusicPlayerUrl } from './musicUrl';

function assertUnsupported(value: string) {
  assert.throws(
    () => resolveMusicPlayerUrl(value),
    (error: unknown) =>
      error instanceof HttpError &&
      error.status === 400 &&
      error.code === 'UNSUPPORTED_MUSIC_URL',
  );
}

test('spotify: enlace limpio', () => {
  const result = resolveMusicPlayerUrl(
    'https://open.spotify.com/track/5TfIL9BMItna4HdDe4b5Br',
  );
  assert.equal(result.provider, MusicProvider.SPOTIFY);
  assert.equal(
    result.embedUrl,
    'https://open.spotify.com/embed/track/5TfIL9BMItna4HdDe4b5Br',
  );
});

test('spotify: acepta el prefijo de idioma y descarta ?si=', () => {
  const result = resolveMusicPlayerUrl(
    'https://open.spotify.com/intl-es/track/5TfIL9BMItna4HdDe4b5Br?si=40801ab9bb3d',
  );
  assert.equal(result.provider, MusicProvider.SPOTIFY);
  assert.equal(
    result.embedUrl,
    'https://open.spotify.com/embed/track/5TfIL9BMItna4HdDe4b5Br',
  );
});

test('spotify: rechaza recursos no permitidos', () => {
  assertUnsupported(
    'https://open.spotify.com/intl-es/artist/5TfIL9BMItna4HdDe4b5Br',
  );
});

test('youtube: enlace watch', () => {
  const result = resolveMusicPlayerUrl(
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  );
  assert.equal(result.provider, MusicProvider.YOUTUBE);
  assert.equal(
    result.embedUrl,
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
  );
});

test('soundcloud: enlace de pista', () => {
  const result = resolveMusicPlayerUrl('https://soundcloud.com/artista/cancion');
  assert.equal(result.provider, MusicProvider.SOUNDCLOUD);
  assert.equal(
    result.embedUrl,
    `https://w.soundcloud.com/player/?url=${encodeURIComponent('https://soundcloud.com/artista/cancion')}`,
  );
});

test('cloudinary: acepta audio subido', () => {
  const url = 'https://res.cloudinary.com/demo/video/upload/v1/coachpnl/music/a.mp3';
  const result = resolveMusicPlayerUrl(url);
  assert.equal(result.provider, MusicProvider.UPLOAD);
  assert.equal(result.embedUrl, url);
});

test('rechaza dominios ajenos, http y basura', () => {
  assertUnsupported('https://example.com/track/5TfIL9BMItna4HdDe4b5Br');
  assertUnsupported('http://open.spotify.com/track/5TfIL9BMItna4HdDe4b5Br');
  assertUnsupported('no es una url');
});