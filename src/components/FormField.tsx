import { useId } from "react";

interface FormFieldProps {
  label: string;
  placeholder?: string;
  optional?: boolean;
  autoComplete?: string;
  multiline?: boolean;
  type?: string;
  value?: string;
  onChange?: (value: string) => void;
}

/** Large labelled form field with generous text and tap area. */
export function FormField({
  label,
  placeholder,
  optional,
  autoComplete,
  multiline,
  type = "text",
  value,
  onChange,
}: FormFieldProps) {
  const id = useId();
  const inputClass =
    "block min-w-0 w-full rounded-2xl border-2 border-input bg-card min-h-12 px-3 py-3 text-base font-semibold text-foreground placeholder:font-medium placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-base font-bold text-foreground">
        {label}
        {optional ? (
          <span className="ml-2 text-base font-semibold text-muted-foreground">
            (optional)
          </span>
        ) : null}
      </label>
      {multiline ? (
        <textarea
          id={id}
          rows={3}
          placeholder={placeholder}
          className={inputClass}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
        />
      ) : (
        <input
          id={id}
          type={type}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className={inputClass}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
        />
      )}
    </div>
  );
}

