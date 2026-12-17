import { Link } from 'react-router-dom';
import { routePaths } from '../../app/routeConfig.js';
import { gameKindLabels } from './gameLabels.js';

function TechniqueGames({ item }) {
  if (!item.games?.length) return null;

  return (
    <section className="mt-6 rounded-xl border border-soft bg-white p-6 shadow-sm sm:p-8">
      <h2 className="font-serif text-2xl font-semibold text-navy">
        Juegos relacionados
      </h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {item.games.map((game) => (
          <li key={game.id}>
            <Link
              className="block rounded-lg border border-soft p-4 hover:border-gold hover:bg-soft/40"
              to={`${routePaths.publicGames}/${game.slug}`}
            >
              <span className="text-xs font-semibold uppercase tracking-wide text-gold">
                {gameKindLabels[game.kind]}
              </span>
              <span className="mt-1 block font-medium text-primary underline">
                {game.title}
              </span>
              <span className="mt-1 block text-sm text-navy/70">
                {game.objective}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default TechniqueGames;
