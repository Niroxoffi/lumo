import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  await p.goto("http://127.0.0.1:3088", { waitUntil: "networkidle" });
  assert.equal(await p.locator(".audio").isVisible(), false);
  // Simulate leaving the access screen without creating an account.
  await p.locator("main.access").evaluate(el => el.classList.remove("access"));
  await p.getByLabel("Réglages audio").click();
  await p.locator("input[type=range]").fill("0.18");
  await p.getByLabel("Sons d’interface").uncheck();
  await p.getByLabel("Couper la musique").click();
  await p.screenshot({ path: ".lumo/audio.png" });
  await p.reload({ waitUntil: "networkidle" });
  assert.equal(await p.locator(".audio").isVisible(), false);
  // Simulate leaving the access screen without creating an account.
  await p.locator("main.access").evaluate(el => el.classList.remove("access"));
  await p.getByLabel("Activer la musique").waitFor();
  await p.getByLabel("Réglages audio").click();
  assert.equal(await p.locator("input[type=range]").inputValue(), "0.18");
  assert.equal(await p.getByLabel("Sons d’interface").isChecked(), false);
  console.log("OK audio");
} finally {
  await browser.close();
}
