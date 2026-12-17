import { useEffect, useState } from 'react';
import http from '../../api/http.js';
import { formatAgendaDate } from './agendaDate.js';

function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [timeZone, setTimeZone] = useState('America/Asuncion');
  const [isLoading, setIsLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadBookings() {
    setError('');
    const { data } = await http.get('/agenda/me/bookings');
    setBookings(data.data.bookings);
    setTimeZone(data.data.timeZone);
  }

  useEffect(() => {
    let active = true;
    http
      .get('/agenda/me/bookings')
      .then(({ data }) => {
        if (active) {
          setBookings(data.data.bookings);
          setTimeZone(data.data.timeZone);
        }
      })
      .catch((requestError) => {
        if (active && requestError.code !== 'ERR_CANCELED') {
          setError(
            requestError.response?.data?.error?.message ??
              'No se pudieron cargar tus reservas.',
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

  async function cancel(booking) {
    if (
      !window.confirm(
        `¿Cancelar el turno de ${formatAgendaDate(booking.startsAt, timeZone)}?`,
      )
    ) {
      return;
    }
    setSubmittingId(booking.bookingId);
    setError('');
    setNotice('');
    try {
      await http.delete(`/agenda/me/bookings/${booking.bookingId}`);
      setBookings((current) =>
        current.filter((entry) => entry.bookingId !== booking.bookingId),
      );
      setNotice('Reserva cancelada.');
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo cancelar la reserva.',
      );
    } finally {
      setSubmittingId('');
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-[1600px] px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-gold">
          Agenda personal
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
          Mis reservas
        </h1>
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
        <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
          Cargando reservas…
        </p>
      ) : bookings.length === 0 ? (
        <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
          No tienes reservas activas futuras.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {bookings.map((booking) => (
            <article
              className="rounded-xl border border-soft bg-white p-5 shadow-sm"
              key={booking.bookingId}
            >
              <h2 className="font-serif text-xl font-semibold text-navy">
                {booking.serviceTitle}
              </h2>
              <p className="mt-3 text-navy/75">
                {formatAgendaDate(booking.startsAt, timeZone)}
              </p>
              <p className="mt-1 text-sm text-navy/65">
                Duración: {booking.durationMinutes} minutos
              </p>
              <button
                className="mt-4 rounded-md border border-primary/30 px-4 py-2 font-medium text-navy hover:bg-soft disabled:opacity-50"
                type="button"
                disabled={submittingId === booking.bookingId}
                onClick={() => cancel(booking)}
              >
                {submittingId === booking.bookingId
                  ? 'Cancelando…'
                  : 'Cancelar'}
              </button>
            </article>
          ))}
        </div>
      )}
      {!isLoading && error && (
        <button
          className="mt-3 font-medium text-primary underline"
          type="button"
          onClick={() => {
            setIsLoading(true);
            loadBookings()
              .catch((requestError) => {
                setError(
                  requestError.response?.data?.error?.message ??
                    'No se pudieron cargar tus reservas.',
                );
              })
              .finally(() => setIsLoading(false));
          }}
        >
          Reintentar
        </button>
      )}
    </main>
  );
}

export default MyBookingsPage;
