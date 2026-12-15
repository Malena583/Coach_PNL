import FormField from '../../components/ui/FormField.jsx';

const controlClass =
  'w-full rounded-md border border-primary/25 bg-white px-3 py-2 text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';

function Field({
  id,
  label,
  value,
  onChange,
  error,
  type = 'text',
  rows = 3,
  options,
  disabled = false,
}) {
  if (type === 'select') {
    return (
      <div>
        <label className="mb-1 block text-sm font-medium text-navy" htmlFor={id}>
          {label}
        </label>
        <select
          id={id}
          className={controlClass}
          value={value ?? ''}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => onChange(event.target.value)}
        >
          {options.map((option) => (
            <option value={option.value} key={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {error && <p className="mt-1 text-sm text-red-700" id={`${id}-error`}>{error}</p>}
      </div>
    );
  }

  if (type === 'textarea') {
    return (
      <div>
        <label className="mb-1 block text-sm font-medium text-navy" htmlFor={id}>
          {label}
        </label>
        <textarea
          id={id}
          className={controlClass}
          rows={rows}
          value={value ?? ''}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
        {error && <p className="mt-1 text-sm text-red-700" id={`${id}-error`}>{error}</p>}
      </div>
    );
  }

  return (
    <FormField
      id={id}
      label={label}
      type={type}
      className="border-primary/25"
      disabled={disabled}
      error={error}
      checked={type === 'checkbox' ? Boolean(value) : undefined}
      value={type === 'checkbox' ? undefined : value ?? ''}
      onChange={(event) =>
        onChange(type === 'checkbox' ? event.target.checked : event.target.value)
      }
    />
  );
}

function CaseFileSectionForm({
  section,
  value,
  onChange,
  errors,
  clients,
  techniques,
  showConsent,
  clientMode = false,
  readOnly = false,
}) {
  function update(name, nextValue) {
    onChange({ ...value, [name]: nextValue });
  }

  function renderField(name, label, options = {}) {
    return (
      <Field
        id={`${section}-${name}`}
        key={name}
        label={label}
        value={value[name]}
        error={errors[name]}
        disabled={readOnly}
        onChange={(nextValue) => update(name, nextValue)}
        {...options}
      />
    );
  }

  if (section === 'demographics') {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {!clientMode &&
          renderField('clientUserId', 'Cuenta CLIENT vinculada (opcional)', {
            type: 'select',
            options: [
              { value: '', label: 'Sin cuenta vinculada' },
              ...clients.map((client) => ({
                value: client.id,
                label: `${client.name} · ${client.email}`,
              })),
            ],
          })}
        {renderField('name', 'Nombre completo')}
        {renderField('birthDate', 'Fecha de nacimiento', { type: 'date' })}
        {renderField('contact', 'Contacto')}
        {renderField('occupation', 'Ocupación')}
        {renderField('startDate', 'Inicio del proceso', { type: 'date' })}
        {renderField('referredBy', 'Derivado por / consulta directa')}
        {renderField('guardianName', 'Nombre del tutor (si es menor)')}
        {renderField('guardianConsent', 'Consentimiento del tutor (si es menor)', {
          type: 'checkbox',
        })}
        {renderField('frequency', 'Frecuencia')}
        {renderField('sessionDuration', 'Duración de sesión (minutos)', {
          type: 'number',
        })}
        {renderField('fee', 'Honorario', { type: 'number' })}
        {renderField('currency', 'Moneda (ISO 4217)')}
        {showConsent && renderField('consentMedium', 'Medio de consentimiento', {
          type: 'select',
          options: [
            { value: '', label: 'Selecciona un medio' },
            { value: 'PAPER', label: 'Firma en papel' },
            { value: 'VERBAL', label: 'Verbal' },
          ],
        })}
      </div>
    );
  }

  if (section === 'demand') {
    const checks = [
      ['positive', 'Formulado en positivo'],
      ['verifiable', 'Verificable'],
      ['underControl', 'Bajo su control'],
      ['ecological', 'Ecológico para su contexto'],
    ];
    return (
      <div className="space-y-4">
        {renderField('demand', 'Demanda textual', { type: 'textarea', rows: 4 })}
        {renderField('presentState', 'Estado presente', { type: 'textarea' })}
        {renderField('desiredState', 'Estado deseado', { type: 'textarea' })}
        {renderField('objective', 'Objetivo', { type: 'textarea' })}
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-medium text-navy">
            Comprobación del objetivo
          </legend>
          {checks.map(([key, label]) => (
            <label className="flex items-start gap-2 text-sm text-navy" key={key}>
              <input
                className="mt-1 accent-primary"
                type="checkbox"
                disabled={readOnly}
                checked={Boolean(value.checks[key])}
                onChange={(event) =>
                  update('checks', { ...value.checks, [key]: event.target.checked })
                }
              />
              {label}
            </label>
          ))}
        </fieldset>
        {renderField('evidence', 'Evidencia verificable', { type: 'textarea' })}
      </div>
    );
  }

  if (section === 'history') {
    return (
      <div className="space-y-4">
        {renderField('context', 'Contexto', { type: 'textarea', rows: 4 })}
        {renderField('previousAttempts', 'Intentos previos', { type: 'textarea' })}
        {renderField('previousTherapies', 'Terapias previas', { type: 'textarea' })}
        {renderField('resources', 'Recursos', { type: 'textarea' })}
        {renderField('strengths', 'Fortalezas', { type: 'textarea' })}
      </div>
    );
  }

  if (section === 'profile') {
    const systems = [
      ['V', 'Visual'],
      ['A', 'Auditivo'],
      ['K', 'Kinestésico'],
    ];
    return (
      <div className="space-y-4">
        <fieldset className="flex flex-wrap gap-4">
          <legend className="mb-2 w-full text-sm font-medium text-navy">
            Sistema representacional
          </legend>
          {systems.map(([system, label]) => (
            <label className="flex items-center gap-2 text-sm text-navy" key={system}>
              <input
                className="accent-primary"
                type="checkbox"
                checked={value.systems.includes(system)}
                onChange={(event) =>
                  update(
                    'systems',
                    event.target.checked
                      ? [...value.systems, system]
                      : value.systems.filter((entry) => entry !== system),
                  )
                }
              />
              {label}
            </label>
          ))}
        </fieldset>
        {errors.systems && <p className="text-sm text-red-700" role="alert">{errors.systems}</p>}
        {renderField('metaprograms', 'Metaprogramas', { type: 'textarea' })}
        {renderField('values', 'Valores', { type: 'textarea' })}
        {renderField('criteria', 'Criterios', { type: 'textarea' })}
        {renderField('limitingBeliefs', 'Creencias limitantes', { type: 'textarea' })}
        {renderField('empoweringBeliefs', 'Creencias potenciadoras', { type: 'textarea' })}
        {renderField('logicalLevels', 'Niveles lógicos', { type: 'textarea' })}
      </div>
    );
  }

  if (section === 'sessions') {
    const updateSession = (index, updates) => {
      onChange(
        value.map((session, sessionIndex) =>
          sessionIndex === index ? { ...session, ...updates } : session,
        ),
      );
    };

    const addSession = () => {
      onChange([
        ...value,
        {
          number: Math.max(0, ...value.map((session) => Number(session.number) || 0)) + 1,
          date: new Date().toISOString().slice(0, 10),
          topic: '',
          techniqueIds: [],
          verbalChanges: '',
          nonverbalChanges: '',
          task: '',
          nextPlan: '',
        },
      ]);
    };

    return (
      <div className="space-y-4">
        {value.map((session, index) => {
          const prefix = `sessions[${index}]`;
          const updateSessionField = (field, nextValue) =>
            updateSession(index, { [field]: nextValue });
          return (
            <fieldset className="grid gap-4 rounded-lg border border-soft p-4 sm:grid-cols-2" key={session.id ?? `new-${index}`}>
              <legend className="px-2 font-medium text-navy">
                Sesión {session.number}
              </legend>
              <Field
                id={`${prefix}-number`}
                label="Número"
                type="number"
                value={session.number}
                error={errors[`${prefix}.number`]}
                onChange={(nextValue) => updateSessionField('number', nextValue)}
              />
              <Field
                id={`${prefix}-date`}
                label="Fecha"
                type="date"
                value={session.date}
                error={errors[`${prefix}.date`]}
                onChange={(nextValue) => updateSessionField('date', nextValue)}
              />
              <Field
                id={`${prefix}-topic`}
                label="Tema"
                type="textarea"
                value={session.topic}
                error={errors[`${prefix}.topic`]}
                onChange={(nextValue) => updateSessionField('topic', nextValue)}
              />
              <div>
                <label className="mb-1 block text-sm font-medium text-navy" htmlFor={`${prefix}-techniques`}>
                  Técnicas
                </label>
                <select
                  id={`${prefix}-techniques`}
                  className={controlClass}
                  multiple
                  value={session.techniqueIds}
                  onChange={(event) =>
                    updateSessionField(
                      'techniqueIds',
                      [...event.target.selectedOptions].map((option) => option.value),
                    )
                  }
                >
                  {techniques.map((technique) => (
                    <option value={technique.id} key={technique.id}>
                      {technique.title}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-navy/60">
                  Mantén Ctrl o Cmd para seleccionar varias técnicas.
                </p>
              </div>
              <Field
                id={`${prefix}-verbal`}
                label="Cambios verbales"
                type="textarea"
                value={session.verbalChanges}
                error={errors[`${prefix}.verbalChanges`]}
                onChange={(nextValue) => updateSessionField('verbalChanges', nextValue)}
              />
              <Field
                id={`${prefix}-nonverbal`}
                label="Cambios no verbales"
                type="textarea"
                value={session.nonverbalChanges}
                error={errors[`${prefix}.nonverbalChanges`]}
                onChange={(nextValue) => updateSessionField('nonverbalChanges', nextValue)}
              />
              <Field
                id={`${prefix}-task`}
                label="Tarea"
                type="textarea"
                value={session.task}
                error={errors[`${prefix}.task`]}
                onChange={(nextValue) => updateSessionField('task', nextValue)}
              />
              <Field
                id={`${prefix}-nextPlan`}
                label="Plan siguiente"
                type="textarea"
                value={session.nextPlan}
                error={errors[`${prefix}.nextPlan`]}
                onChange={(nextValue) => updateSessionField('nextPlan', nextValue)}
              />
              {!session.id && (
                <button
                  className="justify-self-start text-sm font-medium text-red-700 underline"
                  type="button"
                  onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))}
                >
                  Quitar sesión sin guardar
                </button>
              )}
            </fieldset>
          );
        })}
        <button
          className="rounded-md border border-primary/30 px-3 py-2 text-sm font-medium text-primary hover:bg-soft"
          type="button"
          onClick={addSession}
        >
          Agregar sesión
        </button>
      </div>
    );
  }

  if (section === 'progress') {
    return (
      <div className="grid gap-4 sm:grid-cols-3">
        {renderField('initial', 'Escala inicial (0-10)', { type: 'number' })}
        {renderField('average', 'Escala media (0-10)', { type: 'number' })}
        {renderField('closing', 'Escala de cierre (0-10)', { type: 'number' })}
        {renderField('ecology', 'Ecología', { type: 'textarea' })}
        {renderField('achievements', 'Logros', { type: 'textarea' })}
        {renderField('learnings', 'Aprendizajes', { type: 'textarea' })}
        {renderField('followUp', 'Seguimiento', { type: 'textarea' })}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {renderField('referralSignals', 'Señales de derivación', {
        type: 'textarea',
        rows: 4,
      })}
      {renderField('observations', 'Observaciones privadas', {
        type: 'textarea',
        rows: 5,
      })}
      {renderField('supervision', 'Supervisión', { type: 'textarea', rows: 4 })}
    </div>
  );
}

export default CaseFileSectionForm;
