import { useEffect, useState } from 'react';
import http from '../../api/http.js';
import MusicPlayer from './MusicPlayer.jsx';

function MusicMediaField({ field, value, onChange, baseClass }) {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!value.trim()) {
      setPreview(null);
      setError('');
      setIsLoading(false);
      return undefined;
    }

    let active = true;
    setIsLoading(true);
    setPreview(null);
    setError('');
    const timer = window.setTimeout(async () => {
      try {
        const { data } = await http.post(field.previewEndpoint, { url: value });
        if (active) setPreview(data.data);
      } catch (requestError) {
        if (active) {
          setError(
            requestError.response?.data?.error?.message ??
              'No se pudo validar el enlace de audio.',
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }, 350);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [field.previewEndpoint, value]);

  return (
    <div className="space-y-2">
      <input
        className={baseClass}
        id={field.name}
        type="url"
        required={field.required}
        value={value}
        placeholder="Pega un enlace de Spotify, YouTube o SoundCloud"
        onChange={(event) => onChange(event.target.value)}
      />
      {isLoading && <p className="text-sm text-navy/60">Validando enlace…</p>}
      {error && (
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      {preview && (
        <div className="rounded-lg border border-soft bg-ivory p-3">
          <p className="mb-2 text-sm font-medium text-navy">
            Vista previa · {preview.provider}
          </p>
          <MusicPlayer
            provider={preview.provider}
            embedUrl={preview.embedUrl}
            title="Vista previa del enlace"
          />
        </div>
      )}
    </div>
  );
}

export default MusicMediaField;
