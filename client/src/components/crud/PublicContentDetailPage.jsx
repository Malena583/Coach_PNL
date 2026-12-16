import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import http from '../../api/http.js';

function PublicContentDetailPage({ config }) {
  const BlocksRenderer = config.blocksRenderer;
  const DetailRenderer = config.detailRenderer;
  const RelatedContentRenderer = config.relatedContentRenderer;
  const { slug } = useParams();
  const [item, setItem] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setItem(null);
    setIsLoading(true);
    setError('');

    http
      .get(`${config.apiEndpoint}/${encodeURIComponent(slug)}`)
      .then(({ data }) => {
        if (active) setItem(data.data);
      })
      .catch((requestError) => {
        if (active && requestError.code !== 'ERR_CANCELED') {
          setError(
            requestError.response?.status === 404
              ? config.notFoundMessage ?? 'No encontramos contenido publicado con ese enlace.'
              : requestError.response?.data?.error?.message ??
                  'No se pudo cargar la técnica.',
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [config.apiEndpoint, config.notFoundMessage, slug]);

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        className="text-sm font-medium text-primary underline underline-offset-4"
        to={config.publicPath}
      >
        {config.backLabel ?? 'Volver a técnicas'}
      </Link>
      {isLoading ? (
        <p className="mt-8 rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
          Cargando…
        </p>
      ) : error ? (
        <p className="mt-8 rounded-xl border border-soft bg-white p-8 text-center text-navy/70" role="alert">
          {error}
        </p>
      ) : (
        DetailRenderer ? (
          <DetailRenderer item={item} config={config} />
        ) : <article className="mt-8">
          <header className="rounded-xl border border-soft bg-white p-6 shadow-sm sm:p-9">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-gold">
              {item.category} · {item.vak}
            </p>
            <h1 className="mt-3 font-serif text-3xl font-semibold leading-tight text-navy sm:text-4xl">
              {item.title}
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-navy/75">
              {item.summary}
            </p>
          </header>
          {BlocksRenderer ? (
            <BlocksRenderer blocks={item.blocks} />
          ) : (
            <div className="mt-5 space-y-5">
              {config.detailSections.map((section) => (
                <section
                  className="rounded-xl border border-soft bg-white p-6 shadow-sm sm:p-8"
                  key={section.key}
                >
                  <h2 className="font-serif text-2xl font-semibold text-navy">
                    {section.label}
                  </h2>
                  <p className="mt-4 whitespace-pre-line leading-relaxed text-navy/80">
                    {item[section.key]}
                  </p>
                </section>
              ))}
            </div>
          )}
          {RelatedContentRenderer && (
            <RelatedContentRenderer item={item} />
          )}
        </article>
      )}
    </main>
  );
}

export default PublicContentDetailPage;
