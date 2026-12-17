import { useEffect, useRef, useState } from 'react';
import * as yup from 'yup';
import BlockEditor from './BlockEditor.jsx';
import RemoteSelectField from './RemoteSelectField.jsx';
import AudioUploadField from '../../features/music/AudioUploadField.jsx';
import MusicMediaField from '../../features/music/MusicMediaField.jsx';
import ImageUploadField from './ImageUploadField.jsx';
import OrderedListEditor from './OrderedListEditor.jsx';

function CrudForm({
  config,
  initialValue,
  onSubmit,
  onCancel,
  onBusyChange,
}) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(
      config.fields.map((field) => [
        field.name,
        initialValue?.[field.name] ??
          (field.type === 'blocks' ||
          field.type === 'ordered-list' ||
          field.type === 'async-multi-select'
            ? []
            : ''),
      ]),
    ),
  );
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const scrollBodyRef = useRef(null);
  const fieldRefs = useRef(new Map());
  const activeUploads = useRef(new Set());
  const focusFirstError = useRef(false);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    if (!focusFirstError.current) return;
    focusFirstError.current = false;

    const firstInvalidField = config.fields.find(
      (field) => field.type !== 'hidden' && errors[field.name],
    );
    const fieldElement = firstInvalidField
      ? fieldRefs.current.get(firstInvalidField.name)
      : null;
    const control = fieldElement?.querySelector(
      'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    const scrollBody = scrollBodyRef.current;
    if (!control || !fieldElement || !scrollBody) return;

    control.focus({ preventScroll: true });
    const bodyBounds = scrollBody.getBoundingClientRect();
    const fieldBounds = fieldElement.getBoundingClientRect();
    if (fieldBounds.top < bodyBounds.top) {
      scrollBody.scrollTop += fieldBounds.top - bodyBounds.top;
    } else if (fieldBounds.bottom > bodyBounds.bottom) {
      scrollBody.scrollTop += fieldBounds.bottom - bodyBounds.bottom;
    }
  }, [config.fields, errors]);

  function reportUploadBusy(fieldName, isBusy) {
    if (isBusy) {
      activeUploads.current.add(fieldName);
    } else {
      activeUploads.current.delete(fieldName);
    }
    onBusyChange?.(
      isSubmittingRef.current || activeUploads.current.size > 0,
    );
  }

  function updateField(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrors({});
    setMessage('');
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    onBusyChange?.(true);
    try {
      const validated = await config.schema.validate(values, {
        abortEarly: false,
        stripUnknown: true,
      });
      await onSubmit(validated);
    } catch (error) {
      if (error instanceof yup.ValidationError) {
        const validationErrors = (error.inner.length ? error.inner : [error]).reduce(
          (result, issue) => {
            if (issue.path) result[issue.path.split('.')[0]] = issue.message;
            return result;
          },
          {},
        );
        focusFirstError.current = true;
        setErrors(validationErrors);
      } else {
        const apiError = error.response?.data?.error;
        const details = Array.isArray(apiError?.details)
          ? apiError.details.filter(
              (detail) =>
                detail &&
                typeof detail.field === 'string' &&
                typeof detail.message === 'string',
            )
          : [];
        if (details.length) {
          focusFirstError.current = true;
          setErrors(
            details.reduce((result, detail) => {
              const fieldName = detail.field.split('.')[0];
              result[fieldName] = detail.message;
              return result;
            }, {}),
          );
          setMessage([...new Set(details.map((detail) => detail.message))].join(' '));
        } else {
          setMessage(
            apiError?.message ?? 'No se pudo guardar. Inténtalo nuevamente.',
          );
        }
      }
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      onBusyChange?.(activeUploads.current.size > 0);
    }
  }

  function renderField(field) {
    const value = values[field.name];
    const error = errors[field.name];
    const baseClass =
      'w-full rounded-md border border-primary/25 bg-white px-3 py-2 text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';

    if (field.type === 'blocks') {
      return <BlockEditor value={value} onChange={(next) => updateField(field.name, next)} />;
    }

    if (field.type === 'ordered-list') {
      return (
        <OrderedListEditor
          field={field}
          value={value}
          onChange={(next) => updateField(field.name, next)}
        />
      );
    }

    if (field.type === 'async-select' || field.type === 'async-multi-select') {
      return (
        <RemoteSelectField
          id={field.name}
          endpoint={field.optionsEndpoint}
          params={field.optionsParams}
          value={value}
          onChange={(next) => updateField(field.name, next)}
          multiple={field.type === 'async-multi-select'}
          baseClass={baseClass}
          label={field.label}
        />
      );
    }

    if (field.type === 'media-url') {
      return (
        <MusicMediaField
          field={field}
          value={value}
          onChange={(next) => updateField(field.name, next)}
          baseClass={baseClass}
        />
      );
    }

    if (field.type === 'audio-upload') {
      return (
        <AudioUploadField
          field={field}
          onBusyChange={(isBusy) => reportUploadBusy(field.name, isBusy)}
          onUploaded={(url, fileName, publicId) => {
            updateField(field.targetField, url);
            if (field.publicIdField) {
              updateField(field.publicIdField, publicId);
            }
            updateField(field.name, fileName);
          }}
          baseClass={baseClass}
        />
      );
    }

    if (field.type === 'image-upload') {
      return (
        <ImageUploadField
          field={field}
          value={value}
          initialType={initialValue?.[field.typeField]}
          onBusyChange={(isBusy) => reportUploadBusy(field.name, isBusy)}
          onUploaded={(url, publicId, assetToken) => {
            updateField(field.name, url);
            updateField(field.publicIdField, publicId);
            updateField(field.assetTokenField, assetToken);
          }}
          baseClass={baseClass}
        />
      );
    }

    if (field.type === 'hidden') {
      return <input id={field.name} type="hidden" value={value} readOnly />;
    }

    if (field.type === 'steps') {
      return (
        <div className="space-y-3">
          {value.map((step, index) => (
            <div className="flex items-start gap-2" key={`${field.name}-${index}`}>
              <span className="pt-2 text-sm font-medium text-navy">{index + 1}.</span>
              <div className="flex-1">
                <textarea
                  className={baseClass}
                  rows={2}
                  value={step}
                  aria-label={`Paso ${index + 1}`}
                  onChange={(event) => {
                    const steps = [...value];
                    steps[index] = event.target.value;
                    updateField(field.name, steps);
                  }}
                />
                {error && (
                  <p className="mt-1 text-sm text-red-700" role="alert">
                    {error}
                  </p>
                )}
              </div>
              <button
                className="rounded px-2 py-2 text-sm text-primary hover:bg-soft disabled:opacity-40"
                type="button"
                aria-label={`Quitar paso ${index + 1}`}
                disabled={value.length === 1}
                onClick={() =>
                  updateField(
                    field.name,
                    value.filter((_, stepIndex) => stepIndex !== index),
                  )
                }
              >
                Quitar
              </button>
            </div>
          ))}
          <button
            className="rounded-md border border-primary/30 px-3 py-2 text-sm font-medium text-primary hover:bg-soft"
            type="button"
            onClick={() => updateField(field.name, [...value, ''])}
          >
            Agregar paso
          </button>
        </div>
      );
    }

    if (field.type === 'select') {
      return (
        <select
          className={baseClass}
          id={field.name}
          value={value}
          required={field.required}
          onChange={(event) => updateField(field.name, event.target.value)}
        >
          <option value="">Selecciona una opción</option>
          {field.options.map((option) => (
            <option value={option.value} key={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );
    }

    const Input = field.type === 'textarea' ? 'textarea' : 'input';
    return (
      <Input
        className={baseClass}
        id={field.name}
        type={field.type === 'textarea' ? undefined : field.type}
        rows={field.rows}
        maxLength={field.maxLength}
        min={field.min}
        max={field.max}
        required={field.required}
        value={value}
        onChange={(event) => updateField(field.name, event.target.value)}
      />
    );
  }

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      noValidate
      onSubmit={handleSubmit}
    >
      <div
        ref={scrollBodyRef}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        <div className="space-y-5">
          {config.fields.map((field) =>
            field.type === 'hidden' ? (
              <div key={field.name}>{renderField(field)}</div>
            ) : (
              <div
                key={field.name}
                ref={(element) => {
                  if (element) fieldRefs.current.set(field.name, element);
                  else fieldRefs.current.delete(field.name);
                }}
              >
                <label
                  className="mb-1 block text-sm font-medium text-navy"
                  htmlFor={field.type === 'steps' ? undefined : field.name}
                >
                  {field.label}
                </label>
                {renderField(field)}
                {errors[field.name] && field.type !== 'steps' && (
                  <p className="mt-1 text-sm text-red-700" role="alert">
                    {errors[field.name]}
                  </p>
                )}
              </div>
            ),
          )}
          {message && (
            <p
              className="rounded-md bg-red-50 p-3 text-sm text-red-800"
              role="alert"
            >
              {message}
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-col-reverse justify-end gap-3 border-t border-soft pt-4 sm:flex-row">
        <button
          className="rounded-md border border-primary/30 px-4 py-2 text-sm font-medium text-navy hover:bg-soft"
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancelar
        </button>
        <button
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-navy disabled:opacity-60"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  );
}

export default CrudForm;
