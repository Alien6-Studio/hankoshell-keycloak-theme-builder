import { useState, type FormEvent } from "react";
import type { PageProps } from "keycloakify/login/pages/PageProps";
import type { KcContext } from "keycloakify/login/KcContext";
import type { I18n } from "../../login/i18n.js";
import { copyFor } from "../../login/copy.js";
import { FormActions, LogoutOtherSessions } from "../FormActions.js";
import { PasswordField } from "../PasswordField.js";

// Keycloak also hands the realm's policy to this page; Keycloakify only types it for the registration.
type Policies = { length?: number; maxLength?: number; digits?: number; lowerCase?: number; upperCase?: number; specialChars?: number; notUsername?: boolean };
type KcContextLoginUpdatePassword = Extract<KcContext, { pageId: "login-update-password.ftl" }> & { passwordPolicies?: Policies };
type Props = PageProps<KcContextLoginUpdatePassword, I18n>;

const count = (value: string, pattern: RegExp) => value.match(pattern)?.length ?? 0;

export default function LoginUpdatePassword({ kcContext, i18n, doUseDefaultCss, Template }: Readonly<Props>) {
  const { url, auth, messagesPerField, isAppInitiatedAction, passwordPolicies: policies = {} } = kcContext;
  const { msgStr } = i18n;
  const copy = copyFor(i18n.currentLanguage.languageTag);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const username = auth?.attemptedUsername ?? "";
  const refused = messagesPerField.existsError("password", "password-confirm");
  const mismatch = confirmed && confirmation !== password;

  const rules = [
    policies.length && { text: copy("policyLength", policies.length), met: password.length >= policies.length },
    policies.maxLength && { text: copy("policyMaxLength", policies.maxLength), met: password.length <= policies.maxLength },
    policies.digits && { text: copy("policyDigits", policies.digits), met: count(password, /\p{Nd}/gu) >= policies.digits },
    policies.lowerCase && { text: copy("policyLowerCase", policies.lowerCase), met: count(password, /\p{Ll}/gu) >= policies.lowerCase },
    policies.upperCase && { text: copy("policyUpperCase", policies.upperCase), met: count(password, /\p{Lu}/gu) >= policies.upperCase },
    policies.specialChars && { text: copy("policySpecialChars", policies.specialChars), met: count(password, /[^\p{L}\p{Nd}]/gu) >= policies.specialChars },
    policies.notUsername && { text: copy("policyNotUsername"), met: password.toLowerCase() !== username.toLowerCase() },
  ].filter(rule => !!rule);

  // A round trip to Keycloak would empty both fields, so a mismatch stays on the page. Cancelling is never held back.
  const holdMismatch = (event: FormEvent<HTMLFormElement>) => {
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    if (submitter?.name === "cancel-aia" || confirmation === password) return;
    event.preventDefault();
    setConfirmed(true);
    event.currentTarget.querySelector<HTMLInputElement>("#password-confirm")?.focus();
  };

  return (
    <Template
      kcContext={kcContext}
      i18n={i18n}
      doUseDefaultCss={doUseDefaultCss}
      headerNode={msgStr("updatePasswordTitle")}
      displayMessage={!refused}
    >
      <form id="kc-passwd-update-form" action={url.loginAction} method="post" className="hk-form" onSubmit={holdMismatch}>
        <input type="text" value={username} autoComplete="username" readOnly hidden />
        <PasswordField
          id="password-new"
          label={msgStr("passwordNew")}
          autoComplete="new-password"
          i18n={i18n}
          autoFocus
          error={messagesPerField.existsError("password") ? messagesPerField.get("password") : undefined}
          errorId="input-error-password"
          describedBy={rules.length ? "password-rules" : undefined}
          onChange={setPassword}
        >
          {rules.length > 0 && (
            <ul id="password-rules" className="hk-rules">
              {rules.map(rule => <li key={rule.text} data-met={password !== "" && rule.met}>{rule.text}</li>)}
            </ul>
          )}
        </PasswordField>
        <PasswordField
          id="password-confirm"
          label={msgStr("passwordConfirm")}
          autoComplete="new-password"
          i18n={i18n}
          error={messagesPerField.existsError("password-confirm") ? messagesPerField.get("password-confirm") : mismatch ? msgStr("notMatchPasswordMessage") : undefined}
          onChange={setConfirmation}
          onBlur={() => setConfirmed(confirmation !== "")}
        />
        <LogoutOtherSessions i18n={i18n} />
        <FormActions label={copy("changePassword")} cancellable={isAppInitiatedAction} i18n={i18n} />
      </form>
    </Template>
  );
}
