import type { I18n } from "../login/i18n.js";

// The first submit button is the one Enter triggers, so the cancel button comes second.
export function FormActions({ id, label, cancelId, cancellable, i18n }: Readonly<{ id?: string; label: string; cancelId?: string; cancellable?: boolean; i18n: I18n }>) {
  return (
    <div id="kc-form-buttons" className="hk-actions">
      <input id={id} type="submit" className="hk-btn" value={label} />
      {cancellable && (
        <button id={cancelId} type="submit" className="hk-btn hk-btn--outline" name="cancel-aia" value="true" formNoValidate>
          {i18n.msgStr("doCancel")}
        </button>
      )}
    </div>
  );
}

export function LogoutOtherSessions({ i18n }: Readonly<{ i18n: I18n }>) {
  return (
    <label className="hk-checkbox-label">
      <input type="checkbox" id="logout-sessions" name="logout-sessions" value="on" />
      {i18n.msgStr("logoutOtherSessions")}
    </label>
  );
}
