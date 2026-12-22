import { test, expect } from "@playwright/test";
for (const [width, height] of [
  [1366, 768],
  [390, 844],
  [320, 568],
  [800, 600],
  [844, 390],
]) {
  test("game " + width, async ({ page }, info) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (req) => {
      if (
        req.url().startsWith("http") &&
        !req.url().startsWith("http://127.0.0.1:4317/knife/")
      )
        errors.push(req.url());
    });
    await page.setViewportSize({ width, height });
    await page.clock.install({ time: new Date(2026, 1, 1) });
    await page.goto("./");
    await expect(page.locator("canvas")).toBeVisible();
    await page.clock.pauseAt(new Date(2026, 1, 1, 0, 1));
    await page.screenshot({ path: info.outputPath("start.png") });
    await page.mouse.click(width / 2, height * 0.6);
    await page.clock.runFor(190);
    await expect(page.locator(".score b")).toHaveText(/1|3/);
    await page.keyboard.press("Escape");
    await expect(page.getByText("Продолжить")).toBeVisible();
    await page.keyboard.press("Escape");
    await page.clock.runFor(3810);
    await page.keyboard.press("Space");
    await page.clock.runFor(800);
    await expect(page.locator(".result")).toBeVisible();
    await page.screenshot({ path: info.outputPath("result.png") });
    await page.getByText("Коллекция").click();
    await page.getByText("Назад").click();
    await page.keyboard.press("Space");
    await page.clock.runFor(220);
    await expect(page.locator(".score b")).toHaveText("1");
    expect(errors).toEqual([]);
  });
}

test("touch and persistent best score", async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  await page.goto("http://127.0.0.1:4317/knife/");
  await expect(page.getByText("Коснись экрана")).toBeVisible();
  await page.touchscreen.tap(180, 510);
  await expect(page.locator(".score b")).toHaveText(/1|3/);
  await page.reload();
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("arcade.save.v1")!).best,
    ),
  ).toBeGreaterThan(0);
  await page.close();
});
test("standalone HTML works offline", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(new URL("../play.html", import.meta.url).href);
  await page.locator("canvas").waitFor();
  await page.keyboard.press("Space");
  await expect(page.locator(".score b")).toHaveText(/1|3/);
});
test("stage transition and perfect bonus", async ({ page }, info) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.clock.install({ time: new Date(2026, 1, 1) });
  await page.goto("./");
  await page.locator("canvas").waitFor();
  await page.clock.pauseAt(new Date(2026, 1, 1, 0, 1));
  for (const wait of [0, 500, 500, 500]) {
    await page.clock.runFor(wait);
    await page.keyboard.press("Space");
  }
  await page.clock.runFor(950);
  await expect(page.locator(".score strong")).toHaveText("ЭТАП 2");
  const stars = await page.locator(".bank").innerText();
  await page.keyboard.press("Space");
  await page.clock.runFor(600);
  await page.screenshot({ path: info.outputPath("stage2.png") });
  await page.clock.runFor(260);
  await page.keyboard.press("Space");
  await page.clock.runFor(240);
  await expect(page.locator(".hint")).toContainText("Точно!");
  const total = await page.locator(".bank").innerText();
  expect(
    Number(total.replace(/\D/g, "")) - Number(stars.replace(/\D/g, "")),
  ).toBe(2);
});

for (const width of [390, 1366]) {
  test("gallery " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
    await page.goto("./");
    await page.evaluate(() =>
      localStorage.setItem(
        "arcade.save.v1",
        JSON.stringify({ stars: 41, owned: [0, 1], skin: 1 }),
      ),
    );
    await page.reload();
    await page.getByRole("button", { name: "Коллекция" }).click();
    await expect(page.locator(".catalog button")).toHaveCount(18);
    await page.screenshot({ path: info.outputPath("collection.png") });
    await page.getByRole("button", { name: /Корона/ }).click();
    await page.getByRole("button", { name: /Купить за 40/ }).click();
    await page.getByText("Назад").click();
    await page.reload();
    await page.getByRole("button", { name: "Коллекция" }).click();
    await expect(page.locator(".catalog [aria-pressed=true]")).toContainText(
      "Корона",
    );
    await expect(page.locator(".gallery header span")).toHaveText("✦ 1");
    await page.keyboard.press("Escape");
    await expect(page.locator(".gallery")).toHaveCount(0);
  });
}
test("daily reward is paid once across reloads", async ({ page }) => {
  // Pick the first task, requiring 24 hits, using the browser's own calendar.
  await page.clock.install({ time: new Date(2026, 0, 1, 12) });
  await page.goto("./");
  await page.evaluate(() => {
    const now = new Date();
    const day =
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
    localStorage.setItem(
      "arcade.save.v1",
      JSON.stringify({ daily: { day, progress: 23 } }),
    );
  });
  await page.reload();
  await expect(page.locator(".daily")).toContainText("23/24");
  await page.clock.pauseAt(new Date(2026, 0, 1, 12, 1));
  for (let attempt = 0; attempt < 2; attempt++) {
    await page.locator("canvas").first().waitFor();
    await page.keyboard.press("Space");
    await page.clock.runFor(250);
    await expect(page.locator(".score b")).toHaveText("1");
    const state = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("arcade.save.v1")!),
    );
    expect(state.daily.progress).toBe(24);
    expect(state.stars).toBe(5);
    await page.reload();
  }
});
