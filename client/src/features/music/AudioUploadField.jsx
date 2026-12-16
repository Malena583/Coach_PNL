import { useEffect, useState } from 'react';
import http from '../../api/http.js';

function AudioUploadField({ field, onUploaded, onBusyChange, baseClass }) {
  const [config, setConfig] = useState(null);
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    let active = true;
    http
      .get('/music/admin/upload-config')
      .then(({ data }) => {
        if (active) setConfig(data.data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.error?.message ??
              'No se pudo cargar la configuración de audio.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function upload(event) {
    const file = event.target.files?.[0];
    if (!file || !config) return;
    setError('');
    if (!config.configured) {
      setError('Configura Cloudinary en el servidor para habilitar subidas.');
      return;
    }
    if (!config.mimeTypes.includes(file.type)) {
      setError('El formato de audio no está permitido.');
      return;
    }
    if (file.size > config.maxFileSizeBytes) {
      setError('El archivo supera el tamaño máximo permitido.');
      return;
    }

    setIsUploading(true);
    onBusyChange?.(true);
    try {
      const { data } = await http.post(field.uploadEndpoint, file, {
        headers: { 'Content-Type': file.type },
      });
      onUploaded(data.data.url, file.name, data.data.publicId);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo subir el audio.',
      );
    } finally {
      setIsUploading(false);
      onBusyChange?.(false);
      event.target.value = '';
    }
  }

  return (
    <div className="space-y-1">
      <input
        className={baseClass}
        id={field.name}
        type="file"
        accept={config?.mimeTypes.join(',') ?? 'audio/*'}
        disabled={!config?.configured || isUploading}
        onChange={upload}
      />
      {config && (
        <p className="text-xs text-navy/60">
          Formatos: {config.mimeTypes.join(', ')} · Máximo{' '}
          {Math.ceil(config.maxFileSizeBytes / (1024 * 1024))} MB
        </p>
      )}
      {isUploading && <p className="text-sm text-navy/60">Subiendo audio…</p>}
      {error && (
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default AudioUploadField;
