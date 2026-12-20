import { chromium } from "playwright";
import { randomUUID } from "node:crypto";
const url = "http://127.0.0.1:" + (process.env.PORT || 3000);
const pass = "Essai-2026!",
  sessions = [];
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
const shot = async (p, name) => {
  await p.waitForTimeout(500);
  await p.screenshot({ path: ".lumo/" + name + ".png", fullPage: true });
};
try {
  for (const channel of ["msedge", "chrome"]) {
    const browser = await chromium.launch({ channel });
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    const username = "Test" + randomUUID().slice(0, 8),
      email = username.toLowerCase() + "@example.test";
    sessions.push({ browser, page, email, username });
    page.on("pageerror", (e) => console.log(e.message.slice(0, 120)));
    page.setDefaultTimeout(18000);
    await page.goto(url, { waitUntil: "networkidle" });
    await click(page, "Créer un compte");
    await page.locator("[name=username]").fill(username);
    await page.locator("[name=email]").fill(email);
    await page.locator("#password").fill(pass);
    await page.locator(".primary").click();
    await click(page, "Avatar 3");
    await click(page, "Continuer");
    await page.getByText("Salut, " + username + " !").waitFor();
    await page.reload();
    await page.getByText("Salut, " + username + " !").waitFor();
    await shot(page, "accueil");
    console.log(channel, "OK");
  }
  const [{ page: a, email }, { page: b, username }] = sessions;
  await click(a, "Amis");
  await a.getByRole("searchbox").fill(username);
  await click(a, "Ajouter");
  await click(b, "Amis");
  await click(b, "Accepter");
  await b.getByText("Mes amis").waitFor();
  await click(a, "Jeux");
  await click(a, "Créer un salon de dés");
  await a.waitForURL(/salon=/);
  await b.goto(a.url());
  await b.getByLabel("Message", { exact: true }).fill("Salut");
  await click(b, "Envoyer");
  await a.getByRole("log").getByText(/Salut/).waitFor();
  await click(a, "Lancer la partie");
  for (const page of [a, b, a, b, a, b]) await click(page, "Lancer le dé");
  await b.getByText("Résultats").waitFor();
  await click(a, "Retour à l’accueil");
  await click(a, "Profil");
  await a.getByText("@" + sessions[0].username).waitFor();
  await shot(a, "profil");
  await click(a, "Se déconnecter");
  await a.locator("[name=email]").fill(email);
  await a.locator("#password").fill(pass);
  await a.locator(".primary").click();
  await click(a, "Profil");
  await a.getByText("@" + sessions[0].username).waitFor();
  await click(a, "Se déconnecter");
  await b.reload();
  await b.getByText("Résultats").waitFor();
  await click(b, "Retour à l’accueil");
  await click(b, "Profil");
  await click(b, "Se déconnecter");
  await b.getByRole("heading", { name: "Connexion" }).waitFor();
  console.log("OK - social, game, profile, login and sessions");
} catch (e) {
  for (const { page } of sessions)
    console.log((await page.locator("body").innerText()).slice(0, 280));
  throw e;
} finally {
  await Promise.all(sessions.map((s) => s.browser.close()));
}
