import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

export async function verifyBrowser({ base, student, admin, setId }) {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const [identity, isAdmin] of [[student, false], [admin, true]]) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: "light" });
      const page = await context.newPage();
      page.setDefaultTimeout(20000);
      const errors = [];
      page.on("pageerror", error => errors.push(`${page.url()}: ${error.message}`));
      await page.goto(base + "/login?next=%2Flearn");
      await page.locator("#email").fill(identity.email);
      await page.locator("#password").fill(identity.password);
      await page.locator('button[type="submit"]').click();
      await page.waitForURL("**/learn");
      const menu = page.locator('[aria-controls="account-panel"]');
      const panel = page.locator("#account-panel");
      await menu.click();
      assert.equal(await panel.locator('a[href="/admin"]').count(), Number(isAdmin));
      await panel.getByRole("button", { name: "en", exact: true }).click();
      await page.waitForFunction(() => document.documentElement.lang === "en");
      await page.keyboard.press("Escape");
      await page.locator("header button").filter({ has: page.locator("svg.lucide-moon") }).click();
      await page.reload();
      await page.waitForFunction(() => document.documentElement.classList.contains("dark") && document.documentElement.lang === "en");
      const cards = page.locator('button[aria-controls="study-space"]');
      await cards.nth(1).click();
      assert.equal(await cards.nth(1).getAttribute("aria-pressed"), "true");
      await cards.first().click();
      await page.setViewportSize({ width: 375, height: 812 });
      await menu.click();
      assert.equal(await panel.locator('nav a[href="/learn/hall-of-fame"]').count(), 1);
      assert.equal(await panel.locator("nav a").count(), isAdmin ? 7 : 6);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      await panel.locator('a[href*="view=stats"]').click();
      await page.locator("#learning-stats").waitFor({ state: "attached" });
      if (!isAdmin) {
        await page.goto(base + "/learn/quiz/" + setId);
        const current = page.locator('button[aria-current="true"]');
        await current.waitFor();
        assert.equal(await current.innerText(), "1");
        await page.keyboard.press("ArrowRight");
        assert.equal(await current.innerText(), "2");
        await page.keyboard.press("ArrowLeft");
        assert.equal(await current.innerText(), "1");
        const option = page.locator("[data-option]").first();
        const count = await current.locator("..").getByRole("button").count();
        for (let index = 0; index < count; index++) {
          if (index) await page.keyboard.press("ArrowRight");
          await option.click();
        }
        await page.getByRole("button", { name: "Submit answers" }).click();
        await page.locator('a[href^="#review-"]').first().waitFor();
        assert.equal(await page.locator('a[href^="#review-"]').count(), count);
        await page.goto(base + "/learn/arena");
        await menu.waitFor();
      }
      await menu.click();
      await panel.getByRole("button", { name: /sign out|log out/i }).click();
      await page.waitForURL("**/login");
      assert.deepEqual(errors, []);
      await context.close();
    }
  } finally {
    await browser.close();
  }
  console.log("PASS Chromium desktop and mobile, role menus, theme and language persistence, workspace cards, statistics, quiz navigation and sign-out");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const runner = fileURLToPath(new URL("./scripts/verify-business.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [runner, "--browser"], { stdio: "inherit", windowsHide: true });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}
