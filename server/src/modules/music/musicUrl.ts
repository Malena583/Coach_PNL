import { HttpError } from '../../common/HttpError';
import { MusicProvider } from './entity/MusicTrack';

export interface MusicPlayerUrl {
  provider: MusicProvider;
  embedUrl: string;
}

const youtubeIdPattern = /^[A-Za-z0-9_-]{11}$/;
const spotifyIdPattern = /^[A-Za-z0-9]{10,64}$/;
const cloudinaryHost = 'res.cloudinary.com';

export function resolveMusicPlayerUrl(value: string): MusicPlayerUrl {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw unsupportedUrl();
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) {
    throw unsupportedUrl();
  }

  if (url.hostname === 'open.spotify.com') {
    const segments = url.pathname.split('/').filter(Boolean);
    // Spotify agrega /intl-es/, /intl-pt/, etc. al copiar el enlace
    if (segments[0] && /^intl-[a-z]{2}(-[a-z0-9]+)?$/i.test(segments[0])) {
      segments.shift();
    }
    const resourceIndex = segments[0] === 'embed' ? 1 : 0;
    const resource = segments[resourceIndex];
    const id = segments[resourceIndex + 1];
    if (
      !['track', 'album', 'playlist', 'episode', 'show'].includes(resource ?? '') ||
      !id ||
      !spotifyIdPattern.test(id)
    ) {
      throw unsupportedUrl();
    }
    return {
      provider: MusicProvider.SPOTIFY,
      embedUrl: `https://open.spotify.com/embed/${resource}/${id}`,
    };
  }

  if (
    url.hostname === 'youtube.com' ||
    url.hostname === 'www.youtube.com' ||
    url.hostname === 'm.youtube.com' ||
    url.hostname === 'youtu.be' ||
    url.hostname === 'www.youtube-nocookie.com'
  ) {
    const segments = url.pathname.split('/').filter(Boolean);
    const videoId =
      url.hostname === 'youtu.be'
        ? segments[0]
        : url.pathname === '/watch'
          ? url.searchParams.get('v')
          : segments[0] === 'embed' || segments[0] === 'shorts'
            ? segments[1]
            : undefined;
    if (!videoId || !youtubeIdPattern.test(videoId)) throw unsupportedUrl();
    return {
      provider: MusicProvider.YOUTUBE,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
    };
  }

  if (
    url.hostname === 'soundcloud.com' ||
    url.hostname === 'www.soundcloud.com'
  ) {
    const segments = url.pathname.split('/').filter(Boolean);
    const isTrack = segments.length === 2;
    const isSet = segments.length === 3 && segments[1] === 'sets';
    if (!isTrack && !isSet) {
      throw unsupportedUrl();
    }
    const trackUrl = `https://soundcloud.com${url.pathname}`;
    return {
      provider: MusicProvider.SOUNDCLOUD,
      embedUrl: `https://w.soundcloud.com/player/?url=${encodeURIComponent(trackUrl)}`,
    };
  }

  if (url.hostname === cloudinaryHost && /\/video\/upload\//.test(url.pathname)) {
    return { provider: MusicProvider.UPLOAD, embedUrl: url.toString() };
  }

  throw unsupportedUrl();
}

function unsupportedUrl(): HttpError {
  return new HttpError(
    400,
    'UNSUPPORTED_MUSIC_URL',
    'El enlace debe pertenecer a Spotify, YouTube, SoundCloud o Cloudinary',
  );
}
