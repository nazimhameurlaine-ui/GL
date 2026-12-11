import { forwardRef } from "react";
import { Loader2, AlertCircle, CircleCheck, Info, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "../../lib/cn";
import { STATUS } from "../../lib/status";

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
export const Button = forwardRef(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    className,
    children,
    ...props
  },
  ref,
) {
  const variants = {
    primary: "bg-brand text-white hover:bg-brand-strong",
    secondary: "border border-line-strong bg-surface text-ink hover:bg-canvas",
    ghost: "text-brand hover:bg-brand-soft",
    danger: "bg-danger text-white hover:brightness-90",
  };
  const sizes = {
    sm: "h-9 px-3 text-sm",
    md: "h-11 px-4 text-sm",
    lg: "h-12 px-6 text-base",
  };
  return (
    <button
      ref={ref}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg font-semibold transition-colors duration-150 motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50",
        focus,
        variants[variant],
        sizes[size],
        className,
      )}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && (
        <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
      )}
      {children}
    </button>
  );
});
export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}) {
  const variants = {
    primary: "bg-brand text-white hover:bg-brand-strong",
    secondary: "border border-line-strong bg-surface text-ink hover:bg-canvas",
    ghost: "text-brand hover:bg-brand-soft",
    danger: "bg-danger text-white hover:brightness-90",
  };
  const sizes = {
    sm: "h-9 px-3 text-sm",
    md: "h-11 px-4 text-sm",
    lg: "h-12 px-6 text-base",
  };
  return (
    <Link
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg font-semibold transition-colors duration-150 motion-reduce:transition-none",
        focus,
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </Link>
  );
}
export function Field({ label, hint, error, htmlFor, children, className }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <label htmlFor={htmlFor} className="text-sm font-medium text-ink">
          {label}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-sm text-muted">{hint}</p>}
      {error && (
        <p className="flex items-center gap-1 text-sm text-danger">
          <AlertCircle className="size-4" />
          {error}
        </p>
      )}
    </div>
  );
}
export function Input({ className, ...props }) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-lg border border-line-strong bg-surface px-3 text-base text-ink placeholder:text-muted disabled:bg-canvas disabled:text-muted aria-invalid:border-danger",
        focus,
        className,
      )}
      {...props}
    />
  );
}
export function Select({ className, ...props }) {
  return (
    <select
      className={cn(
        "h-11 w-full rounded-lg border border-line-strong bg-surface px-3 text-base text-ink disabled:bg-canvas disabled:text-muted aria-invalid:border-danger",
        focus,
        className,
      )}
      {...props}
    />
  );
}
export function Textarea({ className, ...props }) {
  return (
    <textarea
      className={cn(
        "min-h-24 w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-base text-ink placeholder:text-muted aria-invalid:border-danger",
        focus,
        className,
      )}
      {...props}
    />
  );
}
export function Card({ className, ...props }) {
  return (
    <div
      className={cn(
        "rounded-xl border border-line bg-surface p-4 sm:p-6",
        className,
      )}
      {...props}
    />
  );
}
export function Badge({ className, children }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-medium",
        className,
      )}
    >
      {children}
    </span>
  );
}
export function StatusBadge({ status }) {
  const s = STATUS[status] || STATUS.pending;
  const Icon = s.icon;
  return (
    <Badge className={s.classes}>
      <Icon className="size-4" />
      {s.label}
    </Badge>
  );
}
export function Alert({ type = "info", children, className }) {
  const types = {
    info: "bg-info-soft text-info",
    success: "bg-success-soft text-success",
    danger: "bg-danger-soft text-danger",
  };
  const Icon =
    type === "success" ? CircleCheck : type === "danger" ? AlertCircle : Info;
  return (
    <div
      role="alert"
      className={cn(
        "flex gap-3 rounded-lg p-4 text-sm",
        types[type],
        className,
      )}
    >
      <Icon className="mt-0.5 size-5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
export function EmptyState({ icon: Icon = Search, title, action }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line-strong px-6 py-12 text-center">
      {Icon && <Icon className="size-8 text-muted" />}
      <p>{title}</p>
      {action}
    </div>
  );
}
export function RadioCard({
  name,
  value,
  checked,
  onChange,
  title,
  description,
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-surface p-4 hover:border-line-strong has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-2 has-focus-visible:outline-brand">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="mt-1 size-4 accent-brand"
      />
      <span>
        <span className="block font-semibold">{title}</span>
        {description && (
          <span className="text-sm text-muted">{description}</span>
        )}
      </span>
    </label>
  );
}
export function QuantityStepper({ value, onChange, stock = 1 }) {
  return (
    <div className="inline-flex items-center rounded-lg border border-line-strong bg-surface">
      <button
        type="button"
        aria-label="Diminuer la quantité"
        className={cn(
          "grid size-11 cursor-pointer place-items-center hover:bg-canvas disabled:opacity-40",
          focus,
        )}
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <span className="w-10 text-center font-semibold tabular-nums">
        {value}
      </span>
      <button
        type="button"
        aria-label="Augmenter la quantité"
        className={cn(
          "grid size-11 cursor-pointer place-items-center hover:bg-canvas disabled:opacity-40",
          focus,
        )}
        disabled={value >= stock}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}
export function SegmentedControl({ options, value, onChange }) {
  return (
    <div className="inline-flex max-w-full gap-1 overflow-x-auto rounded-lg border border-line bg-surface p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium text-muted aria-pressed:bg-brand aria-pressed:text-white",
            focus,
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
export function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "group relative h-7 w-12 shrink-0 cursor-pointer rounded-full bg-line-strong transition-colors aria-checked:bg-success",
        focus,
      )}
    >
      <span className="absolute left-1 top-1 size-5 rounded-full bg-white transition-transform group-aria-checked:translate-x-5 motion-reduce:transition-none" />
    </button>
  );
}
export function PageHeader({ title, secondary, back, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      {back && (
        <Link
          to={back.to}
          className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline"
        >
          ← {back.label}
        </Link>
      )}
      <div>
        {title && (
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            {title}
          </h1>
        )}
        {secondary && <p className="text-sm text-muted">{secondary}</p>}
      </div>
      {actions}
    </div>
  );
}
