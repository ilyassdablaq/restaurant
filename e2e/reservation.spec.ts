import { test, expect } from "@playwright/test";

// Uses /?demo=true — reservation section is visible and interactive,
// but submit is intentionally disabled (no real restaurant context).

test.describe("Reservation form", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/?demo=true");
    await page.waitForLoadState("networkidle");
    await page.locator("#reservation").scrollIntoViewIfNeeded();
  });

  test("reservation section is visible", async ({ page }) => {
    await expect(page.locator("#reservation")).toBeVisible();
  });

  test("all required fields are present", async ({ page }) => {
    const section = page.locator("#reservation");
    await expect(section.locator('input[type="text"]').first()).toBeVisible();
    await expect(section.locator('input[type="email"]')).toBeVisible();
    await expect(section.locator('input[type="date"]')).toBeVisible();
    await expect(section.locator("select").first()).toBeVisible();
  });

  test("submit button is present and labelled", async ({ page }) => {
    await expect(
      page.locator("#reservation").getByRole("button", { name: /Reservierung anfragen/i })
    ).toBeVisible();
  });

  test("submit button is disabled in demo mode", async ({ page }) => {
    // In demo mode the form renders but submit is blocked (no real restaurant)
    const btn = page.locator("#reservation").getByRole("button", { name: /Reservierung anfragen/i });
    await expect(btn).toBeDisabled();
  });

  test("form blocks past dates client-side", async ({ page }) => {
    const section = page.locator("#reservation");
    const dateInput = section.locator('input[type="date"]');
    const minAttr = await dateInput.getAttribute("min");
    const today = new Date().toISOString().split("T")[0];
    expect(minAttr).toBe(today);
  });
});
