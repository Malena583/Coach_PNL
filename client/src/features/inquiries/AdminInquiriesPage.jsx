import { useEffect, useState } from 'react';
import http from '../../api/http.js';
import Modal from '../../components/ui/Modal.jsx';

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
  hour: '2-digit',
  minute: '2-digit',
});

async function loadPublishedTechniques() {
  const firstPage = await http.get('/techniques', {
    params: { page: 1, limit: 100 },
  });
  const { totalPages } = firstPage.data.meta;
  const remainingPages = await Promise.all(
    Array.from({ length: Math.max(0, totalPages - 1) }, (_, index) =>
      http.get('/techniques', {
        params: { page: index + 2, limit: 100 },
      }),
    ),
  );
  return [
    ...firstPage.data.data,
    ...remainingPages.flatMap((response) => response.data.data),
  ];
}

function AdminInquiriesPage() {
  const [items, setItems] = useState([]);
  const [techniques, setTechniques] = useState([]);
  const [selected, setSelected] = useState(null);
  const [reply, setReply] = useState('');
  const [techniqueId, setTechniqueId] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      http.get('/inquiries/admin'),
      loadPublishedTechniques(),
    ])
      .then(([inquiryResponse, publishedTechniques]) => {
        if (active) {
          setItems(inquiryResponse.data.data);
          setTechniques(publishedTechniques);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.error?.message ??
              'No se pudieron cargar las consultas.',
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

  function openReply(inquiry) {
    setSelected(inquiry);
    setReply('');
    setTechniqueId('');
    setError('');
  }

  async function submitReply(event) {
    event.preventDefault();
    if (!selected) return;
    setError('');
    setIsSaving(true);
    try {
      const { data } = await http.patch(`/inquiries/admin/${selected.id}/answer`, {
        reply,
        recommendedTechniqueId: techniqueId || null,
      });
      setItems((current) =>
        current.map((item) =>
          item.id === selected.id
            ? { ...data.data, user: selected.user }
            : item,
        ),
      );
      setSelected(null);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo guardar la respuesta.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section>
      <header className="mb-6">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-gold">
          Gestión
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy">Consultas</h1>
      </header>
      {error && (
        <p className="mb-4 rounded-lg bg-red-50 p-4 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      {isLoading ? (
        <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
          Cargando consultas…
        </p>
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
          No hay consultas por el momento.
        </p>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <article className="rounded-xl border border-soft bg-white p-5 shadow-sm" key={item.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-navy">{item.user.name}</h2>
                  <p className="text-sm text-navy/65">
                    {item.user.email} · {dateFormatter.format(new Date(item.createdAt))} · {channelLabels[item.vakChannel]}
                  </p>
                </div>
                <span className="rounded-full bg-soft px-3 py-1 text-xs font-medium text-navy">
                  {item.status === 'OPEN' ? 'Abierta' : 'Respondida'}
                </span>
              </div>
              <p className="mt-4 whitespace-pre-wrap text-navy">{item.goal}</p>
              {item.status === 'OPEN' ? (
                <button
                  className="mt-4 rounded-md bg-primary px-4 py-2 font-medium text-white hover:bg-navy"
                  type="button"
                  onClick={() => openReply(item)}
                >
                  Responder
                </button>
              ) : (
                <div className="mt-4 rounded-lg border-l-4 border-gold bg-ivory p-4">
                  <h3 className="font-semibold text-navy">Respuesta</h3>
                  <p className="mt-2 whitespace-pre-wrap text-navy/80">{item.reply}</p>
                  {item.recommendedTechnique && (
                    <p className="mt-2 text-sm text-navy/70">
                      Técnica recomendada: {item.recommendedTechnique.title}
                    </p>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
      {selected && (
        <Modal
          title={`Responder a ${selected.user.name}`}
          onClose={() => setSelected(null)}
          closeDisabled={isSaving}
          backdropCloseDisabled={isSaving}
        >
          <form className="space-y-4" onSubmit={submitReply}>
            <div>
              <label className="mb-1 block text-sm font-medium text-navy" htmlFor="inquiry-reply">
                Respuesta
              </label>
              <textarea
                id="inquiry-reply"
                className="min-h-32 w-full rounded-md border border-primary/30 bg-white px-3 py-2 text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                maxLength={2000}
                required
                value={reply}
                onChange={(event) => setReply(event.target.value)}
              />
              <p className="mt-1 text-right text-xs text-navy/60">{reply.length}/2000</p>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-navy" htmlFor="inquiry-technique">
                Técnica publicada recomendada (opcional)
              </label>
              <select
                id="inquiry-technique"
                className="w-full rounded-md border border-primary/30 bg-white px-3 py-2 text-navy"
                value={techniqueId}
                onChange={(event) => setTechniqueId(event.target.value)}
              >
                <option value="">Sin recomendación</option>
                {techniques.map((technique) => (
                  <option value={technique.id} key={technique.id}>
                    {technique.title}
                  </option>
                ))}
              </select>
            </div>
            {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
            <div className="flex justify-end gap-3">
              <button
                className="rounded-md border border-primary/30 px-4 py-2 text-navy"
                type="button"
                disabled={isSaving}
                onClick={() => setSelected(null)}
              >
                Cancelar
              </button>
              <button
                className="rounded-md bg-primary px-4 py-2 font-medium text-white disabled:opacity-60"
                type="submit"
                disabled={isSaving}
              >
                {isSaving ? 'Guardando…' : 'Enviar respuesta'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}

export default AdminInquiriesPage;
