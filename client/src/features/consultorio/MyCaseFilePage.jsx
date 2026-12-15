import { useEffect, useMemo, useState } from 'react';
import * as yup from 'yup';
import http from '../../api/http.js';
import CaseFileSectionForm from './CaseFileSectionForm.jsx';
import {
  clientDraftSchema,
  consentAcceptanceSchema,
  demographicsSchema,
  demandSchema,
  emptySections,
  historySchema,
} from './caseFileSchema.js';

const editableSections = [
  { key: 'demographics', label: 'Mis datos' },
  { key: 'demand', label: 'Demanda y objetivo' },
  { key: 'history', label: 'Historia' },
];

function createEmptyDraft() {
  return {
    demographics: {
      name: '',
      birthDate: '',
      contact: '',
      occupation: '',
      startDate: '',
      referredBy: '',
      guardianName: '',
      guardianConsent: false,
      frequency: '',
      sessionDuration: '',
      fee: '',
      currency: 'ARS',
    },
    demand: JSON.parse(JSON.stringify(emptySections.demand)),
    history: JSON.parse(JSON.stringify(emptySections.history)),
  };
}

function draftFromCaseFile(caseFile) {
  const empty = createEmptyDraft();
  if (!caseFile) return empty;
  const declared = caseFile.declared;
  return {
    demographics: {
      ...empty.demographics,
      ...declared,
      guardianName: declared.guardianName ?? '',
      guardianConsent: declared.guardianConsent ?? false,
      sessionDuration: declared.sessionDuration ?? '',
      fee: declared.fee ?? '',
      currency: declared.currency ?? 'ARS',
    },
    demand: {
      ...empty.demand,
      ...declared.demand,
      checks: {
        ...empty.demand.checks,
        ...declared.demand?.checks,
      },
    },
    history: {
      ...empty.history,
      ...declared.history,
    },
  };
}

function draftPayload(draft) {
  return {
    ...draft.demographics,
    demand: draft.demand,
    history: draft.history,
  };
}

function getErrorMessage(error, fallback) {
  return error.response?.data?.error?.message ?? fallback;
}

function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? ''
    : date.toLocaleString('es-AR');
}

function mapValidationErrors(error) {
  const issues = error.inner.length ? error.inner : [error];
  return issues.reduce((result, issue) => {
    if (issue.path) result[issue.path] = issue.message;
    return result;
  }, {});
}

function MyCaseFilePage() {
  const [caseFile, setCaseFile] = useState(null);
  const [draft, setDraft] = useState(createEmptyDraft);
  const [baseline, setBaseline] = useState(createEmptyDraft);
  const [privacyPolicy, setPrivacyPolicy] = useState(null);
  const [erasureRequest, setErasureRequest] = useState(null);
  const [activeSection, setActiveSection] = useState('demographics');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isAccepting, setIsAccepting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRevoking, setIsRevoking] = useState(false);
  const [isRequestingErasure, setIsRequestingErasure] = useState(false);
  const [isRefreshingErasure, setIsRefreshingErasure] = useState(false);

  useEffect(() => {
    let active = true;
    const caseFileRequest = http.get('/consultorio/me').catch((requestError) => {
      if (requestError.response?.data?.error?.code === 'CASEFILE_NOT_FOUND') {
        return null;
      }
      throw requestError;
    });
    const policyRequest = http
      .get('/consultorio/policies/active')
      .catch((requestError) => {
        if (
          requestError.response?.data?.error?.code ===
          'PRIVACY_POLICY_NOT_CONFIGURED'
        ) {
          return null;
        }
        throw requestError;
      });

    Promise.all([
      caseFileRequest,
      policyRequest,
      http.get('/consultorio/me/erasure-request'),
    ])
      .then(([caseFileResponse, policyResponse, erasureResponse]) => {
        if (!active) return;
        const loadedCaseFile = caseFileResponse?.data.data ?? null;
        const loadedDraft = draftFromCaseFile(loadedCaseFile);
        setCaseFile(loadedCaseFile);
        setDraft(loadedDraft);
        setBaseline(loadedDraft);
        setPrivacyPolicy(policyResponse?.data.data ?? null);
        setErasureRequest(erasureResponse.data.data.request);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            getErrorMessage(
              requestError,
              'No se pudo cargar tu ficha. Inténtalo nuevamente.',
            ),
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

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(baseline),
    [baseline, draft],
  );
  const consentIsCurrent = caseFile?.consent?.isCurrent === true;
  const latestConsent = caseFile?.consent?.latest;
  const isArchived = caseFile?.status === 'ARCHIVED';
  const isActive = caseFile?.status === 'ACTIVE';
  const erasurePending = erasureRequest?.status === 'PENDING';
  const erasureResolved = erasureRequest?.status === 'RESOLVED';
  const isReadOnly = isArchived || isActive || erasurePending || erasureResolved;

  useEffect(() => {
    if (!isDirty) return undefined;
    function warnBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, [isDirty]);

  async function persistDraft({ showNotice = true } = {}) {
    setErrors({});
    setError('');
    setIsSaving(true);
    try {
      const validated = await clientDraftSchema.validate(draftPayload(draft), {
        abortEarly: false,
        stripUnknown: true,
      });
      const { data } = await http.put('/consultorio/me', validated);
      const savedDraft = draftFromCaseFile(data.data);
      setCaseFile(data.data);
      setDraft(savedDraft);
      setBaseline(savedDraft);
      if (showNotice) setNotice('Borrador guardado.');
      return data.data;
    } catch (saveError) {
      if (saveError instanceof yup.ValidationError) {
        setErrors(mapValidationErrors(saveError));
      } else {
        setError(
          getErrorMessage(saveError, 'No se pudo guardar el borrador.'),
        );
      }
      return null;
    } finally {
      setIsSaving(false);
    }
  }

  async function saveDraft(event) {
    event.preventDefault();
    setNotice('');
    await persistDraft();
  }

  async function acceptPrivacyPolicy(event) {
    if (!event.target.checked || !privacyPolicy || isAccepting) return;
    setError('');
    setNotice('');
    setIsAccepting(true);
    try {
      const { data: activeResponse } = await http.get(
        '/consultorio/policies/active',
      );
      if (activeResponse.data.version !== privacyPolicy.version) {
        setPrivacyPolicy(activeResponse.data);
        setError(
          'La política cambió. Lee la nueva versión antes de aceptarla.',
        );
        return;
      }

      if (
        !caseFile ||
        (isDirty && !isReadOnly) ||
        caseFile?.status === 'SUBMITTED'
      ) {
        const saved = await persistDraft({ showNotice: false });
        if (!saved) return;
      }

      const acceptedInput = await consentAcceptanceSchema.validate({
        accepted: true,
      });
      const { data } = await http.post(
        '/consultorio/me/consent',
        acceptedInput,
      );
      setCaseFile(data.data);
      if (data.data.consent.latest?.policy) {
        setPrivacyPolicy(data.data.consent.latest.policy);
      }
      setNotice('Consentimiento registrado para la versión vigente.');
    } catch (acceptError) {
      setError(
        getErrorMessage(
          acceptError,
          'No se pudo registrar el consentimiento.',
        ),
      );
    } finally {
      setIsAccepting(false);
    }
  }

  async function submitToCoach(event) {
    event.preventDefault();
    setErrors({});
    setError('');
    setNotice('');
    if (!consentIsCurrent) {
      setError('Lee y acepta la política vigente antes de enviar la ficha.');
      return;
    }
    setIsSubmitting(true);
    try {
      await demographicsSchema.validate(draft.demographics, {
        abortEarly: false,
        stripUnknown: true,
      });
      await demandSchema.validate(draft.demand, {
        abortEarly: false,
        stripUnknown: true,
      });
      await historySchema.validate(draft.history, {
        abortEarly: false,
        stripUnknown: true,
      });

      if (isDirty || !caseFile) {
        const saved = await persistDraft({ showNotice: false });
        if (!saved) return;
      }
      const { data } = await http.post('/consultorio/me/submit');
      setCaseFile(data.data);
      const savedDraft = draftFromCaseFile(data.data);
      setDraft(savedDraft);
      setBaseline(savedDraft);
      setNotice('Ficha enviada a tu coach.');
    } catch (submitError) {
      if (submitError instanceof yup.ValidationError) {
        setErrors(mapValidationErrors(submitError));
      } else {
        setError(getErrorMessage(submitError, 'No se pudo enviar la ficha.'));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function revokeConsent() {
    if (
      !window.confirm(
        'Al revocar el consentimiento se detendrá el tratamiento y la ficha quedará archivada. ¿Deseas continuar?',
      )
    ) {
      return;
    }
    setIsRevoking(true);
    setError('');
    setNotice('');
    try {
      const { data } = await http.post('/consultorio/me/revoke');
      setCaseFile(data.data);
      setNotice('Consentimiento revocado; la ficha quedó archivada.');
    } catch (revokeError) {
      setError(getErrorMessage(revokeError, 'No se pudo revocar el consentimiento.'));
    } finally {
      setIsRevoking(false);
    }
  }

  async function requestErasure() {
    if (
      !window.confirm(
        'La solicitud se enviará al ADMIN para su revisión. La ficha no se elimina hasta que el ADMIN la resuelva. ¿Solicitar supresión?',
      )
    ) {
      return;
    }
    setIsRequestingErasure(true);
    setError('');
    setNotice('');
    try {
      const { data } = await http.post(
        '/consultorio/me/erasure-request',
      );
      setErasureRequest(data.data);
      setNotice('Solicitud de supresión registrada.');
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError,
          'No se pudo registrar la solicitud de supresión.',
        ),
      );
    } finally {
      setIsRequestingErasure(false);
    }
  }

  async function refreshErasureStatus() {
    setIsRefreshingErasure(true);
    setError('');
    try {
      const { data } = await http.get(
        '/consultorio/me/erasure-request',
      );
      const request = data.data.request;
      setErasureRequest(request);
      if (request?.status === 'RESOLVED') {
        setCaseFile(null);
        const emptyDraft = createEmptyDraft();
        setDraft(emptyDraft);
        setBaseline(emptyDraft);
      }
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError,
          'No se pudo actualizar el estado de la solicitud.',
        ),
      );
    } finally {
      setIsRefreshingErasure(false);
    }
  }

  function updateSection(nextValue) {
    setDraft((current) => ({ ...current, [activeSection]: nextValue }));
    setNotice('');
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
          Cargando tu ficha…
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="mb-6">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-gold">
          Área privada
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy">
          Mi ficha
        </h1>
        <p className="mt-2 text-sm text-navy/70">
          Solo tú y tu coach pueden gestionar esta información.
        </p>
      </header>

      {notice && (
        <p className="mb-4 rounded-md bg-soft p-3 text-sm text-primary" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}

      {erasureRequest && (
        <section
          className="mb-5 rounded-xl border border-soft bg-white p-4 shadow-sm"
          aria-live="polite"
        >
          <h2 className="font-medium text-navy">Solicitud de supresión</h2>
          <p className="mt-1 text-sm text-navy/75">
            Estado: <strong>{erasureRequest.status === 'PENDING' ? 'Pendiente' : 'Resuelta'}</strong>
            {' · Solicitada el '}
            {formatDateTime(erasureRequest.requestedAt)}
            {erasureRequest.resolvedAt &&
              ` · Resuelta el ${formatDateTime(erasureRequest.resolvedAt)}`}
          </p>
          {erasureRequest.status === 'PENDING' && (
            <>
              <p className="mt-2 text-sm text-navy/70">
                La ficha se eliminará cuando el ADMIN resuelva la solicitud.
              </p>
              <button
                className="mt-2 text-sm font-medium text-primary underline disabled:opacity-60"
                type="button"
                disabled={isRefreshingErasure}
                onClick={refreshErasureStatus}
              >
                {isRefreshingErasure ? 'Actualizando…' : 'Actualizar estado'}
              </button>
            </>
          )}
        </section>
      )}

      {erasureResolved ? (
        <section className="rounded-xl border border-soft bg-white p-6 shadow-sm">
          <h2 className="font-serif text-xl font-semibold text-navy">
            Supresión completada
          </h2>
          <p className="mt-2 text-sm text-navy/75">
            El ADMIN eliminó la ficha y sus datos. Se conserva únicamente el estado y las fechas de la solicitud.
          </p>
        </section>
      ) : (
        <>
          <section className="mb-5 rounded-xl border border-soft bg-white p-5 shadow-sm sm:p-6">
            <h2 className="font-serif text-xl font-semibold text-navy">
              Consentimiento de privacidad
            </h2>
            {privacyPolicy ? (
              <>
                <p className="mt-1 text-sm text-navy/70">
                  Política vigente · versión {privacyPolicy.version}
                </p>
                <div className="mt-4 max-h-80 overflow-y-auto whitespace-pre-wrap rounded-lg bg-ivory p-4 text-sm leading-6 text-navy">
                  {privacyPolicy.text}
                </div>
                <label className="mt-4 flex items-start gap-3 text-sm text-navy">
                  <input
                    className="mt-1 accent-primary"
                    type="checkbox"
                    required={!consentIsCurrent}
                    checked={consentIsCurrent}
                    disabled={
                      consentIsCurrent ||
                      isAccepting ||
                      isArchived ||
                      erasurePending
                    }
                    onChange={acceptPrivacyPolicy}
                  />
                  <span>
                    {consentIsCurrent
                      ? `Aceptaste esta política${latestConsent?.acceptedAt ? ` el ${formatDateTime(latestConsent.acceptedAt)}` : ''}.`
                      : 'Leí y acepto la política de privacidad vigente.'}
                  </span>
                </label>
                {!consentIsCurrent && (
                  <p className="mt-2 text-xs text-navy/65">
                    Se requiere un consentimiento vigente para enviar la ficha.
                  </p>
                )}
              </>
            ) : (
              <p className="mt-2 text-sm text-amber-900" role="status">
                Todavía no hay una política vigente. No podrás enviar la ficha hasta que esté disponible.
              </p>
            )}
          </section>

          <section className="rounded-xl border border-soft bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-semibold text-navy">
                  Datos de mi ficha
                </h2>
                {caseFile && (
                  <p className="mt-1 text-sm text-navy/70">
                    Estado: {{
                      DRAFT: 'Borrador',
                      SUBMITTED: 'Enviada',
                      ACTIVE: 'Activa',
                      ARCHIVED: 'Archivada',
                    }[caseFile.status] ?? caseFile.status}
                  </p>
                )}
              </div>
              {isDirty && !isReadOnly && (
                <span className="rounded-full bg-amber-50 px-3 py-1 text-sm text-amber-900" role="status">
                  Cambios sin guardar
                </span>
              )}
            </div>

            {isReadOnly && !isArchived && !erasurePending && (
              <p className="mb-4 rounded-md bg-soft p-3 text-sm text-primary" role="status">
                La ficha está activa y solo puede editarla el coach.
              </p>
            )}
            {isArchived && (
              <p className="mb-4 rounded-md bg-soft p-3 text-sm text-primary" role="status">
                La ficha fue archivada al revocar el consentimiento.
              </p>
            )}

            <nav
              className="mb-5 flex gap-2 overflow-x-auto border-b border-soft pb-2"
              aria-label="Secciones de mi ficha"
            >
              {editableSections.map(({ key, label }) => (
                <button
                  className={`shrink-0 rounded-md px-3 py-2 text-sm font-medium ${
                    activeSection === key
                      ? 'bg-primary text-white'
                      : 'text-navy hover:bg-soft'
                  }`}
                  type="button"
                  key={key}
                  aria-current={activeSection === key ? 'page' : undefined}
                  onClick={() => setActiveSection(key)}
                >
                  {label}
                </button>
              ))}
            </nav>

            <form
              className="space-y-5"
              noValidate
              onSubmit={saveDraft}
            >
              <CaseFileSectionForm
                section={activeSection}
                value={draft[activeSection]}
                onChange={updateSection}
                errors={errors}
                clients={[]}
                techniques={[]}
                showConsent={false}
                clientMode
                readOnly={isReadOnly}
              />
              {Object.keys(errors).length > 0 && (
                <p className="rounded-md bg-red-50 p-3 text-sm text-red-800" role="alert">
                  Revisa los campos indicados antes de continuar.
                </p>
              )}
              <div className="flex flex-col-reverse justify-end gap-3 border-t border-soft pt-4 sm:flex-row">
                <button
                  className="rounded-md border border-primary/30 px-4 py-2 text-sm font-medium text-navy hover:bg-soft disabled:opacity-60"
                  type="button"
                  disabled={isSaving || isReadOnly || !isDirty}
                  onClick={() => {
                    setDraft(baseline);
                    setErrors({});
                  }}
                >
                  Descartar cambios
                </button>
                <button
                  className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-navy disabled:opacity-60"
                  type="submit"
                  disabled={isSaving || isReadOnly || !isDirty}
                >
                  {isSaving ? 'Guardando…' : 'Guardar borrador'}
                </button>
                <button
                  className="rounded-md border border-gold bg-gold px-4 py-2 text-sm font-medium text-navy hover:brightness-95 disabled:opacity-60"
                  type="button"
                  disabled={
                    isSubmitting ||
                    isSaving ||
                    isReadOnly ||
                    !consentIsCurrent ||
                    (caseFile?.status === 'SUBMITTED' && !isDirty)
                  }
                  onClick={submitToCoach}
                >
                  {isSubmitting ? 'Enviando…' : 'Enviar a mi coach'}
                </button>
              </div>
            </form>

            <div className="mt-6 flex flex-col gap-3 border-t border-soft pt-5 sm:flex-row">
              {latestConsent?.eventType === 'ACCEPTED' && !isArchived && (
                <button
                  className="rounded-md border border-red-200 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                  type="button"
                  disabled={isRevoking || erasurePending}
                  onClick={revokeConsent}
                >
                  {isRevoking ? 'Revocando…' : 'Revocar consentimiento'}
                </button>
              )}
              {caseFile && !erasurePending && !erasureResolved && (
                <button
                  className="rounded-md border border-red-200 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                  type="button"
                  disabled={isRequestingErasure}
                  onClick={requestErasure}
                >
                  {isRequestingErasure
                    ? 'Registrando solicitud…'
                    : 'Solicitar supresión'}
                </button>
              )}
            </div>
          </section>
        </>
      )}
    </main>
  );
}

export default MyCaseFilePage;
