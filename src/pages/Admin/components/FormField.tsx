import type { ReactNode } from "react";

export default function FormField({
  label,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="admin-form-field">
      <span className="admin-form-field__label">
        {label}
        {required && <span className="admin-form-field__required">*</span>}
      </span>
      {children}
      {hint && !error && <span className="admin-form-field__hint">{hint}</span>}
      {error && <span className="admin-form-field__error">{error}</span>}
    </label>
  );
}
