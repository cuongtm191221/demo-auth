export default function FormInput({
  id,
  label,
  type = 'text',
  name,
  placeholder = '',
  defaultValue,
  value,
  onChange,
  onBlur,
  error = '',
}) {
  const hasError = Boolean(error);
  const errorId = id ? `${id}-error` : undefined;
  const inputProps = value !== undefined ? { value } : { defaultValue };

  const stateClasses = hasError
    ? 'border-rose-500 outline-2 outline-rose-500 outline-offset-0 focus:border-rose-600 focus:outline-2 focus:outline-rose-600 focus:ring-2 focus:ring-rose-500/20'
    : 'border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none';

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      <input
        id={id}
        name={name}
        type={type}
        placeholder={placeholder}
        onChange={onChange}
        onBlur={onBlur}
        aria-invalid={hasError ? 'true' : undefined}
        aria-describedby={hasError ? errorId : undefined}
        className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors ${stateClasses}`}
        {...inputProps}
      />
      {hasError && (
        <p id={errorId} role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
