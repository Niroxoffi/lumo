import { webkit, devices } from "playwright";
import assert from "node:assert/strict";
const browser = await webkit.launch();
try {
  const page = await browser.newPage(devices["iPhone 13"]);
  page.setDefaultTimeout(8000);
  let result = { message: "Vérification par e-mail indisponible." };
  await page.route("**/session", route => route.fulfill({ json: result }));
  await page.goto(process.env.LUMO_TEST_URL || "http://127.0.0.1:3088", {waitUntil:"networkidle"});
  await page.locator(".switch").click();
  for (const [name, value] of Object.entries({
    username: "TestABC", email: "sample@gmail.com", password: "test-only-1234"
  })) await page.locator("[name="+name+"]").fill(value);
  async function check(text) {
    await page.locator(".primary").click();
    await page.getByText(text).first().waitFor();
    await page.waitForTimeout(300);
    assert.equal(await page.locator("form").evaluate(f=>getComputedStyle(f).opacity), "1");
  }
  await check(/indisponible/);
  result = {};
  await check(/inattendue/);
  result = { confirmation: true };
  await check(/Consulte tes e-mails/);
  await page.getByRole("link", {name: "Ouvrir Gmail"}).waitFor();
  await page.locator(".resend-link").click();
  await page.getByText(/Demande de renvoi/).waitFor();
  await page.locator(".switch").click();
  await page.getByRole("heading",{name:"Connexion"}).waitFor();
  console.log("OK WebKit • erreur visible, réponse vide, confirmation, renvoi, retour");
} finally { await browser.close(); }
