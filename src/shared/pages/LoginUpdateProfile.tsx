import { lazy, useState } from "react";
import { getKcClsx } from "keycloakify/login/lib/kcClsx";
import type { PageProps } from "keycloakify/login/pages/PageProps";
import type { KcContext } from "../../login/KcContext.js";
import type { I18n } from "../../login/i18n.js";
import { classes } from "../../login/classes.js";
import { copyFor } from "../../login/copy.js";
import { FormActions } from "../FormActions.js";

const UserProfileFormFields = lazy(() => import("keycloakify/login/UserProfileFormFields"));
type Props = PageProps<Extract<KcContext, { pageId: "login-update-profile.ftl" }>, I18n>;

export default function LoginUpdateProfile({ kcContext, i18n, doUseDefaultCss, Template }: Readonly<Props>) {
  const { url, messagesPerField, isAppInitiatedAction } = kcContext;
  const { kcClsx } = getKcClsx({ doUseDefaultCss, classes });
  const [, setSubmittable] = useState(false);

  // Submission stays possible with an invalid field: the server then says what is wrong.
  return (
    <Template
      kcContext={kcContext}
      i18n={i18n}
      doUseDefaultCss={doUseDefaultCss}
      displayRequiredFields
      headerNode={i18n.msgStr("loginProfileTitle")}
      displayMessage={messagesPerField.exists("global")}
    >
      <form id="kc-update-profile-form" className="hk-form" action={url.loginAction} method="post">
        <UserProfileFormFields kcContext={kcContext} i18n={i18n} kcClsx={kcClsx} onIsFormSubmittableValueChange={setSubmittable} doMakeUserConfirmPassword={false} />
        <FormActions label={copyFor(i18n.currentLanguage.languageTag)("save")} cancellable={isAppInitiatedAction} i18n={i18n} />
      </form>
    </Template>
  );
}
