import { test, expect } from "@playwright/test";

/** Opens the mobile hamburger menu if the desktop nav is not visible. */
async function openMobileMenuIfNeeded(page: import("@playwright/test").Page) {
  const hamburger = page.locator("header button[aria-label='Menü']");
  if (await hamburger.isVisible()) {
    await hamburger.click();
  }
}

test.describe("Navigation", () => {
  test("landing → /register via header CTA", async ({ page }) => {
    await page.goto("/");
    await openMobileMenuIfNeeded(page);
    await page
      .locator("header")
      .getByRole("link", { name: /Kostenlos starten/ })
      .click();
    await expect(page).toHaveURL("/register");
  });

  test("landing → /register via hero CTA", async ({ page }) => {
    await page.goto("/");
    // Hero primary button (first on page)
    await page.getByRole("link", { name: /Kostenlos starten/ }).first().click();
    await expect(page).toHaveURL("/register");
  });

  test("landing → /admin via header login link", async ({ page }) => {
    await page.goto("/");
    await openMobileMenuIfNeeded(page);
    await page
      .locator("header")
      .getByRole("link", { name: /Restaurant-Login/ })
      .click();
    await expect(page).toHaveURL("/admin");
  });

  test("register → / via logo click", async ({ page }) => {
    await page.goto("/register");
    await page.locator("header").getByText("Rest-OS").click();
    await expect(page).toHaveURL("/");
  });

  test("register → /admin via login hint link", async ({ page }) => {
    await page.goto("/register");
    await page.waitForLoadState("networkidle");
    // Target the link by href — avoids ambiguity between the form link
    // and the success-state link, and works regardless of scroll position
    const link = page.locator('a[href="/admin"]').last();
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeVisible({ timeout: 5000 });
    await link.click();
    await expect(page).toHaveURL("/admin");
  });

  test("footer legal links are present on landing page", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const footer = page.locator("footer");
    await expect(
      footer.getByRole("link", { name: "Impressum" }).first()
    ).toBeVisible();
    await expect(
      footer.getByRole("link", { name: "Datenschutz" }).first()
    ).toBeVisible();
    await expect(
      footer.getByRole("link", { name: "AGB" }).first()
    ).toBeVisible();
  });

  test("footer company links are present", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const footer = page.locator("footer");
    await expect(
      footer.getByRole("link", { name: /Über uns/ })
    ).toBeVisible();
    await expect(footer.getByRole("link", { name: /Preis/ })).toBeVisible();
    await expect(footer.getByRole("link", { name: "FAQ" })).toBeVisible();
  });

  test("/platform/impressum page loads", async ({ page }) => {
    await page.goto("/platform/impressum");
    await expect(page.getByRole("heading", { name: /Impressum/ })).toBeVisible();
  });

  test("/platform/datenschutz page loads", async ({ page }) => {
    await page.goto("/platform/datenschutz");
    await expect(
      page.getByRole("heading", { name: /Datenschutz/ })
    ).toBeVisible();
  });

  test("/platform/agb page loads", async ({ page }) => {
    await page.goto("/platform/agb");
    await expect(
      page.getByRole("heading", { name: /Allgemeine Geschäftsbedingungen/ })
    ).toBeVisible();
  });
});
