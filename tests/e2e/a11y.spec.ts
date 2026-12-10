import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { addProductToCart, fillCheckoutAddress, signInAsOwner } from "./helpers";

async function scan(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    // Elements kept hidden by Next.js for back/forward navigation are not shown to anyone.
    .exclude("[hidden]")
    .analyze();
  const problems = results.violations.map(
    (v) =>
      `${path} ${v.id} (${v.impact}): ${v.nodes
        .slice(0, 3)
        .map((n) => `${n.target.join(" ")} :: ${n.any[0]?.message ?? n.failureSummary}`)
        .join(" | ")}`,
  );
  expect(problems, `${path}\n${problems.join("\n")}`).toEqual([]);
}

const STORE_PAGES = [
  "/",
  "/shop",
  "/collections",
  "/collections/loungewear",
  "/products/purple-geo-robe",
  "/products/vanilla-body-butter",
  "/products/mustard-botanical-gift-set",
  "/collections/gift-sets",
  "/shipping-returns",
  "/privacy",
  "/accessibility",
  "/search?q=butter",
  "/offers",
  "/cart",
  "/faq",
  "/contact",
  "/terms",
  "/orders/track",
  "/login",
  "/register",
  "/forgot-password",
];

for (const path of STORE_PAGES) {
  test(`storefront has no detectable accessibility violations: ${path}`, async ({ page }) => {
    await scan(page, path);
  });
}

test("cart and checkout with a gift set have no detectable accessibility violations", async ({
  page,
}) => {
  await addProductToCart(page, "mustard-botanical-gift-set");
  await scan(page, "/cart");
  await scan(page, "/checkout");
  await fillCheckoutAddress(page, "a11y@example.test");
  await page.getByRole("checkbox", { name: /This order is a gift/ }).click();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .exclude("[hidden]")
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
});

// WCAG 1.4.10 Reflow: content fits a 320 px wide screen without scrolling sideways.
test("pages reflow at 320 px without horizontal scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ["/", "/shop", "/products/vanilla-body-butter", "/cart", "/checkout"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${path} scrolls sideways by ${overflow}px`).toBeLessThanOrEqual(0);
  }
});

const ADMIN_PAGES = [
  "/admin",
  "/admin/products",
  "/admin/products/new",
  "/admin/inventory",
  "/admin/orders",
  "/admin/content/homepage",
  "/admin/settings",
  "/admin/reports",
  "/admin/staff",
  "/admin/roles",
];

test("admin pages have no detectable accessibility violations", async ({ page }) => {
  await signInAsOwner(page);
  for (const path of ADMIN_PAGES) await scan(page, path);
});

// WCAG 2.2.2: the moving announcement strip can be paused without a mouse.
test("the announcement strip has a keyboard pause button", async ({ page }) => {
  await page.goto("/");
  const pause = page.getByRole("button", { name: "Pause announcements" });
  await pause.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Play announcements" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
