import { useState } from "react";
import { kcSanitize } from "keycloakify/lib/kcSanitize";
import type { PageProps } from "keycloakify/login/pages/PageProps";
import { useScript } from "keycloakify/login/pages/Login.useScript";
import type { KcContext } from "../KcContext.js";
import type { I18n } from "../i18n.js";
import { usePresentation } from "../../presentation.js";
import { useThemeConfig } from "../../shared/ThemeContext.js";
import {
  RegistrationLink,
  RememberMeCheckbox,
  SocialDivider,
  SocialProviders,
  UsernameField,
} from "./LoginShared.js";

type KcContextLogin = Extract<KcContext, { pageId: "login.ftl" }>;
type Props = PageProps<KcContextLogin, I18n>;

const passkeyButtonId = "authenticateWebAuthnButton";

// One-step username and password page. The Studio preview renders this same
// component, so what is previewed is what Keycloak serves.
export default function Login({ kcContext, i18n, doUseDefaultCss, Template }: Readonly<Props>) {
  const { realm, url, usernameHidden, login, auth, social, registrationDisabled, messagesPerField, enableWebAuthnConditionalUI } = kcContext;
  const { msgStr } = i18n;
  const { preview = false } = usePresentation();
  const { social_position = "after" } = useThemeConfig();
  const [submitted, setSubmitted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const socialProviders = realm.password ? social?.providers ?? [] : [];
  const hasSocial = socialProviders.length > 0;
  const socialFirst = hasSocial && social_position === "before";
  const invalid = messagesPerField.existsError("username", "password");
  const error = invalid ? messagesPerField.getFirstError("username", "password") : undefined;

  return (
    <Template
      kcContext={kcContext}
      i18n={i18n}
      doUseDefaultCss={doUseDefaultCss}
      displayMessage={!invalid}
      headerNode={socialFirst ? null : msgStr("loginAccountTitle")}
    >
      {socialFirst && (
        <>
          <SocialProviders providers={socialProviders} />
          <SocialDivider i18n={i18n} margin="1rem 0" />
        </>
      )}

      {realm.password && (
        <form
          id="kc-form-login"
          action={url.loginAction}
          method="post"
          className="hk-form"
          onSubmit={() => { if (!preview) setSubmitted(true); }}
        >
          {!usernameHidden && (
            <UsernameField
              realm={realm}
              i18n={i18n}
              defaultValue={login.username ?? ""}
              autoFocus
              passkeys={enableWebAuthnConditionalUI === true}
              invalid={invalid}
            />
          )}

          <div className="hk-field">
            <label htmlFor="password" className="hk-label">{msgStr("password")}</label>
            <div className="hk-input-wrap">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                className="hk-input hk-input--padded"
                autoComplete="current-password"
                aria-invalid={invalid}
                aria-describedby={error ? "input-error" : undefined}
              />
              <button
                type="button"
                className="hk-pw-toggle"
                aria-controls="password"
                aria-label={msgStr(showPassword ? "hidePassword" : "showPassword")}
                onClick={() => setShowPassword(value => !value)}
              >
                <i aria-hidden="true" className={`hk-password-eye${showPassword ? " hk-password-eye--hidden" : ""}`} />
              </button>
            </div>
            {error && (
              <span
                id="input-error"
                className="hk-alert hk-alert--error"
                aria-live="polite"
                dangerouslySetInnerHTML={{ __html: kcSanitize(error) }}
              />
            )}
          </div>

          {((realm.rememberMe && !usernameHidden) || realm.resetPasswordAllowed) && (
            <div className="hk-row">
              {realm.rememberMe && !usernameHidden && (
                <RememberMeCheckbox i18n={i18n} defaultChecked={!!login.rememberMe} />
              )}
              {realm.resetPasswordAllowed && (
                <a className="hk-link" href={url.loginResetCredentialsUrl}>{msgStr("doForgotPassword")}</a>
              )}
            </div>
          )}

          <input type="hidden" id="id-hidden-input" name="credentialId" value={auth?.selectedCredential ?? ""} />
          <button
            type="submit"
            id="kc-login"
            name="login"
            className="hk-btn"
            disabled={submitted}
            style={{ marginTop: "0.25rem" }}
          >
            {msgStr("doLogIn")}
          </button>
        </form>
      )}

      {enableWebAuthnConditionalUI && <Passkey kcContext={kcContext} i18n={i18n} preview={preview} />}

      {!socialFirst && hasSocial && (
        <>
          <SocialDivider i18n={i18n} margin="1.25rem 0 1rem" />
          <SocialProviders providers={socialProviders} />
        </>
      )}

      {realm.password && realm.registrationAllowed && !registrationDisabled && (
        <RegistrationLink i18n={i18n} registrationUrl={url.registrationUrl} />
      )}
    </Template>
  );
}

// Field names and element ids are the contract of Keycloak's own passkey scripts.
function Passkey({ kcContext, i18n, preview }: Readonly<{ kcContext: KcContextLogin; i18n: I18n; preview: boolean }>) {
  const authenticators = kcContext.authenticators?.authenticators ?? [];
  return (
    <>
      <form id="webauth" action={kcContext.url.loginAction} method="post">
        {["clientDataJSON", "authenticatorData", "signature", "credentialId", "userHandle", "error"].map(name => (
          <input key={name} type="hidden" id={name} name={name} />
        ))}
      </form>
      {authenticators.length > 0 && (
        <form id="authn_select">
          {authenticators.map(({ credentialId }) => (
            <input key={credentialId} type="hidden" name="authn_use_chk" readOnly value={credentialId} />
          ))}
        </form>
      )}
      <button type="button" id={passkeyButtonId} className="hk-btn hk-btn--outline" style={{ marginTop: "0.75rem" }}>
        {i18n.msgStr("passkey-doAuthenticate")}
      </button>
      {!preview && <PasskeyScript kcContext={kcContext} i18n={i18n} />}
    </>
  );
}

// Loads Keycloak's scripts, which look elements up in the document: never in a preview.
function PasskeyScript({ kcContext, i18n }: Readonly<{ kcContext: KcContextLogin; i18n: I18n }>) {
  useScript({ webAuthnButtonId: passkeyButtonId, kcContext, i18n });
  return null;
}
