import { test, expect } from "@playwright/test";

// Uses /?demo=true so no real DB/Edge Function is hit.
// The form validates client-side and tries to submit — we intercept the
// Edge Function call so the test never depends on network or secrets.

test.describe("Reservation form", () => {
  test.beforeEach(async ({ page }) => {
    // Stub the reserve Edge Function so submit succeeds without a real backend
    await page.route("**/functions/v1/reserve", (route) =>
      route.fulfill({ status: 201, body: JSON.stringify({ success: true }) })
    );
    await page.goto("/?demo=true");
    await page.waitForLoadState("networkidle");
    // Scroll to reservation section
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

  test("form shows success after valid submission", async ({ page }) => {
    const section = page.locator("#reservation");

    // Fill name
    await section.locator('input[type="text"]').first().fill("Max Mustermann");
    // Fill email
    await section.locator('input[type="email"]').fill("max@example.com");
    // Fill date — tomorrow in YYYY-MM-DD
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split("T")[0];
    await section.locator('input[type="date"]').fill(dateStr);
    // Select time
    await section.locator("select").first().selectOption("19:00");
    // Select guests
    await section.locator("select").nth(1).selectOption("2");

    await section.getByRole("button", { name: /Reservierung anfragen/i }).click();

    // Success state shows translated confirmation text
    await expect(
      section.getByText(/Anfrage gesendet/i)
    ).toBeVisible({ timeout: 8000 });
  });

  test("form blocks past dates client-side", async ({ page }) => {
    const section = page.locator("#reservation");
    const dateInput = section.locator('input[type="date"]');
    // min attribute must be today (no past dates allowed)
    const minAttr = await dateInput.getAttribute("min");
    const today = new Date().toISOString().split("T")[0];
    expect(minAttr).toBe(today);
  });
});
