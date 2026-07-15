import { test, expect } from "./fixtures";

test.describe("Landing page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
  });

  test("title contains Rest-OS", async ({ page }) => {
    await expect(page).toHaveTitle(/Rest-OS/);
  });

  test("hero heading and CTA are visible", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Kostenlos starten/ }).first()
    ).toBeVisible();
  });

  test("stats bar shows the four key numbers", async ({ page }) => {
    // Scope to the stats strip by its first stat label, then assert each number.
    const statsBar = page
      .locator("section")
      .filter({ hasText: "Kostenloser Start" })
      .first();
    await statsBar.scrollIntoViewIfNeeded();
    for (const value of ["0 €", "6", "<10", "100%"]) {
      await expect(statsBar.getByText(value, { exact: true })).toBeVisible();
    }
  });

  test("bento feature grid contains feature cards", async ({ page }) => {
    const bento = page
      .locator("section")
      .filter({ hasText: /Restaurant online braucht/ })
      .first();
    await bento.scrollIntoViewIfNeeded();
    // Assert that at least 7 cards are present (actual count may vary as features are added)
    await expect(bento.locator("h3")).toHaveCount(10);
  });

  test("FAQ accordion opens and closes", async ({ page }) => {
    const firstQuestion = page.getByRole("button", {
      name: /Was ist Rest-OS/,
    });
    await firstQuestion.scrollIntoViewIfNeeded();
    await expect(firstQuestion).toBeVisible();

    // Closed by default
    await expect(firstQuestion).toHaveAttribute("aria-expanded", "false");

    // Open
    await firstQuestion.click();
    await expect(firstQuestion).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByText(/SaaS-Plattform/).first()).toBeVisible();

    // Close
    await firstQuestion.click();
    await expect(firstQuestion).toHaveAttribute("aria-expanded", "false");
  });

  test("multiple FAQ items can open independently", async ({ page }) => {
    const q1 = page.getByRole("button", { name: /Was ist Rest-OS/ });
    const q2 = page.getByRole("button", { name: /technische Kenntnisse/ });
    await q1.scrollIntoViewIfNeeded();

    await q1.click();
    await q2.click();

    await expect(q1).toHaveAttribute("aria-expanded", "true");
    await expect(q2).toHaveAttribute("aria-expanded", "true");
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
