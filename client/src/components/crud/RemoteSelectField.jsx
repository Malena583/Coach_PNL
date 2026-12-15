import { useEffect, useState } from 'react';
import http from '../../api/http.js';

function RemoteSelectField({
  id,
  endpoint,
  params,
  value,
  onChange,
  multiple = false,
  baseClass,
  label,
}) {
  const [options, setOptions] = useState([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError('');
    http
      .get(endpoint, { params })
      .then(({ data }) => {
        if (active) setOptions(data.data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.error?.message ??
              `No se pudieron cargar las opciones de ${label.toLowerCase()}.`,
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [endpoint, label, params]);

  return (
    <>
      <select
        className={baseClass}
        id={id}
        value={multiple ? value ?? [] : value ?? ''}
        multiple={multiple}
        disabled={isLoading}
        onChange={(event) =>
          onChange(
            multiple
              ? Array.from(event.target.selectedOptions, (option) => option.value)
              : event.target.value,
          )
        }
      >
        {!multiple && <option value="">Selecciona una opción</option>}
        {options.map((option) => (
          <option value={option.id} key={option.id}>
            {option.title}
          </option>
        ))}
      </select>
      {isLoading && <p className="mt-1 text-xs text-navy/60">Cargando opciones…</p>}
      {error && (
        <p className="mt-1 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

export default RemoteSelectField;
