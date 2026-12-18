import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import http from '../../api/http.js';
import { routePaths } from '../../app/routeConfig.js';

const channelLabels = {
  VISUAL: 'Visual',
  AUDITIVO: 'Auditivo',
  KINESTESICO: 'Kinestésico',
  NO_SE: 'No lo sé',
};
const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

function MyInquiriesPage() {
  const [items, setItems] = useState([]);
  const [goal, setGoal] = useState('');
  const [vakChannel, setVakChannel] = useState('NO_SE');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    http
      .get('/inquiries/me')
      .then(({ data }) => {
        if (active) setItems(data.data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.error?.message ??
              'No se pudieron cargar tus consultas.',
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

  async function submitInquiry(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setIsSubmitting(true);
    try {
      const { data } = await http.post('/inquiries/me', { goal, vakChannel });
      setItems((current) => [data.data, ...current]);
      setGoal('');
      setVakChannel('NO_SE');
      setNotice('Tu consulta fue enviada.');
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo enviar tu consulta.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const openCount = items.filter((item) => item.status === 'OPEN').length;

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-gold">
          Acompañamiento
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
          Mis consultas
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
      <form
        className="mb-8 space-y-4 rounded-xl border border-soft bg-white p-5 shadow-sm sm:p-7"
        onSubmit={submitInquiry}
      >
        <h2 className="font-serif text-2xl font-semibold text-navy">
          Nueva consulta
        </h2>
        <div>
          <label className="mb-1 block text-sm font-medium text-navy" htmlFor="inquiry-goal">
            ¿Qué te gustaría trabajar?
          </label>
          <textarea
            id="inquiry-goal"
            className="min-h-28 w-full rounded-md border border-primary/30 bg-white px-3 py-2 text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            maxLength={1000}
            required
            value={goal}
            onChange={(event) => setGoal(event.target.value)}
          />
          <p className="mt-1 text-right text-xs text-navy/60">{goal.length}/1000</p>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-navy" htmlFor="inquiry-channel">
            Canal VAK
          </label>
          <select
            id="inquiry-channel"
            className="w-full rounded-md border border-primary/30 bg-white px-3 py-2 text-navy"
            value={vakChannel}
            onChange={(event) => setVakChannel(event.target.value)}
          >
            {Object.entries(channelLabels).map(([value, label]) => (
              <option value={value} key={value}>{label}</option>
            ))}
          </select>
        </div>
        {openCount >= 3 && (
          <p className="text-sm text-navy/70">
            Ya tienes 3 consultas abiertas. Podrás enviar otra cuando recibas una respuesta.
          </p>
        )}
        <button
          className="rounded-md bg-primary px-5 py-2.5 font-medium text-white hover:bg-navy disabled:cursor-not-allowed disabled:opacity-50"
          type="submit"
          disabled={isSubmitting || openCount >= 3}
        >
          {isSubmitting ? 'Enviando…' : 'Enviar consulta'}
        </button>
      </form>

      <section aria-labelledby="inquiry-list-heading">
        <h2 id="inquiry-list-heading" className="mb-4 font-serif text-2xl font-semibold text-navy">
          Historial
        </h2>
        {isLoading ? (
          <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
            Cargando consultas…
          </p>
        ) : items.length === 0 ? (
          <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
            Todavía no enviaste consultas.
          </p>
        ) : (
          <div className="space-y-4">
            {items.map((item) => (
              <article className="rounded-xl border border-soft bg-white p-5 shadow-sm" key={item.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-navy/65">
                    {dateFormatter.format(new Date(item.createdAt))} · {channelLabels[item.vakChannel]}
                  </p>
                  <span className="rounded-full bg-soft px-3 py-1 text-xs font-medium text-navy">
                    {item.status === 'OPEN' ? 'Abierta' : 'Respondida'}
                  </span>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-navy">{item.goal}</p>
                {item.reply && (
                  <div className="mt-4 rounded-lg border-l-4 border-gold bg-ivory p-4">
                    <h3 className="font-semibold text-navy">Respuesta</h3>
                    <p className="mt-2 whitespace-pre-wrap text-navy/80">{item.reply}</p>
                    {item.recommendedTechnique && (
                      <Link
                        className="mt-3 inline-block font-medium text-primary underline"
                        to={`${routePaths.publicTechniques}/${item.recommendedTechnique.slug}`}
                      >
                        Ver técnica recomendada: {item.recommendedTechnique.title}
                      </Link>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default MyInquiriesPage;
