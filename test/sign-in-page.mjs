// What a one-step sign-in page is made of. The preview and the page served by
// Keycloak are both compared with it, so they cannot drift apart again.
export const signInPage = {
  title: 1,
  fields: [["username", "hk-input", "text"], ["password", "hk-input hk-input--padded", "password"]],
  labels: ["hk-label", "hk-label"],
  toggle: 1,
  submit: [["login", "hk-btn"]],
  unstyled: 0,
};

export function signInStructure(root) {
  return root.evaluate(node => {
    const scope = node.shadowRoot ?? node;
    const form = scope.querySelector("#kc-form-login");
    const all = selector => [...form.querySelectorAll(selector)];
    return {
      title: scope.querySelectorAll("h1#kc-page-title").length,
      fields: all('input:not([type="hidden"]):not([type="checkbox"])').map(input => [input.name, input.className, input.type]),
      labels: all("label[for]").map(label => label.className),
      toggle: all(".hk-input-wrap .hk-pw-toggle .hk-password-eye").length,
      submit: all('[type="submit"]').map(button => [button.name, button.className]),
      unstyled: all("a:not(.hk-link), button:not([class])").length,
    };
  });
}
