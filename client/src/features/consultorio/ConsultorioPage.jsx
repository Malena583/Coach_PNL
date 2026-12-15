import { useCallback, useEffect, useMemo, useState } from 'react';
import * as yup from 'yup';
import http from '../../api/http.js';
import CaseFileSectionForm from './CaseFileSectionForm.jsx';
import { emptySections, sectionSchemas } from './caseFileSchema.js';
import CaseFileTabs from './CaseFileTabs.jsx';
import ErasureRequestsPanel from './ErasureRequestsPanel.jsx';

const clone = (value) => JSON.parse(JSON.stringify(value));

function getSectionValue(caseFile, section) {
  if (section !== 'demographics') return caseFile[section];
  return {
    clientUserId: caseFile.clientUserId ?? '',
    name: caseFile.name,
    birthDate: caseFile.birthDate,
    contact: caseFile.contact ?? '',
    occupation: caseFile.occupation ?? '',
    startDate: caseFile.startDate ?? '',
    referredBy: caseFile.referredBy ?? '',
    guardianName: caseFile.guardianName ?? '',
    guardianConsent: caseFile.guardianConsent ?? false,
    frequency: caseFile.frequency,
    sessionDuration: caseFile.sessionDuration,
    fee: caseFile.fee,
    currency: caseFile.currency,
  };
}

function ConsultorioPage() {
  const [caseFiles, setCaseFiles] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 50, total: 0, totalPages: 0 });
  const [search, setSearch] = useState('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [inboxOnly, setInboxOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const [caseFile, setCaseFile] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [activeSection, setActiveSection] = useState('demographics');
  const [draft, setDraft] = useState(null);
  const [baseline, setBaseline] = useState(null);
  const [draftSection, setDraftSection] = useState(null);
  const [errors, setErrors] = useState({});
  const [clients, setClients] = useState([]);
  const [techniques, setTechniques] = useState([]);
  const [privacyPolicy, setPrivacyPolicy] = useState(null);
  const [manualConsentError, setManualConsentError] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadList, setReloadList] = useState(0);
  const [reloadDetail, setReloadDetail] = useState(0);

  useEffect(() => {
    let active = true;
    http
      .get('/consultorio/policies/active')
      .then(({ data }) => {
        if (active) {
          setPrivacyPolicy(data.data);
        }
      })
      .catch((requestError) => {
        if (active &&
          requestError.response?.data?.error?.code !== 'PRIVACY_POLICY_NOT_CONFIGURED') {
          setError(
            requestError.response?.data?.error?.message ??
              'No se pudo cargar la política de privacidad.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const isDirty = useMemo(
    () => draft !== null && baseline !== null && JSON.stringify(draft) !== JSON.stringify(baseline),
    [baseline, draft],
  );
  const loadList = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      if (inboxOnly) {
        const { data } = await http.get('/consultorio/inbox');
        const filtered = data.data.filter((caseFile) =>
          `${caseFile.name ?? ''} ${caseFile.contact ?? ''}`
            .toLocaleLowerCase()
            .includes(search.toLocaleLowerCase()),
        );
        setCaseFiles(filtered);
        setMeta({
          page: 1,
          limit: filtered.length || 50,
          total: filtered.length,
          totalPages: filtered.length ? 1 : 0,
        });
      } else {
        const { data } = await http.get('/consultorio/casefiles', {
          params: {
            q: search,
            includeArchived,
            page,
            limit: meta.limit,
          },
        });
        setCaseFiles(data.data);
        setMeta(data.meta);
      }
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudieron cargar las fichas.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [inboxOnly, includeArchived, meta.limit, page, search]);

  useEffect(() => {
    const timer = window.setTimeout(loadList, 250);
    return () => window.clearTimeout(timer);
  }, [loadList, reloadList]);

  useEffect(() => {
    if (!selectedId) {
      setCaseFile(null);
      setDraft(null);
      setBaseline(null);
      return undefined;
    }

    let active = true;
    setIsDetailLoading(true);
    setError('');
    http
      .get(`/consultorio/casefiles/${encodeURIComponent(selectedId)}`)
      .then(({ data }) => {
        if (active) setCaseFile(data.data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.error?.message ??
              'No se pudo cargar la ficha.',
          );
        }
      })
      .finally(() => {
        if (active) setIsDetailLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadDetail, selectedId]);

  useEffect(() => {
    if (!selectedId && !isCreating) return undefined;
    let active = true;
    Promise.all([
      http.get('/consultorio/clients'),
      http.get('/techniques/admin', { params: { page: 1, limit: 100 } }),
    ])
      .then(([clientResponse, techniqueResponse]) => {
        if (active) {
          setClients(clientResponse.data.data);
          setTechniques(techniqueResponse.data.data);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.error?.message ??
              'No se pudieron cargar las opciones de la ficha.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isCreating, selectedId]);

    useEffect(() => {
    if (isCreating) {
      const initial = clone(emptySections.demographics);
      setDraft(initial);
      setBaseline(initial);
      setDraftSection('demographics');
      return;
    }
    if (caseFile) {
      const value = clone(getSectionValue(caseFile, activeSection));
      setDraft(value);
      setBaseline(value);
      setDraftSection(activeSection);
      setErrors({});
    }
  }, [activeSection, caseFile, isCreating]);

  useEffect(() => {
    if (!isDirty) return undefined;
    function warnBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, [isDirty]);

  function closeEditor() {
    if (isDirty && !window.confirm('Hay cambios sin guardar. ¿Descartarlos?')) return;
    setSelectedId(null);
    setIsCreating(false);
    setCaseFile(null);
    setDraft(null);
    setBaseline(null);
    setErrors({});
  }

  function selectSection(section) {
    if (isCreating && section !== 'demographics') return;
    if (isDirty && !window.confirm('Hay cambios sin guardar. ¿Descartarlos?')) return;
    setActiveSection(section);
    setErrors({});
  }

  async function saveSection(event) {
    event.preventDefault();
    setErrors({});
    setManualConsentError('');
    setError('');
    setNotice('');
    setIsSaving(true);
    try {
      const validated = await sectionSchemas[activeSection].validate(draft, {
        abortEarly: false,
        stripUnknown: true,
      });
      if (isCreating) {
        if (!privacyPolicy) {
          setError('Publica primero una política de privacidad vigente.');
          return;
        }
        if (!['PAPER', 'VERBAL'].includes(draft.consentMedium)) {
          setManualConsentError('Selecciona el medio de consentimiento.');
          return;
        }
        const { data } = await http.post('/consultorio/casefiles', {
          ...validated,
          consentMedium: draft.consentMedium,
        });
        setIsCreating(false);
        setSelectedId(data.data.id);
        setActiveSection('demographics');
        setNotice('Ficha creada.');
        setReloadList((current) => current + 1);
      } else {
        const { data } = await http.patch(
          `/consultorio/casefiles/${encodeURIComponent(selectedId)}/sections/${activeSection}`,
          validated,
        );
        setCaseFile(data.data);
        setNotice('Sección guardada.');
      }
    } catch (saveError) {
      if (saveError instanceof yup.ValidationError) {
        const issues = saveError.inner.length ? saveError.inner : [saveError];
        setErrors(
          issues.reduce((result, issue) => {
            if (issue.path) {
              const path =
                activeSection === 'sessions' ? `sessions${issue.path}` : issue.path;
              result[path] = issue.message;
            } else {
              result._form = issue.message;
            }
            return result;
          }, {}),
        );
      } else {
        setError(
          saveError.response?.data?.error?.message ??
            'No se pudo guardar la sección.',
        );
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function archiveCaseFile() {
    if (!caseFile || isDirty) {
      if (isDirty && !window.confirm('Hay cambios sin guardar. ¿Descartarlos y archivar?')) {
        return;
      }
    }
    if (!window.confirm(`¿Archivar la ficha de «${caseFile.name}»? No se eliminarán sus datos.`)) {
      return;
    }
    setIsArchiving(true);
    setError('');
    try {
      await http.post(`/consultorio/casefiles/${encodeURIComponent(caseFile.id)}/archive`);
      setNotice('Ficha archivada.');
      closeEditorAfterArchive();
      setReloadList((current) => current + 1);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo archivar la ficha.',
      );
    } finally {
      setIsArchiving(false);
    }
  }

  async function activateCaseFile(target = caseFile) {
    if (!target) return;
    if (
      isDirty &&
      !window.confirm('Hay cambios sin guardar. ¿Descartarlos y activar?')
    ) {
      return;
    }
    if (!window.confirm(`¿Activar la ficha de «${target.name}»?`)) return;
    setIsActivating(true);
    setError('');
    try {
      const { data } = await http.post(
        `/consultorio/casefiles/${encodeURIComponent(target.id)}/activate`,
      );
      if (selectedId === target.id) setCaseFile(data.data);
      setNotice('Ficha activada.');
      setReloadList((current) => current + 1);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo activar la ficha.',
      );
    } finally {
      setIsActivating(false);
    }
  }

  function closeEditorAfterArchive() {
    setSelectedId(null);
    setCaseFile(null);
    setDraft(null);
    setBaseline(null);
    setErrors({});
  }

  async function exportCaseFile() {
    if (!caseFile) return;
    setIsExporting(true);
    setError('');
    try {
      const { data } = await http.get(
        `/consultorio/casefiles/${encodeURIComponent(caseFile.id)}/export`,
        { responseType: 'blob' },
      );
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'ficha-consultorio.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      setNotice('Exportación de la ficha descargada.');
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo exportar la ficha.',
      );
    } finally {
      setIsExporting(false);
    }
  }

  async function deleteCaseFile() {
    if (!caseFile) return;
    if (
      isDirty &&
      !window.confirm('Hay cambios sin guardar. ¿Descartarlos y continuar?')
    ) {
      return;
    }
    if (
      !window.confirm(
        `¿Suprimir permanentemente la ficha de «${caseFile.name}» y todos sus datos? Esta acción no se puede deshacer.`,
      )
    ) {
      return;
    }
    setIsDeleting(true);
    setError('');
    try {
      await http.delete(`/consultorio/casefiles/${encodeURIComponent(caseFile.id)}`);
      setNotice('Ficha suprimida.');
      closeEditorAfterArchive();
      setReloadList((current) => current + 1);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo suprimir la ficha.',
      );
    } finally {
      setIsDeleting(false);
    }
  }

  function startCreate() {
    if (isDirty && !window.confirm('Hay cambios sin guardar. ¿Descartarlos?')) return;
    setError('');
    setNotice('');
    setSelectedId(null);
    setCaseFile(null);
    setIsCreating(true);
    setActiveSection('demographics');
    setManualConsentError('');
  }

  function openCaseFile(item) {
    if (isDirty && !window.confirm('Hay cambios sin guardar. ¿Descartarlos?')) return;
    setError('');
    setNotice('');
    setIsCreating(false);
    setCaseFile(null);
    setActiveSection('demographics');
    setSelectedId(item.id);
  }

  const showReferralIndicator =
    caseFile?.referralSignalsPresent ||
    (activeSection === 'privateCoach' &&
      typeof draft?.referralSignals === 'string' &&
      draft.referralSignals.trim().length > 0);

  return (
    <section>
      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-gold">
            Administración privada
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy">
            Consultorio
          </h1>
        </div>
        {!isCreating && !selectedId && (
          <div className="flex flex-wrap gap-2">
            <button
              className="rounded-md border border-primary/30 px-4 py-2.5 text-sm font-medium text-primary hover:bg-soft"
              type="button"
              onClick={() => {
                setPage(1);
                setInboxOnly((current) => !current);
              }}
            >
              {inboxOnly ? 'Ver todas las fichas' : 'Fichas nuevas'}
            </button>
            <button
              className="rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-navy"
              type="button"
              onClick={startCreate}
            >
              Nueva ficha
            </button>
          </div>
        )}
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
      {!isCreating && !selectedId && (
        <ErasureRequestsPanel
          onResolved={() => setReloadList((current) => current + 1)}
        />
      )}

      {!isCreating && !selectedId && (
        <>
          <div className="mb-5 grid gap-3 rounded-xl border border-soft bg-white p-4 sm:grid-cols-[1fr_auto]">
            <label>
              <span className="mb-1 block text-sm font-medium text-navy">Buscar ficha</span>
              <input
                className="w-full rounded-md border border-primary/25 px-3 py-2 text-navy focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                type="search"
                value={search}
                onChange={(event) => {
                  setPage(1);
                  setSearch(event.target.value);
                }}
              />
            </label>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-navy">
              <input
                className="accent-primary"
                type="checkbox"
                checked={includeArchived}
                onChange={(event) => {
                  setPage(1);
                  setIncludeArchived(event.target.checked);
                }}
              />
              Incluir archivadas
            </label>
          </div>
          {inboxOnly && (
            <p className="mb-3 text-sm font-medium text-primary">
              Fichas nuevas · solicitudes enviadas por clientes
            </p>
          )}

          {isLoading ? (
            <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
              Cargando fichas…
            </p>
          ) : caseFiles.length === 0 ? (
            <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
              No hay fichas para mostrar.
            </p>
          ) : (
            <div className="space-y-3">
              {caseFiles.map((item) => (
                <article
                  className="flex flex-col justify-between gap-3 rounded-xl border border-soft bg-white p-4 shadow-sm sm:flex-row sm:items-center"
                  key={item.id}
                >
                  <div>
                    <h2 className="font-serif text-lg font-semibold text-navy">
                      {item.name}
                    </h2>
                    <p className="mt-1 text-sm text-navy/70">
                      {item.contact || 'Sin contacto'} ·{' '}
                      {{
                        DRAFT: 'Borrador',
                        SUBMITTED: 'Enviada',
                        ACTIVE: 'Activa',
                        ARCHIVED: 'Archivada',
                      }[item.status] ?? item.status}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {inboxOnly && item.status === 'SUBMITTED' && (
                      <button
                        className="self-start rounded-md bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-navy disabled:opacity-50 sm:self-auto"
                        type="button"
                        disabled={isActivating}
                        onClick={() => activateCaseFile(item)}
                      >
                        {isActivating ? 'Activando…' : 'Activar'}
                      </button>
                    )}
                    <button
                      className="self-start rounded-md border border-primary/30 px-3 py-2 text-sm font-medium text-primary hover:bg-soft sm:self-auto"
                      type="button"
                      onClick={() => openCaseFile(item)}
                    >
                      Abrir ficha
                    </button>
                  </div>
                </article>
              ))}
              {!inboxOnly && (
                <div className="flex items-center justify-between text-sm text-navy">
                  <span>
                    {meta.total} fichas · Página {meta.page} de{' '}
                    {Math.max(meta.totalPages, 1)}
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
                </div>
              )}
            </div>
          )}
        </>
      )}

      {(isCreating || selectedId) && (
        <section className="rounded-xl border border-soft bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.16em] text-gold">
                {isCreating ? 'Nueva ficha' : 'Ficha privada'}
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-navy">
                {isCreating ? 'Datos de la persona' : caseFile?.name ?? 'Cargando ficha…'}
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {showReferralIndicator && (
                <span className="rounded-full bg-amber-100 px-3 py-1.5 text-sm font-semibold text-amber-900" role="status">
                  Señales de derivación
                </span>
              )}
              {caseFile?.status === 'SUBMITTED' && (
                <button
                  className="rounded-md border border-primary/30 px-3 py-2 text-sm font-medium text-primary hover:bg-soft disabled:opacity-50"
                  type="button"
                  disabled={isActivating}
                  onClick={activateCaseFile}
                >
                  {isActivating ? 'Activando…' : 'Activar ficha'}
                </button>
              )}
              {caseFile && caseFile.status !== 'ARCHIVED' && (
                <button
                  className="rounded-md border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                  type="button"
                  disabled={isArchiving}
                  onClick={archiveCaseFile}
                >
                  {isArchiving ? 'Archivando…' : 'Archivar ficha'}
                </button>
              )}
              {caseFile && (
                <>
                  <button
                    className="rounded-md border border-primary/30 px-3 py-2 text-sm font-medium text-primary hover:bg-soft disabled:opacity-50"
                    type="button"
                    disabled={isExporting}
                    onClick={exportCaseFile}
                  >
                    {isExporting ? 'Exportando…' : 'Exportar ficha'}
                  </button>
                  <button
                    className="rounded-md border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                    type="button"
                    disabled={isDeleting}
                    onClick={deleteCaseFile}
                  >
                    {isDeleting ? 'Suprimiendo…' : 'Suprimir ficha'}
                  </button>
                </>
              )}
              <button
                className="rounded-md border border-primary/30 px-3 py-2 text-sm font-medium text-navy hover:bg-soft"
                type="button"
                onClick={closeEditor}
              >
                Volver
              </button>
            </div>
          </div>

          {!isCreating && (
            <div className="mb-5 flex flex-wrap items-center gap-3">
              {caseFile?.consent?.isCurrent &&
              caseFile.consent.latest?.eventType === 'ACCEPTED' ? (
                <>
                  <span className="rounded-full bg-soft px-3 py-1.5 text-sm font-medium text-navy">
                    Consentimiento v{caseFile.consent.latest.policyVersion} ✓{' '}
                    {new Date(caseFile.consent.latest.acceptedAt).toLocaleDateString('es-AR')}
                    {', '}
                    {caseFile.consent.latest.medium === 'PAPER'
                      ? 'papel'
                      : caseFile.consent.latest.medium === 'VERBAL'
                        ? 'verbal'
                        : 'digital'}
                  </span>
                  {caseFile.consent.latest.policy?.text && (
                    <details className="relative">
                      <summary className="w-fit cursor-pointer text-sm font-medium text-primary underline">
                        Ver texto aceptado
                      </summary>
                      <p className="absolute z-10 mt-2 max-h-80 max-w-xl overflow-auto whitespace-pre-wrap rounded-lg border border-soft bg-white p-4 text-sm text-navy/70 shadow-lg">
                        {caseFile.consent.latest.policy.text}
                      </p>
                    </details>
                  )}
                </>
              ) : (
                <span className="rounded-full bg-soft px-3 py-1.5 text-sm font-medium text-navy">
                  Sin consentimiento vigente
                </span>
              )}
            </div>
          )}

          {isDirty && (
            <p className="mb-4 rounded-md bg-amber-50 p-3 text-sm text-amber-900" role="status">
              Hay cambios sin guardar.
            </p>
          )}

          {!isCreating && selectedId && (
            <CaseFileTabs
              activeSection={activeSection}
              caseFile={caseFile}
              onSelect={selectSection}
            />
          )}

          {isDetailLoading ||
          draft === null ||
          draftSection !== (isCreating ? 'demographics' : activeSection) ? (
            <p className="rounded-lg border border-soft bg-ivory p-6 text-center text-navy/70">
              {error ? (
                <button
                  className="font-medium text-primary underline"
                  type="button"
                  onClick={() => setReloadDetail((current) => current + 1)}
                >
                  Reintentar la carga de la ficha
                </button>
              ) : (
                'Cargando ficha…'
              )}
            </p>
          ) : (
            <form className="space-y-5" noValidate onSubmit={saveSection}>
              <CaseFileSectionForm
                section={activeSection}
                value={draft}
                onChange={setDraft}
                errors={errors}
                clients={clients}
                techniques={techniques}
                showConsent={isCreating}
              />
              {manualConsentError && (
                <p className="text-sm text-red-700" role="alert">
                  {manualConsentError}
                </p>
              )}
              {Object.keys(errors).length > 0 && (
                <p className="rounded-md bg-red-50 p-3 text-sm text-red-800" role="alert">
                  {errors._form ?? 'Revisa los campos indicados antes de guardar.'}
                </p>
              )}
              <div className="flex flex-col-reverse justify-end gap-3 border-t border-soft pt-4 sm:flex-row">
                <button
                  className="rounded-md border border-primary/30 px-4 py-2 text-sm font-medium text-navy hover:bg-soft"
                  type="button"
                  onClick={() => {
                    if (isDirty && !window.confirm('¿Descartar los cambios de esta sección?')) return;
                    setDraft(clone(baseline));
                    setErrors({});
                  }}
                  disabled={isSaving || !isDirty}
                >
                  Descartar cambios
                </button>
                <button
                  className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-navy disabled:opacity-60"
                  type="submit"
                  disabled={isSaving || (!isCreating && !isDirty)}
                >
                  {isSaving ? 'Guardando…' : isCreating ? 'Crear ficha' : 'Guardar sección'}
                </button>
              </div>
            </form>
          )}
        </section>
      )}
    </section>
  );
}

export default ConsultorioPage;
