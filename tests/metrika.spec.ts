import { test, expect } from "@playwright/test";

const site = "https://prohyd.github.io/knife_game/";
const tag = "https://mc.yandex.ru/metrika/tag.js?id=115273501";

for (const choice of ["auto", "decline", "blocked", "timer"]) {
  test("Metrika " + choice, async ({ page, request }) => {
    const external: string[] = [];
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width: 320, height: 568 });
    await page.route("**/*", async (route) => {
      const url = route.request().url();
      if (url.startsWith(site)) {
        const response = await request.get(
          "http://127.0.0.1:4317/knife/" + url.slice(site.length),
        );
        return route.fulfill({ response });
      }
      external.push(url);
      if (url !== tag || choice === "blocked") return route.abort();
      return route.fulfill({
        contentType: "application/javascript",
        body: `
        window.calls = window.ym.a.slice();
        window.ym = (...args) => window.calls.push(args);
      `,
      });
    });
    await page.goto(site);
    await expect(page.locator("canvas")).toBeVisible();
    await expect(page.getByText("Клик или пробел")).toBeVisible();
    await expect(page.getByText("Поможешь улучшить игру?")).toHaveCount(0);
    const toggle = page.locator(".metrics");
    await expect(toggle).toBeInViewport();
    expect(external).toEqual([]);
    if (choice === "decline") {
      await toggle.click();
      await page.reload();
      await expect(toggle).toContainText("Включить");
    }
    if (choice === "timer") {
      await expect.poll(() => external.length, { timeout: 10000 }).toBe(1);
    }
    await page.keyboard.press("Space");
    await expect(page.locator(".score b")).toHaveText(/1|3/);
    expect(external).toEqual(choice === "decline" ? [] : [tag]);
    if (choice === "auto" || choice === "timer") {
      await page.waitForFunction(
        () => Reflect.get(window, "calls")?.length >= 5,
      );
      const calls = await page.evaluate(() => Reflect.get(window, "calls"));
      expect(calls.slice(0, 5)).toEqual([
        [
          115273501,
          "init",
          expect.objectContaining({ webvisor: false, clickmap: false }),
        ],
        ...["game_ready", "run_start", "stage_start", "first_hit"].map(
          (name, i) => [
            115273501,
            "reachGoal",
            name,
            expect.objectContaining({ sequence: i + 1, run: i ? 1 : 0 }),
          ],
        ),
      ]);
      await page.keyboard.press("Escape");
      await page.getByText("Отключить Яндекс Метрику").click();
      await page.keyboard.press("Escape");
      await page.keyboard.press("Space");
      await page.waitForTimeout(300);
      expect(
        await page.evaluate(() => Reflect.get(window, "calls").at(-1)),
      ).toEqual([115273501, "destruct"]);
      await page.reload();
      await expect(toggle).toContainText("Включить");
      expect(external).toEqual([tag]);
    }
    expect(errors).toEqual([]);
  });
}
