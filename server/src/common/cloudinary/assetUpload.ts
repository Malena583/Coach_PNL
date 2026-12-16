import {
  createHash,
  createHmac,
  randomUUID,
  timingSafeEqual,
} from 'node:crypto';
import createDOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';
import { HttpError } from '../HttpError';
import { env } from '../../config/env';

export type UploadProfile = 'audio' | 'image' | 'svg' | 'cover';
export type CloudinaryResourceType = 'image' | 'video';
export type UploadedMediaType = 'SVG' | 'IMAGE' | 'AUDIO';

interface UploadProfileConfig {
  mimeTypes: string[];
  maxFileSizeBytes: number;
  folder: string;
  resourceType: CloudinaryResourceType;
}

interface PreparedCloudinaryUpload {
  file: Buffer;
  config: UploadProfileConfig;
  mimeType: string;
  mediaType: UploadedMediaType;
  format: string;
}

const mimeFormats: Record<string, string> = {
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/aac': 'aac',
  'audio/flac': 'flac',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
};

const profileConfigs: Record<UploadProfile, UploadProfileConfig> = {
  audio: {
    mimeTypes: env.CLOUDINARY_AUDIO_MIME_TYPES.split(',').map((type) =>
      type.trim(),
    ),
    maxFileSizeBytes: env.CLOUDINARY_MAX_UPLOAD_SIZE_BYTES,
    folder: env.CLOUDINARY_AUDIO_FOLDER,
    resourceType: 'video',
  },
  image: {
    mimeTypes: env.CLOUDINARY_IMAGE_MIME_TYPES.split(',').map((type) =>
      type.trim(),
    ),
    maxFileSizeBytes: env.CLOUDINARY_IMAGE_MAX_UPLOAD_SIZE_BYTES,
    folder: env.CLOUDINARY_IMAGE_FOLDER,
    resourceType: 'image',
  },
  svg: {
    mimeTypes: env.CLOUDINARY_SVG_MIME_TYPES.split(',').map((type) =>
      type.trim(),
    ),
    maxFileSizeBytes: env.CLOUDINARY_SVG_MAX_UPLOAD_SIZE_BYTES,
    folder: env.CLOUDINARY_SVG_FOLDER,
    resourceType: 'image',
  },
  cover: {
    mimeTypes: env.CLOUDINARY_COVER_MIME_TYPES.split(',').map((type) =>
      type.trim(),
    ),
    maxFileSizeBytes: env.CLOUDINARY_COVER_MAX_UPLOAD_SIZE_BYTES,
    folder: env.CLOUDINARY_COVER_FOLDER,
    resourceType: 'image',
  },
};

const maxImageRequestSizeBytes = Math.max(
  profileConfigs.image.maxFileSizeBytes,
  profileConfigs.svg.maxFileSizeBytes,
);

const svgWindow = new JSDOM('').window;
const domPurify = createDOMPurify(svgWindow);
const allowedSvgTags = [
  'svg',
  'g',
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'defs',
  'linearGradient',
  'radialGradient',
  'stop',
  'clipPath',
  'mask',
  'title',
  'desc',
  'text',
  'tspan',
];
const allowedSvgAttributes = [
  'xmlns',
  'width',
  'height',
  'viewBox',
  'preserveAspectRatio',
  'id',
  'x',
  'y',
  'x1',
  'x2',
  'y1',
  'y2',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'd',
  'points',
  'transform',
  'fill',
  'fill-rule',
  'fill-opacity',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-opacity',
  'opacity',
  'offset',
  'stop-color',
  'stop-opacity',
  'gradientUnits',
  'gradientTransform',
  'spreadMethod',
  'clip-path',
  'mask',
  'font-size',
  'font-family',
  'font-weight',
  'text-anchor',
  'dominant-baseline',
  'dx',
  'dy',
  'rotate',
  'textLength',
  'lengthAdjust',
];

export const cloudinaryUploadProfiles = {
  audio: {
    mimeTypes: profileConfigs.audio.mimeTypes,
    maxFileSizeBytes: profileConfigs.audio.maxFileSizeBytes,
  },
  image: {
    mimeTypes: profileConfigs.image.mimeTypes,
    maxFileSizeBytes: profileConfigs.image.maxFileSizeBytes,
  },
  svg: {
    mimeTypes: profileConfigs.svg.mimeTypes,
    maxFileSizeBytes: profileConfigs.svg.maxFileSizeBytes,
  },
  cover: {
    mimeTypes: profileConfigs.cover.mimeTypes,
    maxFileSizeBytes: profileConfigs.cover.maxFileSizeBytes,
  },
} as const;

export { maxImageRequestSizeBytes };

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  resourceType: CloudinaryResourceType;
  mediaType: UploadedMediaType;
  assetToken: string;
}

function isPng(file: Buffer): boolean {
  return (
    file.length >= 8 &&
    file.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    )
  );
}

function isJpeg(file: Buffer): boolean {
  return file.length >= 3 && file[0] === 0xff && file[1] === 0xd8 && file[2] === 0xff;
}

function isWebp(file: Buffer): boolean {
  return (
    file.length >= 12 &&
    file.toString('ascii', 0, 4) === 'RIFF' &&
    file.toString('ascii', 8, 12) === 'WEBP'
  );
}

function parseSvg(source: string): JSDOM {
  try {
    return new JSDOM(source, { contentType: 'image/svg+xml' });
  } catch {
    throw new HttpError(
      400,
      'INVALID_SVG',
      'El archivo SVG está vacío o no es válido',
    );
  }
}

function sanitizeSvg(file: Buffer): Buffer {
  const source = file.toString('utf8');
  if (source.includes('\u0000')) {
    throw new HttpError(400, 'INVALID_SVG', 'El archivo SVG no es válido');
  }

  const inputDocument = parseSvg(source);
  const inputRoot = inputDocument.window.document.documentElement;
  const hasDoctype = Boolean(inputDocument.window.document.doctype);
  inputDocument.window.close();
  if (
    hasDoctype ||
    inputRoot.localName.toLowerCase() !== 'svg' ||
    inputRoot.namespaceURI !== 'http://www.w3.org/2000/svg'
  ) {
    throw new HttpError(400, 'INVALID_SVG', 'El archivo SVG no es válido');
  }

  const sanitized = domPurify.sanitize(source, {
    ALLOWED_TAGS: allowedSvgTags,
    ALLOWED_ATTR: allowedSvgAttributes,
    FORBID_TAGS: ['script', 'foreignObject', 'iframe', 'object', 'embed'],
    FORBID_ATTR: ['style', 'href', 'xlink:href'],
  });
  const outputDocument = parseSvg(sanitized);
  const root = outputDocument.window.document.documentElement;
  const invalidElements = Array.from(
    outputDocument.window.document.querySelectorAll('*'),
  ).some((element) => {
    const tagName = element.localName.toLowerCase();
    if (tagName === 'script' || tagName === 'foreignobject') return true;
    return Array.from(element.attributes).some((attribute) => {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim();
      return (
        name.startsWith('on') ||
        name === 'href' ||
        name === 'xlink:href' ||
        /javascript\s*:/i.test(value) ||
        /url\s*\(\s*(?!['"]?#)/i.test(value)
      );
    });
  });
  const isEmpty =
    root.localName.toLowerCase() !== 'svg' ||
    root.namespaceURI !== 'http://www.w3.org/2000/svg' ||
    root.children.length === 0;
  const output = outputDocument.serialize();
  outputDocument.window.close();
  if (isEmpty || invalidElements || !output.trim()) {
    throw new HttpError(
      400,
      'INVALID_SVG',
      'El SVG no contiene una imagen segura válida',
    );
  }
  return Buffer.from(output);
}

function detectImageType(file: Buffer): {
  mimeType: string;
  profile: 'image' | 'svg';
  mediaType: 'IMAGE' | 'SVG';
  format: string;
} {
  if (isPng(file)) {
    return { mimeType: 'image/png', profile: 'image', mediaType: 'IMAGE', format: 'png' };
  }
  if (isJpeg(file)) {
    return { mimeType: 'image/jpeg', profile: 'image', mediaType: 'IMAGE', format: 'jpg' };
  }
  if (isWebp(file)) {
    return { mimeType: 'image/webp', profile: 'image', mediaType: 'IMAGE', format: 'webp' };
  }
  const prefix = file.subarray(0, 512).toString('utf8').trimStart();
  if (!prefix.startsWith('<')) {
    throw new HttpError(
      415,
      'UNSUPPORTED_IMAGE_TYPE',
      'El archivo debe ser SVG, PNG, JPG o WEBP',
    );
  }
  if (file.length > profileConfigs.svg.maxFileSizeBytes) {
    throw new HttpError(
      413,
      'FILE_TOO_LARGE',
      `El SVG supera el máximo de ${Math.ceil(
        profileConfigs.svg.maxFileSizeBytes / (1024 * 1024),
      )} MB permitido`,
    );
  }
  const source = file.toString('utf8');
  const document = parseSvg(source);
  const root = document.window.document.documentElement;
  const isSvg =
    !document.window.document.doctype &&
    root.localName.toLowerCase() === 'svg' &&
    root.namespaceURI === 'http://www.w3.org/2000/svg';
  document.window.close();
  if (isSvg) {
    return {
      mimeType: 'image/svg+xml',
      profile: 'svg',
      mediaType: 'SVG',
      format: 'svg',
    };
  }
  throw new HttpError(
    415,
    'UNSUPPORTED_IMAGE_TYPE',
    'El archivo debe ser SVG, PNG, JPG o WEBP',
  );
}

function getCloudinaryCredentials(): {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
} {
  const {
    CLOUDINARY_CLOUD_NAME: cloudName,
    CLOUDINARY_API_KEY: apiKey,
    CLOUDINARY_API_SECRET: apiSecret,
  } = env;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new HttpError(
      503,
      'CLOUDINARY_NOT_CONFIGURED',
      'La carga de archivos no está configurada',
    );
  }
  return { cloudName, apiKey, apiSecret };
}

function signParameters(
  parameters: Record<string, string>,
  apiSecret: string,
): string {
  const signatureBase = Object.entries(parameters)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join('&');
  return createHash('sha1')
    .update(`${signatureBase}${apiSecret}`)
    .digest('hex');
}

export function prepareCloudinaryUpload(
  file: Buffer,
  profile: UploadProfile,
  declaredMimeType?: string,
): PreparedCloudinaryUpload {
  if (file.length === 0) {
    throw new HttpError(400, 'INVALID_FILE_SIZE', 'El archivo está vacío');
  }
  const maximumBeforeInspection =
    profile === 'audio'
      ? profileConfigs.audio.maxFileSizeBytes
      : profile === 'svg'
        ? profileConfigs.svg.maxFileSizeBytes
        : profile === 'cover'
          ? profileConfigs.cover.maxFileSizeBytes
          : maxImageRequestSizeBytes;
  if (file.length > maximumBeforeInspection) {
    throw new HttpError(
      413,
      'FILE_TOO_LARGE',
      `El archivo supera el máximo de ${Math.ceil(
        maximumBeforeInspection / (1024 * 1024),
      )} MB permitido`,
    );
  }

  let actualMimeType: string;
  let actualProfile: UploadProfile = profile;
  let mediaType: UploadedMediaType;
  let format: string;
  let uploadFile = file;
  if (profile === 'audio') {
    actualMimeType = declaredMimeType?.toLowerCase() ?? '';
    format = mimeFormats[actualMimeType] ?? '';
    mediaType = 'AUDIO';
  } else {
    const detected = detectImageType(file);
    if (profile === 'svg' && detected.profile !== 'svg') {
      throw new HttpError(415, 'UNSUPPORTED_FILE_TYPE', 'El archivo debe ser SVG');
    }
    if (profile === 'cover' && detected.profile === 'svg') {
      throw new HttpError(
        415,
        'UNSUPPORTED_FILE_TYPE',
        'La portada debe ser PNG, JPG o WEBP',
      );
    }
    actualProfile = profile === 'image' ? detected.profile : profile;
    actualMimeType = detected.mimeType;
    mediaType = detected.mediaType;
    format = detected.format;
  }

  const config = profileConfigs[actualProfile];
  if (!config.mimeTypes.includes(actualMimeType) || !format) {
    throw new HttpError(
      415,
      'UNSUPPORTED_FILE_TYPE',
      `El formato ${actualMimeType || 'del archivo'} no está permitido`,
    );
  }
  if (file.length > config.maxFileSizeBytes) {
    throw new HttpError(
      413,
      'FILE_TOO_LARGE',
      `El archivo supera el máximo de ${Math.ceil(
        config.maxFileSizeBytes / (1024 * 1024),
      )} MB permitido`,
    );
  }
  if (mediaType === 'SVG') uploadFile = sanitizeSvg(file);

  return {
    file: uploadFile,
    config,
    mimeType: actualMimeType,
    mediaType,
    format,
  };
}

function createAssetToken(
  url: string,
  publicId: string,
  resourceType: CloudinaryResourceType,
  mediaType: UploadedMediaType,
  apiSecret: string,
): string {
  const encodedPayload = Buffer.from(
    JSON.stringify({ url, publicId, resourceType, mediaType }),
  ).toString('base64url');
  const signature = createHmac('sha256', apiSecret)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifyCloudinaryImageToken(
  token: string,
  url: string,
  publicId: string,
): 'SVG' | 'IMAGE' {
  const apiSecret = env.CLOUDINARY_API_SECRET;
  if (!apiSecret) {
    throw new HttpError(
      503,
      'CLOUDINARY_NOT_CONFIGURED',
      'La validación de archivos no está configurada',
    );
  }
  const [encodedPayload, providedSignature, extra] = token.split('.');
  if (!encodedPayload || !providedSignature || extra !== undefined) {
    throw new HttpError(
      400,
      'INVALID_MOCKUP_ASSET',
      'Vuelve a subir la imagen antes de guardar la maqueta',
    );
  }
  const expectedSignature = createHmac('sha256', apiSecret)
    .update(encodedPayload)
    .digest();
  let actualSignature: Buffer;
  try {
    actualSignature = Buffer.from(providedSignature, 'base64url');
  } catch {
    throw new HttpError(400, 'INVALID_MOCKUP_ASSET', 'La imagen no es válida');
  }
  if (
    actualSignature.length !== expectedSignature.length ||
    !timingSafeEqual(actualSignature, expectedSignature)
  ) {
    throw new HttpError(
      400,
      'INVALID_MOCKUP_ASSET',
      'Vuelve a subir la imagen antes de guardar la maqueta',
    );
  }
  let payload: unknown;
  try {
    payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    );
  } catch {
    throw new HttpError(400, 'INVALID_MOCKUP_ASSET', 'La imagen no es válida');
  }
  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('url' in payload) ||
    payload.url !== url ||
    !('publicId' in payload) ||
    payload.publicId !== publicId ||
    !('resourceType' in payload) ||
    payload.resourceType !== 'image' ||
    !('mediaType' in payload) ||
    (payload.mediaType !== 'SVG' && payload.mediaType !== 'IMAGE')
  ) {
    throw new HttpError(
      400,
      'INVALID_MOCKUP_ASSET',
      'El archivo no coincide con la imagen cargada',
    );
  }
  return payload.mediaType;
}

export async function uploadCloudinaryAsset(
  file: Buffer,
  profile: UploadProfile,
  declaredMimeType?: string,
): Promise<CloudinaryUploadResult> {
  const prepared = prepareCloudinaryUpload(file, profile, declaredMimeType);
  const { config, mimeType: actualMimeType, mediaType, format, file: uploadFile } =
    prepared;
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  const timestamp = Math.floor(Date.now() / 1000);
  const requestedPublicId = randomUUID();
  const allowedFormats = [
    ...new Set(
      config.mimeTypes
        .map((type) => mimeFormats[type])
        .filter((value): value is string => value !== undefined),
    ),
  ].join(',');
  const signedParameters: Record<string, string> = {
    folder: config.folder,
    public_id: requestedPublicId,
    timestamp: String(timestamp),
  };
  if (mediaType !== 'SVG') {
    signedParameters.allowed_formats = allowedFormats;
  }
  const body = new FormData();
  body.set('api_key', apiKey);
  body.set('timestamp', String(timestamp));
  body.set('folder', config.folder);
  body.set('public_id', requestedPublicId);
  if (mediaType !== 'SVG') {
    body.set('allowed_formats', allowedFormats);
  }
  body.set('signature', signParameters(signedParameters, apiSecret));
  body.set(
    'file',
    new Blob([new Uint8Array(uploadFile)], { type: actualMimeType }),
    `${requestedPublicId}.${format}`,
  );

  let cloudinaryResponse: Response;
  try {
    cloudinaryResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/${config.resourceType}/upload`,
      { method: 'POST', body, signal: AbortSignal.timeout(60_000) },
    );
  } catch (error) {
    console.error('Cloudinary fetch failed', {
      message: error instanceof Error ? error.message : String(error),
    });
    throw new HttpError(
      502,
      'CLOUDINARY_UPLOAD_FAILED',
      'No se pudo completar la carga del archivo',
    );
  }

  let payload: unknown;
  try {
    payload = await cloudinaryResponse.json();
  } catch {
    throw new HttpError(
      502,
      'CLOUDINARY_UPLOAD_FAILED',
      'Cloudinary devolvió una respuesta inválida',
    );
  }
  if (
    !cloudinaryResponse.ok ||
    typeof payload !== 'object' ||
    payload === null ||
    !('secure_url' in payload) ||
    typeof payload.secure_url !== 'string' ||
    !('public_id' in payload) ||
    typeof payload.public_id !== 'string'
  ) {
    const cloudinaryMessage =
      typeof payload === 'object' &&
      payload !== null &&
      'error' in payload &&
      typeof payload.error === 'object' &&
      payload.error !== null &&
      'message' in payload.error &&
      typeof payload.error.message === 'string'
        ? payload.error.message
            .replace(/[\r\n\t]+/g, ' ')
            .replace(
              /\b(api[_ -]?key|api[_ -]?secret|signature|token)\s*[:=]\s*\S+/gi,
              '$1=[redacted]',
            )
            .slice(0, 240)
        : '';
    console.error('Cloudinary upload rejected', {
      status: cloudinaryResponse.status,
      mediaType,
      cloudinaryMessage: cloudinaryMessage || 'Unknown Cloudinary rejection',
    });
    throw new HttpError(
      502,
      'CLOUDINARY_UPLOAD_FAILED',
      mediaType === 'SVG' && cloudinaryMessage
        ? `Cloudinary rechazó el archivo: ${cloudinaryMessage}`
        : 'No se pudo completar la carga del archivo',
    );
  }

  let uploadedUrl: URL;
  try {
    uploadedUrl = new URL(payload.secure_url);
  } catch {
    throw new HttpError(
      502,
      'CLOUDINARY_UPLOAD_FAILED',
      'Cloudinary devolvió una URL inválida',
    );
  }
  if (
    uploadedUrl.protocol !== 'https:' ||
    uploadedUrl.hostname !== 'res.cloudinary.com' ||
    !uploadedUrl.pathname.includes(`/${config.resourceType}/upload/`)
  ) {
    throw new HttpError(
      502,
      'CLOUDINARY_UPLOAD_FAILED',
      'Cloudinary devolvió una URL inválida',
    );
  }
  return {
    url: uploadedUrl.toString(),
    publicId: payload.public_id,
    resourceType: config.resourceType,
    mediaType,
    assetToken: createAssetToken(
      uploadedUrl.toString(),
      payload.public_id,
      config.resourceType,
      mediaType,
      apiSecret,
    ),
  };
}

export async function deleteCloudinaryAsset(
  publicId: string,
  resourceType: CloudinaryResourceType,
): Promise<void> {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  const timestamp = Math.floor(Date.now() / 1000);
  const signedParameters = {
    invalidate: 'true',
    public_id: publicId,
    timestamp: String(timestamp),
  };
  const body = new FormData();
  body.set('api_key', apiKey);
  body.set('timestamp', String(timestamp));
  body.set('public_id', publicId);
  body.set('invalidate', 'true');
  body.set('signature', signParameters(signedParameters, apiSecret));

  let response: Response;
  try {
    response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`,
      { method: 'POST', body, signal: AbortSignal.timeout(30_000) },
    );
  } catch {
    throw new HttpError(
      502,
      'CLOUDINARY_DELETE_FAILED',
      'No se pudo eliminar el archivo de Cloudinary',
    );
  }
  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new HttpError(
      502,
      'CLOUDINARY_DELETE_FAILED',
      'Cloudinary devolvió una respuesta inválida al eliminar el archivo',
    );
  }
  if (
    !response.ok ||
    typeof result !== 'object' ||
    result === null ||
    !('result' in result) ||
    !['ok', 'not found'].includes(String(result.result))
  ) {
    throw new HttpError(
      502,
      'CLOUDINARY_DELETE_FAILED',
      'Cloudinary no confirmó la eliminación del archivo',
    );
  }
}
