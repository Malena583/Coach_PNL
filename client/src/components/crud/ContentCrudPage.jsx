import { useCallback, useEffect, useRef, useState } from 'react';
import http from '../../api/http.js';
import CrudForm from './CrudForm.jsx';
import RemoteSelectField from './RemoteSelectField.jsx';
import Modal from '../ui/Modal.jsx';

function displayValue(key, value) {
  if (key === 'status') return value === 'PUBLISHED' ? 'Publicado' : 'Borrador';
  if (key === 'provider') {
    return {
      SPOTIFY: 'Spotify',
      YOUTUBE: 'YouTube',
      SOUNDCLOUD: 'SoundCloud',
      UPLOAD: 'Audio propio',
    }[value] ?? value;
  }
  if (key === 'kind') {
    return {
      INDIVIDUAL: 'Individual',
      PAIR: 'En pareja',
      GROUP: 'Grupal',
    }[value] ?? value;
  }
  if (key === 'type') {
    return {
      BOOK: 'Libro',
      ARTICLE: 'Artículo',
      MAGAZINE: 'Revista',
    }[value] ?? value;
  }
  if (value && typeof value === 'object') return value.title ?? '—';
  return value ?? '—';
}

function ContentCrudPage({ config }) {
  const AdditionalItemActions = config.itemActionsRenderer;
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({});
  const [selected, setSelected] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [isFormBusy, setIsFormBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const requestSequence = useRef(0);

  function closeForm() {
    setSelected(null);
    setIsCreating(false);
    setIsFormBusy(false);
  }

  const load = useCallback(async () => {
    const requestId = ++requestSequence.current;
    setIsLoading(true);
    setError('');
    try {
      const { data } = await http.get(`${config.apiEndpoint}/admin`, {
        params: { page, limit: meta.limit, q: search, ...filters },
      });
      if (requestId === requestSequence.current) {
        setItems(data.data);
        setMeta(data.meta);
      }
    } catch (requestError) {
      if (requestId === requestSequence.current && requestError.code !== 'ERR_CANCELED') {
        setError(
          requestError.response?.data?.error?.message ??
            'No se pudo cargar el contenido.',
        );
      }
    } finally {
      if (requestId === requestSequence.current) setIsLoading(false);
    }
  }, [config.apiEndpoint, filters, meta.limit, page, search]);

  useEffect(() => {
    const timer = window.setTimeout(load, 250);
    return () => {
      window.clearTimeout(timer);
      requestSequence.current += 1;
    };
  }, [load]);

  async function save(values) {
    setIsMutating(true);
    try {
      if (selected) {
        await http.patch(`${config.apiEndpoint}/admin/${selected.id}`, values);
        setNotice('Cambios guardados.');
      } else {
        await http.post(`${config.apiEndpoint}/admin`, values);
        setNotice('Contenido creado como borrador.');
      }
      closeForm();
      await load();
    } finally {
      setIsMutating(false);
    }
  }

  async function remove(item) {
    if (!window.confirm(`¿Eliminar «${item.title}»? Esta acción no se puede deshacer.`)) {
      return;
    }
    setIsMutating(true);
    setNotice('');
    try {
      await http.delete(`${config.apiEndpoint}/admin/${item.id}`);
      setNotice('Contenido eliminado.');
      await load();
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo eliminar el contenido.',
      );
    } finally {
      setIsMutating(false);
    }
  }

  async function togglePublication(item) {
    setIsMutating(true);
    setNotice('');
    try {
      const action = item.status === 'PUBLISHED' ? 'unpublish' : 'publish';
      await http.patch(`${config.apiEndpoint}/admin/${item.id}/${action}`);
      setNotice(
        action === 'publish' ? 'Contenido publicado.' : 'Contenido despublicado.',
      );
      await load();
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo cambiar el estado de publicación.',
      );
    } finally {
      setIsMutating(false);
    }
  }

  async function move(item, direction) {
    const currentIndex = items.findIndex((entry) => entry.id === item.id);
    const target = items[currentIndex + direction];
    if (!target) return;
    setIsMutating(true);
    setError('');
    try {
      await http.patch(`${config.apiEndpoint}/admin/order`, {
        items: [
          { id: item.id, order: target.order },
          { id: target.id, order: item.order },
        ],
      });
      await load();
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo cambiar el orden.',
      );
    } finally {
      setIsMutating(false);
    }
  }

  const filtersForAdmin = config.filters;
  const visibleItems = isLoading
    ? []
    : items;

  return (
    <section>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-gold">
            Administración
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy">
            {config.title}
          </h1>
        </div>
        <button
          className="rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-navy"
          type="button"
          onClick={() => {
            setNotice('');
            setSelected(null);
            setIsCreating(true);
          }}
        >
          Crear {config.title.toLowerCase().replace(/s$/, '')}
        </button>
      </div>

      <div className="mb-5 grid gap-3 rounded-xl border border-soft bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="sm:col-span-2">
          <span className="mb-1 block text-sm font-medium text-navy">Buscar</span>
          <input
            className="w-full rounded-md border border-primary/25 px-3 py-2 text-navy focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            type="search"
            value={search}
            placeholder={`Buscar ${config.title.toLowerCase()}…`}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </label>
        {filtersForAdmin.map((filter) => (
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
              />
            )}
          </label>
        ))}
      </div>

      {notice && (
        <p className="mb-4 rounded-md bg-soft p-3 text-sm text-primary" role="status">
          {notice}
        </p>
      )}
      {error && (
        <div
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-red-50 p-3 text-sm text-red-800"
          role="alert"
        >
          <span>{error}</span>
          <button className="font-medium underline" type="button" onClick={load}>
            Reintentar
          </button>
        </div>
      )}

      {isLoading ? (
        <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
          Cargando…
        </p>
      ) : visibleItems.length === 0 ? (
        <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
          No hay contenido para mostrar.
        </p>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-xl border border-soft bg-white md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-soft/70 text-navy">
                <tr>
                  {config.columns.map((column) => (
                    <th className="px-4 py-3 font-semibold" key={column.key}>
                      {column.label}
                    </th>
                  ))}
                  <th className="px-4 py-3 font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-soft">
                {visibleItems.map((item, index) => (
                  <tr key={item.id}>
                    {config.columns.map((column) => (
                      <td className="px-4 py-3 text-navy" key={column.key}>
                        {displayValue(column.key, item[column.key])}
                      </td>
                    ))}
                    <td className="px-4 py-3">
                      <ItemActions
                        item={item}
                        index={index}
                        itemCount={visibleItems.length}
                        isMutating={isMutating}
                        onEdit={() => {
                          setNotice('');
                          setSelected(item);
                        }}
                        onRemove={() => remove(item)}
                        onToggle={() => togglePublication(item)}
                        onMove={move}
                      />
                      {AdditionalItemActions && (
                        <div className="mt-1">
                          <AdditionalItemActions item={item} />
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-3 md:hidden">
            {visibleItems.map((item, index) => (
              <article
                className="rounded-xl border border-soft bg-white p-4 shadow-sm"
                key={item.id}
              >
                <h2 className="font-serif text-lg font-semibold text-navy">
                  {item.title}
                </h2>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  {config.columns
                    .filter((column) => column.key !== 'title')
                    .map((column) => (
                      <div key={column.key}>
                        <dt className="text-navy/60">{column.label}</dt>
                        <dd className="mt-0.5 font-medium text-navy">
                          {displayValue(column.key, item[column.key])}
                        </dd>
                      </div>
                    ))}
                </dl>
                <div className="mt-4 border-t border-soft pt-3">
                  <ItemActions
                    item={item}
                    index={index}
                    itemCount={visibleItems.length}
                    isMutating={isMutating}
                    onEdit={() => {
                      setNotice('');
                      setSelected(item);
                    }}
                    onRemove={() => remove(item)}
                    onToggle={() => togglePublication(item)}
                    onMove={move}
                  />
                  {AdditionalItemActions && (
                    <div className="mt-1">
                      <AdditionalItemActions item={item} />
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between text-sm text-navy">
            <span>
              {meta.total} resultados · Página {meta.page} de{' '}
              {Math.max(meta.totalPages, 1)}
            </span>
            <div className="flex gap-2">
              <button
                className="rounded border border-primary/25 px-3 py-1.5 hover:bg-soft disabled:opacity-40"
                type="button"
                disabled={page <= 1 || isMutating}
                onClick={() => setPage((current) => current - 1)}
              >
                Anterior
              </button>
              <button
                className="rounded border border-primary/25 px-3 py-1.5 hover:bg-soft disabled:opacity-40"
                type="button"
                disabled={page >= meta.totalPages || isMutating}
                onClick={() => setPage((current) => current + 1)}
              >
                Siguiente
              </button>
            </div>
          </div>
        </>
      )}

      {(isCreating || selected) && (
        <Modal
          title={
            selected
              ? `Editar ${selected.title}`
              : `Crear ${config.title.toLowerCase()}`
          }
          onClose={closeForm}
          closeDisabled={isMutating || isFormBusy}
          backdropCloseDisabled={isMutating || isFormBusy}
        >
          <CrudForm
            config={config}
            initialValue={selected}
            onSubmit={save}
            onCancel={closeForm}
            onBusyChange={setIsFormBusy}
          />
        </Modal>
      )}
    </section>
  );
}

function ItemActions({
  item,
  index,
  itemCount,
  isMutating,
  onEdit,
  onRemove,
  onToggle,
  onMove,
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        className="rounded px-2 py-1 font-medium text-primary hover:bg-soft disabled:opacity-40"
        type="button"
        disabled={isMutating}
        onClick={onEdit}
      >
        Editar
      </button>
      <button
        className="rounded px-2 py-1 font-medium text-primary hover:bg-soft disabled:opacity-40"
        type="button"
        disabled={isMutating}
        onClick={onToggle}
      >
        {item.status === 'PUBLISHED' ? 'Despublicar' : 'Publicar'}
      </button>
      <button
        className="rounded px-2 py-1 font-medium text-red-700 hover:bg-red-50 disabled:opacity-40"
        type="button"
        disabled={isMutating}
        onClick={onRemove}
      >
        Eliminar
      </button>
      <button
        className="rounded px-2 py-1 font-medium text-navy hover:bg-soft disabled:opacity-40"
        type="button"
        aria-label={`Subir ${item.title}`}
        disabled={isMutating || index === 0}
        onClick={() => onMove(item, -1)}
      >
        ↑
      </button>
      <button
        className="rounded px-2 py-1 font-medium text-navy hover:bg-soft disabled:opacity-40"
        type="button"
        aria-label={`Bajar ${item.title}`}
        disabled={isMutating || index === itemCount - 1}
        onClick={() => onMove(item, 1)}
      >
        ↓
      </button>
    </div>
  );
}

export default ContentCrudPage;
