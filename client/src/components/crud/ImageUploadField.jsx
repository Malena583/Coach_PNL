import { useEffect, useState } from 'react';
import http from '../../api/http.js';
import { getMockupImageUrl } from '../../features/mockups/mockupImageUrl.js';

function ImageUploadField({
  field,
  value,
  initialType,
  onUploaded,
  onBusyChange,
  baseClass,
}) {
  const [config, setConfig] = useState(null);
  const [mediaType, setMediaType] = useState(initialType ?? '');
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    let active = true;
    http
      .get(field.configEndpoint)
      .then(({ data }) => {
        if (active) setConfig(data.data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.error?.message ??
              'No se pudo cargar la configuración de imágenes.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [field.configEndpoint]);

  async function upload(event) {
    const file = event.target.files?.[0];
    if (!file || !config) return;
    setError('');
    if (!config.configured) {
      setError('Configura Cloudinary en el servidor para habilitar subidas.');
      return;
    }
    if (file.size > maxRequestSizeBytes) {
      setError(
        `El archivo supera el máximo de ${Math.ceil(
          maxRequestSizeBytes / (1024 * 1024),
        )} MB permitido.`,
      );
      return;
    }

    setIsUploading(true);
    onBusyChange?.(true);
    try {
      const { data } = await http.post(field.uploadEndpoint, file, {
        headers: { 'Content-Type': file.type || 'application/octet-stream' },
      });
      setMediaType(data.data.mediaType);
      onUploaded(
        data.data.url,
        data.data.publicId,
        data.data.assetToken,
        data.data.mediaType,
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo subir la imagen. Inténtalo nuevamente.',
      );
    } finally {
      setIsUploading(false);
      onBusyChange?.(false);
      event.target.value = '';
    }
  }

  const imageUrl = value
    ? getMockupImageUrl(value, mediaType, 900)
    : '';
  const maxRequestSizeBytes =
    config?.maxRequestSizeBytes ??
    Math.max(
      config?.profiles?.image?.maxFileSizeBytes ?? 0,
      config?.profiles?.svg?.maxFileSizeBytes ?? 0,
    );

  return (
    <div className="space-y-2">
      <input
        className={baseClass}
        id={field.name}
        type="file"
        accept={
          field.accept ??
          'image/svg+xml,image/png,image/jpeg,image/webp,.svg,.png,.jpg,.jpeg,.webp'
        }
        disabled={!config?.configured || isUploading}
        onChange={upload}
      />
      {config && field.hint && (
        <p className="text-xs text-navy/60">{field.hint}</p>
      )}
      {config?.profiles?.cover && (
        <p className="text-xs text-navy/60">
          Tamaño máximo:{' '}
          {Math.ceil(
            config.profiles.cover.maxFileSizeBytes / (1024 * 1024),
          )}{' '}
          MB.
        </p>
      )}
      {config && !field.hint && (
        <p className="text-xs text-navy/60">
          SVG hasta{' '}
          {Math.ceil(config.profiles.svg.maxFileSizeBytes / (1024 * 1024))} MB;
          PNG, JPG o WEBP hasta{' '}
          {Math.ceil(config.profiles.image.maxFileSizeBytes / (1024 * 1024))} MB.
        </p>
      )}
      {isUploading && <p className="text-sm text-navy/60">Subiendo imagen…</p>}
      {error && (
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      {imageUrl && (
        <div className="rounded-lg border border-soft bg-soft/40 p-3">
          <img
            className="max-h-72 w-full object-contain"
            src={imageUrl}
            alt={field.previewAlt ?? 'Vista previa de la imagen'}
          />
        </div>
      )}
    </div>
  );
}

export default ImageUploadField;
