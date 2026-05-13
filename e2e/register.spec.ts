import { test, expect } from "@playwright/test";

test.describe("Register page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/register");
    await page.waitForLoadState("networkidle");
  });

  test("all form fields are visible", async ({ page }) => {
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.getByPlaceholder(/La Bella Italia/)).toBeVisible();
    await expect(page.getByPlaceholder("mein-restaurant")).toBeVisible();
  });

  test("page title contains RestaurantOS", async ({ page }) => {
    await expect(page).toHaveTitle(/RestaurantOS/);
  });

  test("restaurant name auto-fills slug", async ({ page }) => {
    await page.getByPlaceholder(/La Bella Italia/).fill("La Bella Italia");
    await expect(page.getByPlaceholder("mein-restaurant")).toHaveValue(
      "la-bella-italia"
    );
  });

  test("restaurant name updates slug live as user types", async ({ page }) => {
    const nameInput = page.getByPlaceholder(/La Bella Italia/);
    const slugInput = page.getByPlaceholder("mein-restaurant");

    await nameInput.fill("Pizza");
    await expect(slugInput).toHaveValue("pizza");

    await nameInput.fill("Pizza Haus");
    await expect(slugInput).toHaveValue("pizza-haus");
  });

  test("manual slug edit is not overwritten by name change", async ({
    page,
  }) => {
    const slugInput = page.getByPlaceholder("mein-restaurant");
    await slugInput.fill("mein-eigener-slug");
    await page.getByPlaceholder(/La Bella Italia/).fill("Other Name");
    await expect(slugInput).toHaveValue("mein-eigener-slug");
  });

  test("slug sanitizes special characters", async ({ page }) => {
    const slugInput = page.getByPlaceholder("mein-restaurant");
    await slugInput.fill("Café & Bar (2024)!!");
    await expect(slugInput).toHaveValue("caf-bar-2024");
  });

  test("?slug= URL param pre-fills slug field", async ({ page }) => {
    await page.goto("/register?slug=pizza-haus");
    await expect(page.getByPlaceholder("mein-restaurant")).toHaveValue(
      "pizza-haus"
    );
  });

  test("?slug= pre-filled slug is not overwritten by typing name", async ({
    page,
  }) => {
    await page.goto("/register?slug=mein-slug");
    await page.getByPlaceholder(/La Bella Italia/).fill("Other Name");
    await expect(page.getByPlaceholder("mein-restaurant")).toHaveValue(
      "mein-slug"
    );
  });

  test("password field has minLength=8 enforced", async ({ page }) => {
    // Browser's native validation enforces minLength before React handler runs
    const passwordInput = page.locator('input[type="password"]');
    await expect(passwordInput).toHaveAttribute("minlength", "8");
    await expect(passwordInput).toHaveAttribute("required", "");
  });

  test("submit button is visible and labelled correctly", async ({ page }) => {
    await expect(
      page.getByRole("button", { name: /registrieren/i })
    ).toBeVisible();
  });

  test("back link returns to home", async ({ page }) => {
    await page.getByText(/Zurück zur Startseite/).click();
    await expect(page).toHaveURL("/");
  });

  test("consent links point to AGB and Datenschutz", async ({ page }) => {
    const main = page.locator("main");
    await expect(main.getByRole("link", { name: "AGB" })).toBeVisible();
    await expect(
      main.getByRole("link", { name: "Datenschutzerklärung" })
    ).toBeVisible();
  });
});
