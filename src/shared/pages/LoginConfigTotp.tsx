import type { PageProps } from "keycloakify/login/pages/PageProps";
import type { KcContext } from "keycloakify/login/KcContext";
import type { I18n } from "../../login/i18n.js";
import { copyFor } from "../../login/copy.js";
import { FormActions, LogoutOtherSessions } from "../FormActions.js";
import { FieldError } from "../PasswordField.js";

type Props = PageProps<Extract<KcContext, { pageId: "login-config-totp.ftl" }>, I18n>;

export default function LoginConfigTotp({ kcContext, i18n, doUseDefaultCss, Template }: Readonly<Props>) {
  const { url, isAppInitiatedAction, totp, mode, messagesPerField } = kcContext;
  const { msg, advancedMsgStr } = i18n;
  const copy = copyFor(i18n.currentLanguage.languageTag);
  const manual = mode === "manual";
  const codeError = messagesPerField.existsError("totp") ? messagesPerField.get("totp") : undefined;
  const nameError = messagesPerField.existsError("userLabel") ? messagesPerField.get("userLabel") : undefined;
  // Keycloak only lists the applications that support the realm's algorithm.
  const apps = totp.supportedApplications.map(app => advancedMsgStr(app)).join(", ");

  return (
    <Template
      kcContext={kcContext}
      i18n={i18n}
      doUseDefaultCss={doUseDefaultCss}
      headerNode={copy("totpTitle")}
      displayMessage={!codeError && !nameError}
    >
      <form action={url.loginAction} className="hk-form" id="kc-totp-settings-form" method="post">
        <section className="hk-step">
          <h2 className="hk-label">1. {copy(manual ? "totpKey" : "totpScan")}</h2>
          {apps && <p className="hk-help" id="kc-totp-supported-apps">{copy("totpApps", apps)}</p>}
          {manual ? (
            <>
              <span id="kc-totp-secret-key">{totp.totpSecretEncoded}</span>
              <dl className="hk-facts">
                <div><dt>{msg("loginTotpType")}</dt><dd id="kc-totp-type">{msg(`loginTotp.${totp.policy.type}`)}</dd></div>
                <div><dt>{msg("loginTotpAlgorithm")}</dt><dd id="kc-totp-algorithm">{totp.policy.getAlgorithmKey()}</dd></div>
                <div><dt>{msg("loginTotpDigits")}</dt><dd id="kc-totp-digits">{totp.policy.digits}</dd></div>
                {totp.policy.type === "totp"
                  ? <div><dt>{msg("loginTotpInterval")}</dt><dd id="kc-totp-period">{totp.policy.period} s</dd></div>
                  : <div><dt>{msg("loginTotpCounter")}</dt><dd id="kc-totp-counter">{totp.policy.initialCounter}</dd></div>}
              </dl>
              <a className="hk-link" href={totp.qrUrl} id="mode-barcode">{copy("totpUseCode")}</a>
            </>
          ) : (
            <>
              <img id="kc-totp-secret-qr-code" src={`data:image/png;base64, ${totp.totpSecretQrCode}`} alt={copy("totpScan")} />
              <a className="hk-link" href={totp.manualUrl} id="mode-manual">{copy("totpUseKey")}</a>
            </>
          )}
        </section>

        <div className="hk-field">
          <label htmlFor="totp" className="hk-label">2. {copy("totpConfirm")}</label>
          <input
            id="totp"
            name="totp"
            type="text"
            className="hk-input hk-otp-input"
            autoComplete="one-time-code"
            inputMode="numeric"
            required
            aria-invalid={!!codeError}
            aria-describedby={codeError ? "input-error-otp-code" : undefined}
          />
          {codeError && <FieldError id="input-error-otp-code" message={codeError} />}
          <input type="hidden" id="totpSecret" name="totpSecret" value={totp.totpSecret} />
          {mode && <input type="hidden" id="mode" name="mode" value={mode} />}
        </div>

        <div className="hk-field">
          <label htmlFor="userLabel" className="hk-label">3. {copy("totpDevice")}{totp.otpCredentials.length > 0 && " *"}</label>
          <input
            id="userLabel"
            name="userLabel"
            type="text"
            className="hk-input"
            autoComplete="off"
            required={totp.otpCredentials.length > 0}
            aria-invalid={!!nameError}
            aria-describedby={nameError ? "input-error-otp-label" : "userLabel-help"}
          />
          {nameError ? <FieldError id="input-error-otp-label" message={nameError} /> : <span id="userLabel-help" className="hk-help">{copy("totpDeviceHelp")}</span>}
        </div>

        <LogoutOtherSessions i18n={i18n} />
        <FormActions id="saveTOTPBtn" cancelId="cancelTOTPBtn" label={copy("totpActivate")} cancellable={isAppInitiatedAction} i18n={i18n} />
      </form>
    </Template>
  );
}
