import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

declare global {
  interface Window {
    __activeSiteListenerCount: () => number;
  }
}

const expectedPages = [
  "/",
  "/posts/",
  "/posts/pws-cup/okayama/okayama-css/",
  "/tags/",
  "/search/",
  "/about/",
  "/404.html",
];

test("主要ページを表示し、アクセシビリティ違反がない", async ({ page }) => {
  for (const path of expectedPages) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBeLessThan(500);
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
    await expect(page.locator("#main-content")).toBeVisible();

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations, path).toEqual([]);
  }
});

test("存在しないURLは記事ではない404ページを返す", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveText("404");
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
});

test("テーマ、モバイルメニュー、検索が遷移後も動作する", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await page.locator("#menu-btn").click();
  await expect(page.locator("#menu-btn")).toHaveAttribute(
    "aria-expanded",
    "true"
  );
  await page.locator("#theme-btn").click();
  const theme = await page.locator("html").getAttribute("data-theme");

  await page.goto("/search/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme!);
  await expect(page.getByPlaceholder("記事を検索")).toBeVisible();
});

test("記事を20回遷移してもdocument/windowリスナーが累積しない", async ({
  context,
  page,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    const active = new Set<{
      target: EventTarget;
      type: string;
      listener: EventListenerOrEventListenerObject | null;
    }>();
    const originalAdd = EventTarget.prototype.addEventListener;
    const originalRemove = EventTarget.prototype.removeEventListener;

    EventTarget.prototype.addEventListener = function (
      type,
      listener,
      options
    ) {
      if (
        (this === document || this === window) &&
        (type === "scroll" || type === "click")
      ) {
        const record = { target: this, type, listener };
        active.add(record);
        const signal = typeof options === "object" ? options?.signal : undefined;
        signal?.addEventListener("abort", () => active.delete(record), {
          once: true,
        });
      }
      return originalAdd.call(this, type, listener, options);
    };

    EventTarget.prototype.removeEventListener = function (
      type,
      listener,
      options
    ) {
      for (const record of active) {
        if (
          record.target === this &&
          record.type === type &&
          record.listener === listener
        ) {
          active.delete(record);
        }
      }
      return originalRemove.call(this, type, listener, options);
    };

    Object.defineProperty(window, "__activeSiteListenerCount", {
      value: () => active.size,
    });
  });

  await page.goto("/posts/pws-cup/okayama/okayama-css/");
  await expect(page.locator("#article")).toBeVisible();
  const initialCount = await page.evaluate(() =>
    window.__activeSiteListenerCount()
  );

  for (let index = 0; index < 20; index += 1) {
    const navigation = page.locator(
      '[data-pagefind-ignore] a[href^="/posts/"]'
    );
    await expect(navigation).toHaveCount(1);
    const currentURL = page.url();
    await navigation.click();
    await expect(page).not.toHaveURL(currentURL);
    await expect(page.locator("#article")).toBeVisible();
  }

  const finalCount = await page.evaluate(() =>
    window.__activeSiteListenerCount()
  );
  expect(finalCount).toBeLessThanOrEqual(initialCount);
  await expect(page.locator("#myBar")).not.toHaveAttribute("style", /NaN/);

  const copyButton = page.locator("#article .copy-code").first();
  if (await copyButton.count()) {
    await copyButton.click();
    await expect(copyButton).toHaveText(/Copied|Copy failed/);
  }
});
