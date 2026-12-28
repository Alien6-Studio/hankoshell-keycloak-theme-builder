import type { PageProps } from "keycloakify/login/pages/PageProps";
import type { KcContext } from "keycloakify/login/KcContext";
import { kcSanitize } from "keycloakify/lib/kcSanitize";
import type { I18n } from "../../login/i18n.js";

type KcContextInfo = Extract<KcContext, { pageId: "info.ftl" }>;

type Props = PageProps<KcContextInfo, I18n>;

export default function Info({ kcContext, i18n, doUseDefaultCss, Template }: Readonly<Props>) {
  const { message, messageHeader, requiredActions, skipLink, pageRedirectUri, actionUri, client } = kcContext;
  const { msgStr, advancedMsgStr } = i18n;

  // Same rules as Keycloak: without a header the message is the title, and one link leads out.
  const actions = requiredActions?.map(action => advancedMsgStr(`requiredAction.${action}`)).join(", ");
  const applicationUrl = pageRedirectUri || (actionUri ? undefined : client?.baseUrl);

  return (
    <Template
      kcContext={kcContext}
      i18n={i18n}
      doUseDefaultCss={doUseDefaultCss}
      displayMessage={false}
      headerNode={
        <span dangerouslySetInnerHTML={{ __html: kcSanitize(messageHeader ? advancedMsgStr(messageHeader) : message.summary) }} />
      }
    >
      {(messageHeader || actions) && (
        <div className="hk-alert hk-alert--info">
          {messageHeader && <span dangerouslySetInnerHTML={{ __html: kcSanitize(message.summary) }} />}
          {actions && <strong>{messageHeader && " "}{actions}</strong>}
        </div>
      )}

      {!skipLink && applicationUrl && (
        <a href={applicationUrl} className="hk-btn">
          {msgStr("backToApplication")}
        </a>
      )}
      {!skipLink && !applicationUrl && actionUri && (
        <a href={actionUri} className="hk-btn">
          {msgStr("doContinue")}
        </a>
      )}
    </Template>
  );
}
