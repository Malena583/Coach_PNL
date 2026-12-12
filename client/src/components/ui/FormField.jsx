function FormField({
  id,
  label,
  type = 'text',
  error,
  className = '',
  ...inputProps
}) {
  if (type === 'checkbox') {
    return (
      <div>
        <label className="flex items-start gap-3 text-sm text-navy" htmlFor={id}>
          <input
            id={id}
            type={type}
            className="mt-1 accent-primary"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            {...inputProps}
          />
          <span>{label}</span>
        </label>
        {error && (
          <p className="mt-1 text-sm text-red-700" id={`${id}-error`}>
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-navy" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        className={`w-full rounded-md border border-primary/30 bg-white px-3 py-2 text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 ${className}`}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...inputProps}
      />
      {error && (
        <p className="mt-1 text-sm text-red-700" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

export default FormField;
