import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import http from '../../api/http.js';
import { routePaths } from '../../app/routeConfig.js';
import { useAuth } from '../../context/useAuth.js';
import ServiceAvailability from './ServiceAvailability.jsx';

function AgendaPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const serviceId = searchParams.get('serviceId') ?? '';
  const [services, setServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    http
      .get('/services', { params: { page: 1, limit: 100 } })
      .then(({ data }) => {
        if (active) setServices(data.data);
      })
      .catch((requestError) => {
        if (active && requestError.code !== 'ERR_CANCELED') {
          setError(
            requestError.response?.data?.error?.message ??
              'No se pudieron cargar los servicios.',
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedService = services.find((service) => service.id === serviceId);

  return (
    <main className="mx-auto min-h-screen max-w-[1600px] px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-gold">
            Turnos disponibles
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Agenda
          </h1>
        </div>
        {user?.role === 'CLIENT' && (
          <Link
            className="font-medium text-primary underline"
            to={routePaths.clientBookings}
          >
            Mis reservas
          </Link>
        )}
      </header>

      <label className="mb-6 block max-w-xl rounded-xl border border-soft bg-white p-4">
        <span className="mb-1 block text-sm font-medium text-navy">Servicio</span>
        <select
          className="w-full rounded-md border border-primary/25 bg-white px-3 py-2 text-navy focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          value={serviceId}
          disabled={isLoading}
          onChange={(event) => {
            setSearchParams(
              event.target.value ? { serviceId: event.target.value } : {},
            );
          }}
        >
          <option value="">
            {isLoading ? 'Cargando servicios…' : 'Selecciona un servicio'}
          </option>
          {services.map((service) => (
            <option value={service.id} key={service.id}>
              {service.title}
            </option>
          ))}
        </select>
      </label>

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 p-4 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      {!serviceId ? (
        <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
          Selecciona un servicio para consultar sus turnos disponibles.
        </p>
      ) : selectedService ? (
        <ServiceAvailability service={selectedService} />
      ) : !isLoading && !error ? (
        <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
          No encontramos ese servicio publicado.
        </p>
      ) : null}
    </main>
  );
}

export default AgendaPage;
