import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const phase = process.argv[2] || "after",
  dir = ".lumo/" + phase;
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "msedge" });
try {
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1280, 800],
    [1920, 1080],
    [3840, 2160],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: width <= 768,
      hasTouch: width <= 768,
    });
    await page.addInitScript(() => sessionStorage.setItem("lumo-intro", "1"));
    await page.goto("http://127.0.0.1:3088", { waitUntil: "networkidle" });
    await page.evaluate(async () => {
      await document.fonts.ready;
      const el = document.querySelector(".golf");
      const rect = () => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return [
          x,
          y,
          width,
          height,
          document.documentElement.scrollWidth > innerWidth,
          document.documentElement.scrollHeight > innerHeight,
        ];
      };
      window.samples = new Set();
      window.sample = () => {
        samples.add(JSON.stringify(rect()));
        if (!el.isConnected || getComputedStyle(el).opacity === "0")
          samples.add("missing");
        requestAnimationFrame(sample);
      };
      sample();
    });
    for (
      let i = 0;
      i < (phase === "before" || phase === "quick" ? 2 : 40);
      i++
    ) {
      if (i < 2)
        await page.screenshot({
          path:
            dir +
            "/" +
            width +
            "-" +
            (i ? "inscription" : "connexion") +
            ".png",
        });
      await page.locator(".switch").evaluate((el) => el.click());

      await page
        .getByRole("heading", {
          name: i % 2 ? "Connexion" : "Inscription",
          exact: true,
        })
        .waitFor();
      await page.waitForTimeout(phase === "before" ? 650 : 220);
    }
    const frames = await page.evaluate(() => [...samples]);
    console.log(width, frames.slice(0, 4));
    if (phase !== "before") {
      assert.equal(frames.length, 1);
      assert.deepEqual(JSON.parse(frames[0]).slice(-2), [false, false]);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
