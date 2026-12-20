import { chromium } from "playwright";
import { randomUUID } from "node:crypto";
const browsers = [];
const url = "http://127.0.0.1:" + (process.env.PORT || 3000);
const pass = randomUUID();
try {
  for (const channel of ["msedge", "chrome"]) {
    const browser = await chromium.launch({ channel });
    browsers.push(browser);
    const page = await browser.newPage();
    page.setDefaultTimeout(20000);
    await page.goto(url, { waitUntil: "networkidle" });
    const username = "Test" + randomUUID().slice(0, 8);
    const email = username.toLowerCase() + "@example.test";
    await page.getByText("Créer un compte").click();
    await page.locator("[name=username]").fill(username);
    await page.locator("[name=email]").fill(email);
    await page.locator("#password").fill(pass);
    await page.locator(".primary").click();
    await page.getByText(email).waitFor();
    await page.reload();
    await page.getByText(email).waitFor();
    console.log(channel, "signup + reload OK");
  }
  const [a, b] = browsers.map((x) => x.contexts()[0].pages()[0]);
  const email = await a.locator("form p").innerText();
  await a.getByText("Se déconnecter").click();
  await a.locator("[name=email]").fill(email);
  await a.locator("#password").fill(pass);
  await a.locator(".primary").click();
  await a.getByText(email).waitFor();
  await a.getByText("Se déconnecter").click();
  await a.getByText("Connexion", { exact: true }).waitFor();
  await b.reload();
  await b.getByText("Session ouverte").waitFor();
  await b.getByText("Se déconnecter").click();
  await b.getByText("Connexion", { exact: true }).waitFor();
  console.log("Login + independent sessions OK");
} finally {
  await Promise.all(browsers.map((x) => x.close()));
}
