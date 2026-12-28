import { useState, type ReactNode } from "react";
import { kcSanitize } from "keycloakify/lib/kcSanitize";
import type { I18n } from "../login/i18n.js";

type Props = {
  id: string;
  label: string;
  autoComplete: "current-password" | "new-password";
  i18n: I18n;
  autoFocus?: boolean;
  invalid?: boolean;
  error?: string;
  errorId?: string;
  describedBy?: string;
  onChange?: (value: string) => void;
  onBlur?: () => void;
  children?: ReactNode;
};

export function FieldError({ id, message }: Readonly<{ id: string; message: string }>) {
  return <span id={id} className="hk-alert hk-alert--error" aria-live="polite" dangerouslySetInnerHTML={{ __html: kcSanitize(message) }} />;
}

export function PasswordField({ id, label, autoComplete, i18n, autoFocus, error, invalid = !!error, errorId = `input-error-${id}`, describedBy, onChange, onBlur, children }: Readonly<Props>) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="hk-field">
      <label htmlFor={id} className="hk-label">{label}</label>
      <div className="hk-input-wrap">
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          className="hk-input hk-input--padded"
          autoFocus={autoFocus}
          autoComplete={autoComplete}
          aria-invalid={invalid}
          aria-describedby={[error && errorId, describedBy].filter(Boolean).join(" ") || undefined}
          onChange={event => onChange?.(event.target.value)}
          onBlur={onBlur}
        />
        <button
          type="button"
          className="hk-pw-toggle"
          aria-controls={id}
          aria-label={i18n.msgStr(visible ? "hidePassword" : "showPassword")}
          onClick={() => setVisible(value => !value)}
        >
          <i aria-hidden="true" className={`hk-password-eye${visible ? " hk-password-eye--hidden" : ""}`} />
        </button>
      </div>
      {error && <FieldError id={errorId} message={error} />}
      {children}
    </div>
  );
}
