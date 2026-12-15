import { Link } from 'react-router-dom';
import { routePaths } from '../../app/routeConfig.js';
import MusicPlayer from './MusicPlayer.jsx';

function MusicTrackDetail({ item }) {
  return (
    <article className="mt-8 rounded-xl border border-soft bg-white p-6 shadow-sm sm:p-9">
      <p className="mt-6 text-sm font-semibold uppercase tracking-[0.16em] text-gold">
        {item.category?.title ?? 'Música'}
      </p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
        {item.title}
      </h1>
      <p className="mt-2 text-navy/70">{item.author}</p>
      <div className="mt-6">
        <MusicPlayer
          provider={item.provider}
          embedUrl={item.embedUrl}
          title={item.title}
        />
      </div>
      {item.techniques?.length > 0 && (
        <section className="mt-6">
          <h2 className="font-serif text-xl font-semibold text-navy">
            Técnicas relacionadas
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {item.techniques.map((technique) => (
              <li key={technique.id}>
                <Link
                  className="rounded-full bg-soft px-3 py-1 text-sm text-primary underline"
                  to={`${routePaths.publicTechniques}/${technique.slug}`}
                >
                  {technique.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

export default MusicTrackDetail;
