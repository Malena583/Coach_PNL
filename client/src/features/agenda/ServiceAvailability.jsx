import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import http from '../../api/http.js';
import { routePaths } from '../../app/routeConfig.js';
import { useAuth } from '../../context/useAuth.js';
import { formatAgendaDate } from './agendaDate.js';

function ServiceAvailability({ service }) {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [slots, setSlots] = useState([]);
  const [timeZone, setTimeZone] = useState('America/Asuncion');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submittingSlotId, setSubmittingSlotId] = useState('');

  useEffect(() => {
    let active = true;
    setSlots([]);
    setIsLoading(true);
    setError('');
    http
      .get(`/agenda/services/${service.id}/slots`)
      .then(({ data }) => {
        if (active) {
          setSlots(data.data.slots);
          setTimeZone(data.data.timeZone);
        }
      })
      .catch((requestError) => {
        if (active && requestError.code !== 'ERR_CANCELED') {
          setError(
            requestError.response?.data?.error?.message ??
              'No se pudieron cargar los turnos.',
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [service.id]);

  async function book(slot) {
    if (!user) {
      navigate('/login', {
        state: {
          returnTo: `${routePaths.publicServices}/${service.slug}`,
        },
      });
      return;
    }
    if (user.role !== 'CLIENT' || submittingSlotId) return;
    if (
      !window.confirm(
        `¿Confirmas la reserva del ${formatAgendaDate(slot.startsAt, timeZone)}?`,
      )
    ) {
      return;
    }

    setSubmittingSlotId(slot.id);
    setError('');
    setNotice('');
    try {
      await http.post(`/agenda/slots/${slot.id}/book`);
      setNotice('Turno reservado. Puedes verlo en Mis reservas.');
      const { data } = await http.get(
        `/agenda/services/${service.id}/slots`,
      );
      setSlots(data.data.slots);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo reservar el turno.',
      );
    } finally {
      setSubmittingSlotId('');
    }
  }

  return (
    <section className="rounded-xl border border-soft bg-white p-6 shadow-sm sm:p-8">
      <header className="mb-4">
        <h2 className="font-serif text-2xl font-semibold text-navy">
          Turnos disponibles
        </h2>
        <p className="mt-1 text-sm text-navy/65">
          Horarios en {timeZone}.
        </p>
      </header>
      {error && (
        <p className="mb-4 rounded-lg bg-red-50 p-4 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="mb-4 rounded-lg bg-soft p-4 text-sm text-primary" role="status">
          {notice}
        </p>
      )}
      {isLoading ? (
        <p className="text-center text-navy/70">Cargando turnos…</p>
      ) : error ? null : slots.length === 0 ? (
        <p className="text-center text-navy/70">
          No hay turnos disponibles para este servicio.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {slots.map((slot) => (
            <li
              className="flex flex-col rounded-lg border border-soft p-4"
              key={slot.id}
            >
              <span className="flex-1 font-medium text-navy">
                {formatAgendaDate(slot.startsAt, timeZone)}
              </span>
              {(!user || user.role === 'CLIENT') && (
                <button
                  className="mt-3 self-start rounded-md bg-primary px-4 py-2 font-medium text-white hover:bg-navy disabled:opacity-50"
                  type="button"
                  disabled={submittingSlotId === slot.id}
                  onClick={() => book(slot)}
                >
                  {submittingSlotId === slot.id ? 'Reservando…' : 'Reservar'}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default ServiceAvailability;
