import { Link } from 'react-router-dom';
import { routePaths } from '../../app/routeConfig.js';
import { gameKindLabels } from './gameLabels.js';

function GameCard({ item, progress }) {
  return (
    <article className="flex flex-col rounded-xl border border-soft bg-white p-5 shadow-sm transition hover:border-gold hover:shadow-md">
      <p className="text-xs font-semibold uppercase tracking-wide text-gold">
        {gameKindLabels[item.kind]}
        {item.durationMinutes ? ` · ${item.durationMinutes} min` : ''}
      </p>
      <h2 className="mt-2 font-serif text-xl font-semibold text-navy">
        {item.title}
      </h2>
      <p className="mt-3 flex-1 leading-relaxed text-navy/75">{item.objective}</p>
      {progress?.timesCompleted > 0 && (
        <p className="mt-4 self-start rounded-full bg-soft px-3 py-1 text-sm font-medium text-primary">
          Completado
        </p>
      )}
      <Link
        className="mt-5 self-start font-medium text-primary underline underline-offset-4"
        to={`${routePaths.publicGames}/${item.slug}`}
      >
        Ver juego
      </Link>
    </article>
  );
}

export default GameCard;
