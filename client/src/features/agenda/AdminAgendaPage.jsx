import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import http from '../../api/http.js';
import { formatAgendaDate } from './agendaDate.js';

function AdminAgendaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const serviceId = searchParams.get('serviceId') ?? '';
  const [services, setServices] = useState([]);
  const [slots, setSlots] = useState([]);
  const [timeZone, setTimeZone] = useState('America/Asuncion');
  const [startsAt, setStartsAt] = useState('');
  const [isLoadingServices, setIsLoadingServices] = useState(true);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittingSlotId, setSubmittingSlotId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadSlots = useCallback(async (id = serviceId) => {
    if (!id) {
      setSlots([]);
      return;
    }
    setIsLoadingSlots(true);
    setError('');
    try {
      const { data } = await http.get(`/agenda/admin/services/${id}/slots`);
      setSlots(data.data.slots);
      setTimeZone(data.data.timeZone);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudieron cargar los turnos.',
      );
    } finally {
      setIsLoadingSlots(false);
    }
  }, [serviceId]);

  useEffect(() => {
    let active = true;
    http
      .get('/services/admin', { params: { page: 1, limit: 100 } })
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
        if (active) setIsLoadingServices(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    loadSlots(serviceId);
  }, [loadSlots, serviceId]);

  async function createSlot(event) {
    event.preventDefault();
    if (!serviceId || !startsAt || isSubmitting) return;
    setIsSubmitting(true);
    setError('');
    setNotice('');
    try {
      await http.post(`/agenda/admin/services/${serviceId}/slots`, { startsAt });
      setStartsAt('');
      setNotice('Turno creado.');
      await loadSlots();
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo crear el turno.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function cancelSlot(slot) {
    if (
      !window.confirm(
        `¿Cancelar el turno del ${formatAgendaDate(slot.startsAt, timeZone)}?`,
      )
    ) {
      return;
    }
    setSubmittingSlotId(slot.id);
    setError('');
    setNotice('');
    try {
      await http.patch(`/agenda/admin/slots/${slot.id}/cancel`);
      setNotice('Turno cancelado.');
      await loadSlots();
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo cancelar el turno.',
      );
    } finally {
      setSubmittingSlotId('');
    }
  }

  const selectedService = services.find((service) => service.id === serviceId);

  return (
    <section>
      <header className="mb-6">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-gold">
          Administración
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy">
          Turnos
        </h1>
      </header>
      <label className="mb-5 block max-w-xl rounded-xl border border-soft bg-white p-4">
        <span className="mb-1 block text-sm font-medium text-navy">Servicio</span>
        <select
          className="w-full rounded-md border border-primary/25 bg-white px-3 py-2 text-navy"
          value={serviceId}
          disabled={isLoadingServices}
          onChange={(event) =>
            setSearchParams(
              event.target.value ? { serviceId: event.target.value } : {},
            )
          }
        >
          <option value="">
            {isLoadingServices ? 'Cargando servicios…' : 'Selecciona un servicio'}
          </option>
          {services.map((service) => (
            <option value={service.id} key={service.id}>
              {service.title} · {service.status === 'PUBLISHED' ? 'Publicado' : 'Borrador'}
            </option>
          ))}
        </select>
      </label>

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
      {serviceId && selectedService && (
        <>
          <form
            className="mb-6 grid gap-3 rounded-xl border border-soft bg-white p-4 sm:grid-cols-[1fr_auto] sm:items-end"
            onSubmit={createSlot}
          >
            <label>
              <span className="mb-1 block text-sm font-medium text-navy">
                Fecha y hora ({timeZone})
              </span>
              <input
                className="w-full rounded-md border border-primary/25 px-3 py-2 text-navy"
                type="datetime-local"
                required
                value={startsAt}
                onChange={(event) => setStartsAt(event.target.value)}
              />
            </label>
            <button
              className="rounded-md bg-primary px-4 py-2.5 font-medium text-white hover:bg-navy disabled:opacity-50"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creando…' : 'Crear turno'}
            </button>
          </form>

          {isLoadingSlots ? (
            <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
              Cargando turnos…
            </p>
          ) : slots.length === 0 ? (
            <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
              Este servicio todavía no tiene turnos.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-soft bg-white">
              <table className="w-full text-left text-sm">
                <thead className="bg-soft/70 text-navy">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Fecha y hora</th>
                    <th className="px-4 py-3 font-semibold">Estado</th>
                    <th className="px-4 py-3 font-semibold">Reserva</th>
                    <th className="px-4 py-3 font-semibold">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-soft">
                  {slots.map((slot) => (
                    <tr key={slot.id}>
                      <td className="px-4 py-3 text-navy">
                        {formatAgendaDate(slot.startsAt, timeZone)}
                      </td>
                      <td className="px-4 py-3 text-navy">
                        {slot.status === 'CANCELLED'
                          ? 'Cancelado'
                          : slot.booking
                            ? 'Reservado'
                            : 'Libre'}
                      </td>
                      <td className="px-4 py-3 text-navy">
                        {slot.booking
                          ? `${slot.booking.name} · ${slot.booking.email}`
                          : '—'}
                      </td>
                      <td className="px-4 py-3">
                        {slot.status === 'OPEN' && (
                          <button
                            className="rounded px-2 py-1 font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                            type="button"
                            disabled={submittingSlotId === slot.id}
                            onClick={() => cancelSlot(slot)}
                          >
                            {submittingSlotId === slot.id
                              ? 'Cancelando…'
                              : 'Cancelar turno'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      {!serviceId && (
        <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
          Selecciona un servicio para administrar sus turnos.
        </p>
      )}
    </section>
  );
}

export default AdminAgendaPage;
