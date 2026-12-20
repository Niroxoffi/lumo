import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(25000);
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 350));
  });
  await p.goto("http://127.0.0.1:3088", { waitUntil: "networkidle" });
  for (const mode of ["connexion", "inscription"]) {
    await p.getByRole("heading", { name: mode }).waitFor();
    await p.waitForTimeout(400);
    assert(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth === 390 &&
          document.querySelector("form").getBoundingClientRect().right <= 390 &&
          getComputedStyle(document.querySelector("form")).animationName ===
            "none",
      ),
    );
    await p.screenshot({ path: mode + ".png", fullPage: true });
    await p.getByLabel("Afficher le mot de passe").click();
    assert.equal(await p.locator("#password").getAttribute("type"), "text");
    await p.getByLabel("Masquer le mot de passe").click();
    assert.equal(await p.locator("#password").getAttribute("type"), "password");
    assert(
      await p.evaluate(() => !document.querySelector("form").checkValidity()),
    );
    if (mode === "connexion") await p.getByText("Créer un compte").click();
  }
  await p.getByText("Se connecter").click();
  await p.setViewportSize({ width: 1366, height: 850 });
  await p.waitForTimeout(400);
  await p.screenshot({ path: "desktop.png" });

  console.log("OK");
} finally {
  await browser.close();
}
