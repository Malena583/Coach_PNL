import { Link } from 'react-router-dom';
import { routePaths } from '../../app/routeConfig.js';
import MusicPlayer from './MusicPlayer.jsx';

function MusicTrackCard({ item, config }) {
  return (
    <article className="flex flex-col gap-4 rounded-xl border border-soft bg-white p-5 shadow-sm">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wide text-gold">
          {item.category?.title ?? 'Música'}
        </p>
        <h2 className="mt-2 font-serif text-xl font-semibold text-navy">
          {item.title}
        </h2>
        <p className="mt-1 text-sm text-navy/70">{item.author}</p>
      </header>
      <MusicPlayer
        provider={item.provider}
        embedUrl={item.embedUrl}
        title={item.title}
      />
      {item.techniques?.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-navy">Técnicas relacionadas</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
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
        </div>
      )}
      <Link
        className="self-start font-medium text-primary underline underline-offset-4"
        to={`${config.publicPath}/${item.slug}`}
      >
        Ver recurso
      </Link>
    </article>
  );
}

export default MusicTrackCard;
