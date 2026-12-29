import { useId, useState } from "react";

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
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const inputClass =
    "block min-w-0 w-full rounded-xl border border-input bg-card min-h-12 px-3 py-2.5 text-base font-normal text-foreground placeholder:font-normal placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <div className="min-w-0 space-y-1.5">
      <label
        htmlFor={id}
        className="block text-base font-semibold text-foreground"
      >
        {label}
        {optional ? (
          <span className="ml-2 text-base font-normal text-muted-foreground">
            (optional)
          </span>
        ) : null}
      </label>
      {multiline ? (
        <textarea
          id={id}
          rows={3}
          placeholder={placeholder}
          className={`${inputClass} auto-grow-textarea`}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
        />
      ) : (
        <div className={isPassword ? "relative" : undefined}>
          <input
            id={id}
            type={isPassword && showPassword ? "text" : type}
            autoComplete={autoComplete}
            placeholder={placeholder}
            className={`${inputClass} ${isPassword ? "pr-20" : ""}`}
            value={value}
            onChange={(e) => onChange?.(e.target.value)}
          />
          {isPassword && (
            <button
              type="button"
              aria-label={`${showPassword ? "Hide" : "Show"} ${label.toLowerCase()}`}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((current) => !current)}
              className="absolute right-1 top-1/2 min-h-11 -translate-y-1/2 rounded-md px-2 text-sm font-semibold text-primary hover:bg-accent"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
