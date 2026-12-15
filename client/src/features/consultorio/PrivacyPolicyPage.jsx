import { useEffect, useMemo, useState } from 'react';
import * as yup from 'yup';
import http from '../../api/http.js';
import { privacyPolicySchema } from './caseFileSchema.js';

function PrivacyPolicyPage() {
  const [privacyPolicy, setPrivacyPolicy] = useState(null);
  const [privacyPolicies, setPrivacyPolicies] = useState([]);
  const [policyDraft, setPolicyDraft] = useState({
    text: '',
    requiresReconsent: true,
  });
  const [policyErrors, setPolicyErrors] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);

  const isDirty = useMemo(
    () =>
      JSON.stringify(policyDraft) !==
      JSON.stringify({
        text: privacyPolicy?.text ?? '',
        requiresReconsent: privacyPolicy?.requiresReconsent ?? true,
      }),
    [policyDraft, privacyPolicy],
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      http.get('/consultorio/policies/active').catch((requestError) => {
        if (requestError.response?.data?.error?.code === 'PRIVACY_POLICY_NOT_CONFIGURED') {
          return { data: { data: null } };
        }
        throw requestError;
      }),
      http.get('/consultorio/policies'),
    ])
      .then(([activeResponse, policiesResponse]) => {
        if (!active) return;
        const activePolicy = activeResponse.data.data;
        setPrivacyPolicy(activePolicy);
        setPrivacyPolicies(policiesResponse.data.data);
        if (activePolicy) {
          setPolicyDraft({
            text: activePolicy.text,
            requiresReconsent: activePolicy.requiresReconsent,
          });
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.error?.message ??
              'No se pudo cargar el historial de políticas.',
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

  useEffect(() => {
    if (!isDirty) return undefined;
    function warnBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, [isDirty]);

  async function publishPolicy(event) {
    event.preventDefault();
    setPolicyErrors({});
    setError('');
    setNotice('');
    setIsPublishing(true);
    try {
      const validated = await privacyPolicySchema.validate(policyDraft, {
        abortEarly: false,
        stripUnknown: true,
      });
      const { data } = await http.post('/consultorio/policies', validated);
      setPrivacyPolicy(data.data);
      setPrivacyPolicies((current) => [
        data.data,
        ...current.map((policy) => ({ ...policy, isActive: false })),
      ]);
      setPolicyDraft({
        text: data.data.text,
        requiresReconsent: data.data.requiresReconsent,
      });
      setNotice(`Política publicada como versión ${data.data.version}.`);
    } catch (saveError) {
      if (saveError instanceof yup.ValidationError) {
        const issues = saveError.inner.length ? saveError.inner : [saveError];
        setPolicyErrors(
          issues.reduce((result, issue) => {
            if (issue.path) result[issue.path] = issue.message;
            return result;
          }, {}),
        );
      } else {
        setError(
          saveError.response?.data?.error?.message ??
            'No se pudo publicar la política de privacidad.',
        );
      }
    } finally {
      setIsPublishing(false);
    }
  }

  return (
    <section>
      <header className="mb-6">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-gold">
          Administración privada
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy">
          Privacidad
        </h1>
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
      <section className="rounded-xl border border-soft bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-4">
          <h2 className="font-serif text-xl font-semibold text-navy">
            Política de privacidad
          </h2>
          <p className="mt-1 text-sm text-navy/70">
            {privacyPolicy
              ? `Versión vigente: ${privacyPolicy.version}. El contenido publicado es inmutable; publica una versión nueva para cambiarlo.`
              : 'Aún no hay una política vigente. Publica una versión para habilitar consentimientos.'}
          </p>
        </div>
        <form className="space-y-4" noValidate onSubmit={publishPolicy}>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-navy">
              Texto completo de la política
            </span>
            <textarea
              className="w-full rounded-md border border-primary/25 bg-white px-3 py-2 text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              rows={7}
              maxLength={20000}
              value={policyDraft.text}
              aria-invalid={Boolean(policyErrors.text)}
              onChange={(event) =>
                setPolicyDraft({ ...policyDraft, text: event.target.value })
              }
            />
            {policyErrors.text && (
              <span className="mt-1 block text-sm text-red-700">
                {policyErrors.text}
              </span>
            )}
          </label>
          <label className="flex items-start gap-2 text-sm text-navy">
            <input
              className="mt-1 accent-primary"
              type="checkbox"
              checked={policyDraft.requiresReconsent}
              onChange={(event) =>
                setPolicyDraft({
                  ...policyDraft,
                  requiresReconsent: event.target.checked,
                })
              }
            />
            Exigir un nuevo consentimiento a quienes aceptaron versiones anteriores
          </label>
          <button
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-navy disabled:opacity-60"
            type="submit"
            disabled={isLoading || isPublishing || !isDirty}
          >
            {isPublishing ? 'Publicando…' : 'Publicar nueva versión'}
          </button>
        </form>
        <div className="mt-6 border-t border-soft pt-4">
          <h3 className="text-sm font-semibold text-navy">Versiones publicadas</h3>
          {privacyPolicies.length ? (
            <ul className="mt-2 space-y-2 text-sm text-navy/80">
              {privacyPolicies.map((policy) => (
                <li key={policy.version}>
                  Versión {policy.version}
                  {policy.isActive ? ' · Activa' : ''}
                  {' · '}
                  {new Date(policy.createdAt).toLocaleDateString('es-AR')}
                  {policy.requiresReconsent ? ' · Requiere reconsentimiento' : ''}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-navy/60">
              {isLoading ? 'Cargando versiones…' : 'No hay versiones publicadas.'}
            </p>
          )}
        </div>
      </section>
    </section>
  );
}

export default PrivacyPolicyPage;
