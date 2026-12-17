import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import http from '../../api/http.js';
import RemoteSelectField from './RemoteSelectField.jsx';
import { useAuth } from '../../context/useAuth.js';

function PublicContentListPage({ config }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [progressState, setProgressState] = useState({
    ownerId: null,
    byGameId: {},
  });
  const [progressError, setProgressError] = useState('');
  const progressByGameId =
    progressState.ownerId === user?.id ? progressState.byGameId : {};

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError('');
    const timer = window.setTimeout(async () => {
      try {
        const { data } = await http.get(config.apiEndpoint, {
          params: { page, limit: meta.limit, q: search, ...filters },
        });
        if (!active) return;
        setItems(data.data);
        setMeta(data.meta);
      } catch (requestError) {
        if (active && requestError.code !== 'ERR_CANCELED') {
          setError(
            requestError.response?.data?.error?.message ??
              'No se pudo cargar el contenido.',
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [config.apiEndpoint, filters, meta.limit, page, reloadKey, search]);

  useEffect(() => {
    if (!config.userProgressEndpoint || user?.role !== 'CLIENT') {
      setProgressState({ ownerId: null, byGameId: {} });
      setProgressError('');
      return undefined;
    }

    let active = true;
    setProgressState({ ownerId: user.id, byGameId: {} });
    setProgressError('');
    http
      .get(config.userProgressEndpoint)
      .then(({ data }) => {
        if (!active) return;
        setProgressState({
          ownerId: user.id,
          byGameId: Object.fromEntries(
            data.data.map((progress) => [progress.gameId, progress]),
          ),
        });
      })
      .catch((requestError) => {
        if (active && requestError.code !== 'ERR_CANCELED') {
          setProgressError(
            requestError.response?.data?.error?.message ??
              'No se pudo cargar tu progreso guardado.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, [config.userProgressEndpoint, user?.id, user?.role]);

  const publicFilters = config.filters.filter((filter) => !filter.adminOnly);

  return (
    <main className="mx-auto min-h-screen max-w-[1600px] px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-gold">
          {config.headerLabel ?? 'Biblioteca de recursos'}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
          {config.title}
        </h1>
      </header>

      <div className="mb-6 grid gap-3 rounded-xl border border-soft bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="sm:col-span-2 lg:col-span-1">
          <span className="mb-1 block text-sm font-medium text-navy">Buscar</span>
          <input
            className="w-full rounded-md border border-primary/25 px-3 py-2 text-navy focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </label>
        {publicFilters.map((filter) => (
          <label key={filter.name}>
            <span className="mb-1 block text-sm font-medium text-navy">
              {filter.label}
            </span>
            {filter.type === 'async-select' ? (
              <RemoteSelectField
                id={filter.name}
                endpoint={filter.optionsEndpoint}
                params={filter.optionsParams}
                value={filters[filter.name] ?? ''}
                onChange={(value) => {
                  setPage(1);
                  setFilters((current) => ({ ...current, [filter.name]: value }));
                }}
                baseClass="w-full rounded-md border border-primary/25 bg-white px-3 py-2 text-navy focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                label={filter.label}
              />
            ) : filter.type === 'select' ? (
              <select
                className="w-full rounded-md border border-primary/25 bg-white px-3 py-2 text-navy focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                type={filter.type === 'number' ? 'number' : 'text'}
                min={filter.min}
                max={filter.max}
                value={filters[filter.name] ?? ''}
                onChange={(event) => {
                  setPage(1);
                  setFilters((current) => ({
                    ...current,
                    [filter.name]: event.target.value,
                  }));
                }}
              >
                {filter.options.map((option) => (
                  <option value={option.value} key={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                className="w-full rounded-md border border-primary/25 px-3 py-2 text-navy focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                value={filters[filter.name] ?? ''}
                onChange={(event) => {
                  setPage(1);
                  setFilters((current) => ({
                    ...current,
                    [filter.name]: event.target.value,
                  }));
                }}
              />
            )}
          </label>
        ))}
      </div>

      {progressError && (
        <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">
          {progressError}
        </p>
      )}
      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-red-800" role="alert">
          <p>{error}</p>
          <button
            className="mt-2 font-medium underline"
            type="button"
            onClick={() => setReloadKey((current) => current + 1)}
          >
            Reintentar
          </button>
        </div>
      )}
      {isLoading ? (
        <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
          Cargando…
        </p>
      ) : error ? null : items.length === 0 ? (
        <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
          {config.emptyMessage ?? 'No hay contenido publicado para estos criterios.'}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((item) => {
        const CardRenderer = config.cardRenderer;
        return CardRenderer ? (
          <CardRenderer
            key={item.id}
            item={item}
            config={config}
            progress={progressByGameId[item.id] ?? null}
          />
        ) : (
            <article
              className="flex flex-col rounded-xl border border-soft bg-white p-5 shadow-sm transition hover:border-gold hover:shadow-md"
              key={item.id}
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-gold">
                {item.category} · {item.vak}
              </p>
              <h2 className="mt-2 font-serif text-xl font-semibold text-navy">
                {item.title}
              </h2>
              <p className="mt-3 flex-1 leading-relaxed text-navy/75">
                {item.summary}
              </p>
              <Link
                className="mt-5 self-start font-medium text-primary underline underline-offset-4"
                to={`${config.publicPath}/${item.slug}`}
              >
                Leer técnica
              </Link>
            </article>
            );
          })}
        </div>
      )}
      {!isLoading && !error && meta.totalPages > 1 && (
        <nav
          className="mt-6 flex items-center justify-between text-sm text-navy"
          aria-label="Paginación"
        >
          <span>
            {meta.total} resultados · Página {meta.page} de {meta.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              className="rounded border border-primary/25 px-3 py-1.5 hover:bg-soft disabled:opacity-40"
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              Anterior
            </button>
            <button
              className="rounded border border-primary/25 px-3 py-1.5 hover:bg-soft disabled:opacity-40"
              type="button"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Siguiente
            </button>
          </div>
        </nav>
      )}
    </main>
  );
}

export default PublicContentListPage;
