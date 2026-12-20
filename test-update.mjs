import { webkit, devices } from "playwright";
import assert from "node:assert/strict";
const browser = await webkit.launch();
try {
  const page = await browser.newPage(devices["iPhone 13"]);
  page.setDefaultTimeout(9000);
  let version = "local";
  await page.route("**/version", route => route.fulfill({ json: { version } }));
  await page.goto("http://127.0.0.1:3088", {waitUntil:"networkidle"});
  assert.match(await page.locator("meta[name=viewport]").getAttribute("content"), /viewport-fit=cover/);
  for (const [width,height] of [[375,667],[390,715],[390,844],[430,932]]) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(300);
    const rect = await page.locator(".golf").boundingBox();
    console.log(width,height,rect);
    assert.equal(rect.y,0);
    assert.equal(rect.width,width);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  }
  const notice = page.locator(".update-notice");
  assert.equal(await notice.count(),0);
  await page.locator("[name=email]").fill("demo@example.test");
  const check = () => page.evaluate(()=>window.dispatchEvent(new Event("online")));
  version = "next";
  await check();
  await notice.getByText("Plus tard").click();
  await check();
  await page.waitForTimeout(300);
  assert.equal(await notice.count(),0);
  assert.equal(await page.locator("[name=email]").inputValue(),"demo@example.test");
  version = "another";
  await check();
  await notice.waitFor();
  version = "local";
  await Promise.all([page.waitForEvent("load"),notice.getByText("Mettre à jour").click()]);
  await page.waitForLoadState("networkidle");
  assert.equal(await notice.count(),0);
  console.log("OK WebKit");
} finally { await browser.close(); }
