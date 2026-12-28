import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chromium } from "playwright";
import { authenticationPages } from "../dist/index.js";
import { signInPage, signInStructure } from "./sign-in-page.mjs";

const origin = "http://127.0.0.1:5189";
const server = spawn(process.execPath, ["dist/cli.js", "dev", "examples/aurora/theme.json", "--port", "5189"], { stdio: ["ignore", "pipe", "pipe"] });
let output = "";
server.stdout.on("data", chunk => { output += chunk; }); server.stderr.on("data", chunk => { output += chunk; });
let browser;
try {
  for (let attempt = 0; ; attempt++) {
    try { if ((await fetch(origin)).ok) break; } catch {}
    if (attempt === 100 || server.exitCode !== null) throw new Error(`Preview did not start: ${output}`);
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH, headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = []; const external = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("request", request => { if (!request.url().startsWith(origin) && !request.url().startsWith("data:")) external.push(request.url()); });
  await page.goto(origin);
  await page.locator(".hk-card").waitFor();
  assert.match(await page.locator('.hk-brand-mark').getAttribute('src'), /^data:image\/svg\+xml;base64,/);
  for (const locale of ["en", "fr"]) {
    await page.getByLabel("Language", { exact: true }).selectOption(locale);
    for (const id of authenticationPages) {
      await page.getByLabel("Page", { exact: true }).selectOption(id);
      const preview = page.locator(`[data-preview-page="${id}"]`);
      await preview.locator(".hk-card").waitFor();
      for (const mode of ["dark", "light"]) {
        await page.getByLabel("Appearance", { exact: true }).selectOption(mode);
        await preview.locator(`.hk-page[data-mode="${mode}"]`).waitFor();
        assert.equal(await preview.locator(".hk-logo-title").innerText(), "Aurora");
        const appearance=await preview.locator('.hk-theme').evaluate(node=>{
          const css=getComputedStyle(node);return ['--primary','--bg','--card-radius','--control-radius','--content-width','--font-family'].map(key=>css.getPropertyValue(key).trim());
        });
        assert.deepEqual(appearance,[mode==='dark'?'#38bdf8':'#2563eb',mode==='dark'?'#0b1220':'#f8fafc','16px','12px','440px','system-ui, sans-serif']);
        assert.equal(await preview.evaluate(host => host.scrollWidth <= host.clientWidth), true, `${id}: horizontal overflow`);
      }
      if (id === "login-config-totp.ftl") {
        assert.equal(await preview.locator("#kc-totp-secret-qr-code").count(), 1);
        assert.ok(await preview.locator('[name="totpSecret"]').inputValue());
        assert.equal(await preview.locator('[name="totp"]').count(), 1);
      }
      if (id === "login.ftl") {
        assert.deepEqual(await signInStructure(preview), signInPage, "Previewed sign-in page");
        const password = preview.locator("#password");
        await preview.locator(".hk-pw-toggle").click(); assert.equal(await password.getAttribute("type"), "text");
        await preview.locator(".hk-pw-toggle").click(); assert.equal(await password.getAttribute("type"), "password");
      }
      if (id === "login-otp.ftl") {
        assert.equal(await preview.locator('[name="otp"]').getAttribute("autocomplete"), "one-time-code");
        assert.equal(await preview.locator('[name="selectedCredentialId"]').count(), 1);
      }
      if (id === "login-recovery-authn-code-config.ftl") {
        const save = preview.locator("#saveRecoveryAuthnCodesBtn");
        assert.equal(await save.isDisabled(), true);
        await preview.locator("#kcRecoveryCodesConfirmationCheck").check();
        assert.equal(await save.isEnabled(), true);
        assert.ok(await preview.locator('[name="generatedRecoveryAuthnCodes"]').inputValue());
      }
      if (id === "logout-confirm.ftl") {
        assert.ok(await preview.locator('[name="session_code"]').inputValue());
        const before = page.url(); await preview.locator('[name="confirmLogout"]').click(); assert.equal(page.url(), before);
      }
      console.log(`${locale}: ${id}`);
    }
  }
  await page.getByLabel("Surface", { exact: true }).selectOption("self-service");
  await page.getByRole("heading", { name: "Mon profil", exact: true }).waitFor();
  assert.equal(await page.locator('.hk-logo-title').innerText(), 'Aurora');
  await page.getByLabel("Appearance", { exact: true }).selectOption("light");
  await page.locator('.hk-page[data-mode="light"]').waitFor();
  assert.equal(await page.getByLabel("Username", { exact: true }).isEditable(), false);
  assert.equal(await page.getByLabel("Email", { exact: true }).isEditable(), false);
  await page.getByLabel(/^First name/).fill("Camille");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "Vos informations ont été enregistrées." }).waitFor();
  await page.getByLabel(/^First name/).fill("Unsaved");
  await page.getByRole("button", { name: "Annuler", exact: true }).click();
  assert.equal(await page.getByLabel(/^First name/).inputValue(), "Camille");
  await page.getByLabel("Surface", { exact: true }).selectOption("authentication");
  await page.getByLabel("Page", { exact: true }).selectOption("login-username.ftl");
  const localizedUsernameLabels = {
    en: "Username or email", fr: "Nom d'utilisateur ou courriel", es: "Usuario o email",
    de: "Benutzername oder E-Mail", it: "Username o email", "pt-BR": "Nome de usuário ou e-mail",
    ar: "اسم المستخدم أو البريد الإلكتروني", he: "שם משתמש או דוא״ל",
  };
  for (const [locale, label] of Object.entries(localizedUsernameLabels)) {
    await page.getByLabel("Language", { exact: true }).selectOption(locale);
    const preview = page.locator('[data-preview-page="login-username.ftl"]');
    await preview.locator(`.hk-theme[lang="${locale}"]`).waitFor();
    assert.equal(await preview.locator('.hk-theme').getAttribute('dir'), ["ar", "he"].includes(locale) ? "rtl" : "ltr");
    await preview.locator('label[for="username"]').filter({ hasText: label }).waitFor();
    assert.equal(await preview.evaluate(host => host.scrollWidth <= host.clientWidth), true, `${locale}: native login overflow`);
  }
  assert.deepEqual(errors, []); assert.deepEqual(external, []);
  console.log(`${authenticationPages.length} pages × 2 languages × 2 appearances; 8 localized login previews including Hebrew/Arabic RTL; no browser errors or external requests`);
} finally {
  await browser?.close();
  server.kill("SIGINT");
  await new Promise(resolve => server.exitCode !== null ? resolve() : server.once("close", resolve));
}
