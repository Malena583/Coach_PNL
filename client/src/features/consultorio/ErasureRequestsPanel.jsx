import { useEffect, useState } from 'react';
import http from '../../api/http.js';
import { getDaysOpen } from './erasureRequestUtils.js';

function ErasureRequestsPanel({ onResolved }) {
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [resolvingId, setResolvingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    http
      .get('/consultorio/erasure-requests')
      .then(({ data }) => {
        if (active) setRequests(data.data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.error?.message ??
              'No se pudieron cargar las solicitudes de supresión.',
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reload]);

  async function resolveRequest(request) {
    if (
      !window.confirm(
        `¿Resolver la solicitud de supresión de «${request.name ?? 'esta persona'}» y eliminar definitivamente su ficha?`,
      )
    ) {
      return;
    }
    setResolvingId(request.caseFileId);
    setError('');
    setNotice('');
    try {
      await http.post(
        `/consultorio/casefiles/${encodeURIComponent(request.caseFileId)}/erasure-request/resolve`,
      );
      setRequests((current) =>
        current.filter((entry) => entry.caseFileId !== request.caseFileId),
      );
      setNotice('Solicitud resuelta y ficha suprimida.');
      onResolved();
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo resolver la solicitud de supresión.',
      );
    } finally {
      setResolvingId(null);
    }
  }

  return (
    <section className="mb-6 rounded-xl border border-soft bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-4">
        <h2 className="font-serif text-xl font-semibold text-navy">
          Solicitudes de supresión
        </h2>
        <p className="mt-1 text-sm text-navy/70">
          Resolver una solicitud elimina la ficha y registra quién y cuándo la suprimió.
        </p>
      </div>
      {notice && (
        <p className="mb-3 rounded-md bg-soft p-3 text-sm text-primary" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      {isLoading ? (
        <p className="text-sm text-navy/70">Cargando solicitudes…</p>
      ) : requests.length === 0 ? (
        <p className="text-sm text-navy/70">No hay solicitudes pendientes.</p>
      ) : (
        <ul className="space-y-3">
          {requests.map((request) => (
            <li
              className="flex flex-col justify-between gap-3 rounded-lg border border-soft p-4 sm:flex-row sm:items-center"
              key={request.caseFileId}
            >
              <div>
                <p className="font-medium text-navy">
                  {request.name ?? 'Persona sin nombre'}
                </p>
                <p className="mt-1 text-sm text-navy/70">
                  {request.contact || 'Sin contacto'}
                  {' · Solicitada el '}
                  {new Date(request.requestedAt).toLocaleString('es-AR')}
                  {' · Abierta hace '}
                  {getDaysOpen(request.requestedAt)}{' '}
                  {getDaysOpen(request.requestedAt) === 1 ? 'día' : 'días'}
                </p>
              </div>
              <button
                className="rounded-md border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                type="button"
                disabled={resolvingId !== null}
                onClick={() => resolveRequest(request)}
              >
                {resolvingId === request.caseFileId
                  ? 'Suprimiendo…'
                  : 'Resolver y suprimir ficha'}
              </button>
            </li>
          ))}
        </ul>
      )}
      {!isLoading && (
        <button
          className="mt-4 text-sm font-medium text-primary underline"
          type="button"
          onClick={() => setReload((current) => current + 1)}
        >
          Actualizar solicitudes
        </button>
      )}
    </section>
  );
}

export default ErasureRequestsPanel;
