import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import http from '../../api/http.js';
import { routePaths } from '../../app/routeConfig.js';
import { useAuth } from '../../context/useAuth.js';
import {
  isGuidedGameFinished,
  transitionGuidedStep,
} from './guidedGameState.js';
import { gameKindLabels } from './gameLabels.js';
import {
  clearGameRun,
  isGameRunId,
  readGameRun,
  writeGameRun,
} from './gameRunStorage.js';

function formatGroupSize(item) {
  if (item.kind === 'INDIVIDUAL') return '1 persona';
  if (item.kind === 'PAIR') return '2 personas';
  if (item.groupSizeMin && item.groupSizeMax) {
    return `${item.groupSizeMin}–${item.groupSizeMax} personas`;
  }
  if (item.groupSizeMin) return `Desde ${item.groupSizeMin} personas`;
  if (item.groupSizeMax) return `Hasta ${item.groupSizeMax} personas`;
  return 'Flexible';
}

function GameDetail({ item }) {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [runState, setRunState] = useState(() =>
    readGameRun(item.id, item.steps.length),
  );
  const [isGuided, setIsGuided] = useState(() =>
    Boolean(readGameRun(item.id, item.steps.length)),
  );
  const [isFinished, setIsFinished] = useState(false);
  const [guestRunId, setGuestRunId] = useState(null);
  const [isCompleting, setIsCompleting] = useState(false);
  const [progress, setProgress] = useState(null);
  const [progressLoading, setProgressLoading] = useState(user?.role === 'CLIENT');
  const [progressError, setProgressError] = useState('');
  const [notice, setNotice] = useState('');
  const [notes, setNotes] = useState('');
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [isDeletingProgress, setIsDeletingProgress] = useState(false);

  const pendingCompletion = location.state?.pendingGameCompletion;
  const hasPendingCompletion =
    pendingCompletion?.gameId === item.id &&
    isGameRunId(pendingCompletion?.runId);

  useEffect(() => {
    if (user?.role !== 'CLIENT') {
      setProgress(null);
      setNotes('');
      setProgressLoading(false);
      return undefined;
    }
    if (hasPendingCompletion) return undefined;

    let active = true;
    setProgressLoading(true);
    setProgressError('');
    http
      .get(`/games/me/progress/${item.id}`)
      .then(({ data }) => {
        if (!active) return;
        setProgress(data.data);
        setNotes(data.data?.notes ?? '');
      })
      .catch((requestError) => {
        if (active && requestError.code !== 'ERR_CANCELED') {
          setProgressError(
            requestError.response?.data?.error?.message ??
              'No se pudo cargar tu progreso guardado.',
          );
        }
      })
      .finally(() => {
        if (active) setProgressLoading(false);
      });

    return () => {
      active = false;
    };
  }, [hasPendingCompletion, item.id, user?.id, user?.role]);

  useEffect(() => {
    if (user?.role !== 'CLIENT' || !hasPendingCompletion) return undefined;

    let active = true;
    setIsCompleting(true);
    setProgressError('');
    http
      .post(`/games/me/progress/${item.id}/complete`, {
        runId: pendingCompletion.runId,
      })
      .then(({ data }) => {
        if (!active) return;
        setProgress(data.data);
        setNotes(data.data.notes ?? '');
        setIsFinished(true);
        setIsGuided(false);
        setRunState(null);
        clearGameRun(item.id);
        setIsCompleting(false);
        navigate(location.pathname, { replace: true, state: null });
      })
      .catch((requestError) => {
        if (active) {
          const retryRun = {
            runId: pendingCompletion.runId,
            stepIndex: item.steps.length,
          };
          writeGameRun(item.id, retryRun);
          setRunState(retryRun);
          setIsGuided(true);
          setProgressError(
            requestError.response?.data?.error?.message ??
              'No se pudo guardar la finalización. Puedes volver a intentarlo.',
          );
        }
      })
      .finally(() => {
        if (active) setIsCompleting(false);
      });

    return () => {
      active = false;
    };
  }, [
    hasPendingCompletion,
    item.id,
    location.pathname,
    navigate,
    pendingCompletion?.runId,
    item.steps.length,
    user?.role,
  ]);

  function startGame() {
    const newRun = {
      runId: globalThis.crypto.randomUUID(),
      stepIndex: 0,
    };
    writeGameRun(item.id, newRun);
    setRunState(newRun);
    setIsGuided(true);
    setIsFinished(false);
    setGuestRunId(null);
    setNotice('');
    setProgressError('');
  }

  function moveStep(direction) {
    if (!runState) return;
    const nextRun = {
      ...runState,
      stepIndex: transitionGuidedStep(
        runState.stepIndex,
        item.steps.length,
        direction,
      ),
    };
    writeGameRun(item.id, nextRun);
    setRunState(nextRun);
  }

  async function finishGame() {
    if (!runState || isCompleting) return;
    setIsCompleting(true);
    setProgressError('');
    setNotice('');
    try {
      if (user?.role === 'CLIENT') {
        const { data } = await http.post(
          `/games/me/progress/${item.id}/complete`,
          { runId: runState.runId },
        );
        setProgress(data.data);
        setNotes(data.data.notes ?? '');
      } else if (!user) {
        setGuestRunId(runState.runId);
      }

      clearGameRun(item.id);
      setRunState(null);
      setIsGuided(false);
      setIsFinished(true);
    } catch (requestError) {
      setProgressError(
        requestError.response?.data?.error?.message ??
          'No se pudo guardar la finalización. Puedes volver a intentarlo.',
      );
    } finally {
      setIsCompleting(false);
    }
  }

  async function saveNotes(event) {
    event.preventDefault();
    setIsSavingNotes(true);
    setProgressError('');
    setNotice('');
    try {
      const { data } = await http.put(
        `/games/me/progress/${item.id}/notes`,
        { notes },
      );
      setProgress(data.data);
      setNotes(data.data.notes ?? '');
      setNotice('Notas guardadas.');
    } catch (requestError) {
      setProgressError(
        requestError.response?.data?.error?.message ??
          'No se pudieron guardar tus notas.',
      );
    } finally {
      setIsSavingNotes(false);
    }
  }

  async function deleteProgress() {
    if (
      !window.confirm(
        '¿Borrar tus notas y todo el progreso guardado de este juego?',
      )
    ) {
      return;
    }

    setIsDeletingProgress(true);
    setProgressError('');
    setNotice('');
    try {
      await http.delete(`/games/me/progress/${item.id}`);
      setProgress(null);
      setNotes('');
      setNotice('Se borraron tus notas y progreso de este juego.');
    } catch (requestError) {
      setProgressError(
        requestError.response?.data?.error?.message ??
          'No se pudo borrar tu progreso.',
      );
    } finally {
      setIsDeletingProgress(false);
    }
  }

  const isOnClosingQuestions =
    runState && isGuidedGameFinished(runState.stepIndex, item.steps.length);
  const activeStep = runState && !isOnClosingQuestions
    ? item.steps[runState.stepIndex]
    : null;

  return (
    <article className="mt-8 space-y-5">
      <header className="rounded-xl border border-soft bg-white p-6 shadow-sm sm:p-9">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-gold">
          {gameKindLabels[item.kind]}
        </p>
        <h1 className="mt-3 font-serif text-3xl font-semibold leading-tight text-navy sm:text-4xl">
          {item.title}
        </h1>
        <p className="mt-5 whitespace-pre-line text-lg leading-relaxed text-navy/75">
          {item.objective}
        </p>
        <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-navy/70">
          <div>
            <dt className="inline font-medium text-navy">Duración: </dt>
            <dd className="inline">
              {item.durationMinutes
                ? `${item.durationMinutes} minutos`
                : 'Sin duración estimada'}
            </dd>
          </div>
          <div>
            <dt className="inline font-medium text-navy">Tamaño del grupo: </dt>
            <dd className="inline">{formatGroupSize(item)}</dd>
          </div>
        </dl>
        {item.materials.length > 0 ? (
          <section className="mt-5">
            <h2 className="font-serif text-xl font-semibold text-navy">
              Materiales
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-navy/75">
              {item.materials.map((material, index) => (
                <li key={`${index}-${material}`}>{material}</li>
              ))}
            </ul>
          </section>
        ) : (
          <p className="mt-5 text-sm text-navy/70">No se requieren materiales.</p>
        )}
        {item.techniques?.length > 0 && (
          <section className="mt-5">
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
        {user?.role === 'CLIENT' && (
          <p className="mt-5 font-medium text-primary" aria-live="polite">
            {progressLoading
              ? 'Cargando tu progreso…'
              : `Completado ${progress?.timesCompleted ?? 0} veces`}
          </p>
        )}
      </header>

      {progressError && (
        <p className="rounded-lg bg-red-50 p-4 text-sm text-red-800" role="alert">
          {progressError}
        </p>
      )}
      {notice && (
        <p className="rounded-lg bg-soft p-4 text-sm text-primary" role="status">
          {notice}
        </p>
      )}

      {!isGuided && !isFinished && (
        <section className="rounded-xl border border-soft bg-white p-6 shadow-sm">
          <button
            className="rounded-md bg-primary px-5 py-3 font-medium text-white hover:bg-navy"
            type="button"
            onClick={startGame}
          >
            Comenzar
          </button>
        </section>
      )}

      {isGuided && runState && (
        <section
          className="rounded-xl border border-soft bg-white p-6 shadow-sm sm:p-8"
          aria-live="polite"
          aria-atomic="true"
        >
          <p className="text-sm font-semibold text-gold">
            {isOnClosingQuestions
              ? 'Preguntas de cierre'
              : `Paso ${runState.stepIndex + 1} de ${item.steps.length}`}
          </p>
          {activeStep ? (
            <div className="mt-3">
              {activeStep.title && (
                <h2 className="font-serif text-2xl font-semibold text-navy">
                  {activeStep.title}
                </h2>
              )}
              <p className="mt-3 whitespace-pre-line leading-relaxed text-navy/80">
                {activeStep.instruction}
              </p>
              {activeStep.suggestedMinutes && (
                <p className="mt-4 text-sm text-navy/65">
                  Duración sugerida: {activeStep.suggestedMinutes} minutos.
                </p>
              )}
            </div>
          ) : (
            <div className="mt-3">
              <h2 className="font-serif text-2xl font-semibold text-navy">
                Reflexiona sobre la experiencia
              </h2>
              {item.closingQuestions.length > 0 ? (
                <ol className="mt-4 list-decimal space-y-3 pl-5 text-navy/80">
                  {item.closingQuestions.map((question, index) => (
                    <li key={`${index}-${question}`}>{question}</li>
                  ))}
                </ol>
              ) : (
                <p className="mt-3 text-navy/75">
                  Tómate un momento para integrar la experiencia.
                </p>
              )}
            </div>
          )}
          <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-soft pt-4">
            <button
              className="rounded-md border border-primary/30 px-4 py-2 font-medium text-navy hover:bg-soft disabled:opacity-40"
              type="button"
              disabled={runState.stepIndex === 0 || isCompleting}
              onClick={() => moveStep('PREVIOUS')}
            >
              Anterior
            </button>
            {isOnClosingQuestions ? (
              <button
                className="rounded-md bg-primary px-4 py-2 font-medium text-white hover:bg-navy disabled:opacity-50"
                type="button"
                disabled={isCompleting}
                onClick={finishGame}
              >
                {isCompleting ? 'Guardando…' : 'Finalizar juego'}
              </button>
            ) : (
              <button
                className="rounded-md bg-primary px-4 py-2 font-medium text-white hover:bg-navy"
                type="button"
                onClick={() => moveStep('NEXT')}
              >
                Siguiente
              </button>
            )}
          </div>
        </section>
      )}

      {isFinished && (
        <section className="rounded-xl border border-soft bg-white p-6 shadow-sm">
          <h2 className="font-serif text-2xl font-semibold text-navy">
            Juego terminado
          </h2>
          {!user && guestRunId && (
            <p className="mt-3 text-navy/75">
              Inicia sesión si quieres guardar este progreso. También puedes
              continuar como visitante.
            </p>
          )}
          {!user && guestRunId && (
            <Link
              className="mt-4 inline-block rounded-md bg-primary px-4 py-2 font-medium text-white hover:bg-navy"
              to="/login"
              state={{
                pendingGameCompletion: {
                  gameId: item.id,
                  slug: item.slug,
                  runId: guestRunId,
                },
              }}
            >
              Iniciar sesión para guardar progreso
            </Link>
          )}
          <button
            className="mt-4 block rounded-md border border-primary/30 px-4 py-2 font-medium text-navy hover:bg-soft"
            type="button"
            onClick={startGame}
          >
            Jugar otra vez
          </button>
        </section>
      )}

      {user?.role === 'CLIENT' && (
        <section className="rounded-xl border border-soft bg-white p-6 shadow-sm">
          <h2 className="font-serif text-2xl font-semibold text-navy">
            Mis notas privadas
          </h2>
          <form className="mt-4 space-y-3" onSubmit={saveNotes}>
            <label className="block text-sm font-medium text-navy" htmlFor="game-notes">
              Notas sobre este juego
            </label>
            <textarea
              className="w-full rounded-md border border-primary/25 bg-white px-3 py-2 text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              id="game-notes"
              rows={5}
              maxLength={2000}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
            <button
              className="rounded-md bg-primary px-4 py-2 font-medium text-white hover:bg-navy disabled:opacity-50"
              type="submit"
              disabled={isSavingNotes || progressLoading}
            >
              {isSavingNotes ? 'Guardando…' : 'Guardar notas'}
            </button>
          </form>
          <button
            className="mt-4 rounded-md border border-red-200 px-4 py-2 font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
            type="button"
            disabled={isDeletingProgress || progressLoading}
            onClick={deleteProgress}
          >
            {isDeletingProgress
              ? 'Borrando…'
              : 'Borrar mis notas y progreso'}
          </button>
        </section>
      )}
    </article>
  );
}

export default GameDetail;
