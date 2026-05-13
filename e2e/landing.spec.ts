import { test, expect } from "@playwright/test";

test.describe("Landing page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
  });

  test("title contains RestaurantOS", async ({ page }) => {
    await expect(page).toHaveTitle(/RestaurantOS/);
  });

  test("hero heading and CTA are visible", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Kostenlos starten/ }).first()
    ).toBeVisible();
  });

  test("stats bar shows the four key numbers", async ({ page }) => {
    const statsBar = page.locator("section").filter({ hasText: "0 €" });
    await statsBar.scrollIntoViewIfNeeded();
    for (const value of ["0 €", "6", "<10", "100%"]) {
      await expect(statsBar.getByText(value, { exact: true })).toBeVisible();
    }
  });

  test("features grid contains 6 cards", async ({ page }) => {
    const featuresSection = page
      .locator("section")
      .filter({ hasText: /Alles was dein Restaurant braucht/ });
    await featuresSection.scrollIntoViewIfNeeded();
    await expect(featuresSection.locator("h3")).toHaveCount(6);
  });

  test("FAQ accordion opens and closes", async ({ page }) => {
    const firstQuestion = page.getByRole("button", {
      name: /Was ist RestaurantOS/,
    });
    await firstQuestion.scrollIntoViewIfNeeded();
    await expect(firstQuestion).toBeVisible();

    // Closed by default
    await expect(page.getByText(/SaaS-Plattform/).first()).toBeHidden();

    // Open
    await firstQuestion.click();
    await expect(page.getByText(/SaaS-Plattform/).first()).toBeVisible();

    // Close
    await firstQuestion.click();
    await expect(page.getByText(/SaaS-Plattform/).first()).toBeHidden();
  });

  test("multiple FAQ items can open independently", async ({ page }) => {
    const q1 = page.getByRole("button", { name: /Was ist RestaurantOS/ });
    const q2 = page.getByRole("button", { name: /technische Kenntnisse/ });
    await q1.scrollIntoViewIfNeeded();

    await q1.click();
    await q2.click();

    await expect(page.getByText(/SaaS-Plattform/).first()).toBeVisible();
    await expect(page.getByText(/ohne Programmierkenntnisse/)).toBeVisible();
  });

  test("domain slug input auto-sanitizes to lowercase-hyphen", async ({
    page,
  }) => {
    const input = page.getByPlaceholder("mein-restaurant");
    await input.scrollIntoViewIfNeeded();
    await input.fill("Mein Restaurant!!!");
    await expect(input).toHaveValue("mein-restaurant");
  });

  test("domain slug input strips special characters", async ({ page }) => {
    const input = page.getByPlaceholder("mein-restaurant");
    await input.scrollIntoViewIfNeeded();
    await input.fill("La Bella & Co. (München)");
    await expect(input).toHaveValue("la-bella-co-mnchen");
  });

  test("domain search form navigates to /register with slug param", async ({
    page,
  }) => {
    const input = page.getByPlaceholder("mein-restaurant");
    await input.scrollIntoViewIfNeeded();
    await input.fill("pizza-haus");
    await input.press("Enter");
    await page.waitForURL(/\/register/);
    expect(page.url()).toContain("slug=pizza-haus");
  });

  test("empty domain search navigates to /register", async ({ page }) => {
    const input = page.getByPlaceholder("mein-restaurant");
    await input.scrollIntoViewIfNeeded();
    // Make sure input is empty, then submit
    await input.clear();
    await input.press("Enter");
    await page.waitForURL(/\/register/);
    expect(page.url()).toMatch(/\/register$/);
  });
});
