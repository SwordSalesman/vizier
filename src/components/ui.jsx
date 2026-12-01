// Small presentational building blocks shared across pages.

export function Card({ title, subtitle, actions, children, className = '' }) {
  return (
    <section className={`rounded-xl border border-line bg-surface p-5 shadow-xs ${className}`}>
      {(title || actions) && (
        <header className="mb-4 flex items-start justify-between gap-4">
          <div>
            {title && <h2 className="text-base font-semibold">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-sm text-ink-2">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  )
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-ink-2">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  )
}

const inputClass =
  'w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition ' +
  'placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20'

export function TextInput({ value, onChange, className = '', ...props }) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`${inputClass} ${className}`}
      {...props}
    />
  )
}

/** Numeric input. Empty shows as blank and is stored as 0. */
export function NumberInput({ value, onChange, prefix, suffix, className = '', ...props }) {
  return (
    <div className={`relative ${className}`}>
      {prefix && (
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted">
          {prefix}
        </span>
      )}
      <input
        type="number"
        inputMode="decimal"
        value={value || ''}
        placeholder="0"
        onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
        className={`${inputClass} tabular-nums ${prefix ? 'pl-7' : ''} ${suffix ? 'pr-12' : ''}`}
        {...props}
      />
      {suffix && (
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">
          {suffix}
        </span>
      )}
    </div>
  )
}

export function Select({ value, onChange, options, className = '', ...props }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`${inputClass} cursor-pointer ${className}`}
      {...props}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

export function Button({ children, variant = 'secondary', className = '', ...props }) {
  const styles = {
    primary: 'bg-accent text-white hover:opacity-90',
    secondary: 'border border-line bg-surface text-ink hover:bg-sunken',
    ghost: 'text-ink-2 hover:bg-sunken hover:text-ink',
  }
  return (
    <button
      type="button"
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

/** A slider with a matching number box. Money per month by default; pass suffix="%" for a percentage. */
export function SliderField({ label, hint, value, onChange, max, step = 50, suffix = '/mth', disabled = false }) {
  const money = suffix !== '%'
  return (
    <div className={disabled ? 'opacity-60' : ''}>
      <div className="mb-1.5 text-sm font-medium">{label}</div>
      <div className="flex items-center gap-3">
        <input
          type="range"
          min={0}
          max={max}
          step={step}
          value={Math.min(value, max)}
          onChange={(e) => onChange(Number(e.target.value))}
          className="min-w-0 flex-1"
          aria-label={label}
          disabled={disabled}
        />
        <NumberInput
          value={value}
          onChange={onChange}
          prefix={money ? '$' : undefined}
          suffix={suffix}
          className={money ? 'w-36' : 'w-24'}
          step={step}
          disabled={disabled}
          aria-label={`${label} amount`}
        />
      </div>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </div>
  )
}

/** Segmented control, e.g. Weekly | Monthly | Yearly. */
export function Toggle({ value, onChange, options }) {
  return (
    <div className="inline-flex rounded-lg border border-line bg-sunken p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`rounded-md px-3 py-1 text-xs font-medium transition ${
            value === o.value ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Shown wherever per-person figures would be, until someone is added. */
export const NoPeople = () => <p className="text-sm text-muted">Add people on the Expenses tab.</p>

export function StatTile({ label, value, detail, tone }) {
  const toneClass = { good: 'text-good', bad: 'text-critical' }[tone] ?? 'text-ink'
  return (
    <div className="rounded-xl border border-line bg-surface p-4 shadow-xs">
      <div className="text-xs font-medium text-ink-2">{label}</div>
      <div className={`mt-1 text-2xl font-semibold ${toneClass}`}>{value}</div>
      {detail && <div className="mt-1 text-xs text-muted">{detail}</div>}
    </div>
  )
}

export function RemoveButton({ onClick, label = 'Remove' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="rounded-md p-1.5 text-muted transition hover:bg-sunken hover:text-critical"
    >
      <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
      </svg>
    </button>
  )
}
