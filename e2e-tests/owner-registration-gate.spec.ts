import { test, expect } from "@playwright/test";

/**
 * Regression coverage for fully open Owner Console access:
 * - Registration is open: anyone may create an account and sign in.
 * - The console page itself renders for everyone (no login gate).
 * - Owner-only API endpoints still reject unauthenticated requests.
 */
test.describe("owner console (open access)", () => {
  test("auth-status reports registration open", async ({ request }) => {
    const res = await request.get("/api/auth-status");
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.registrationOpen).toBe(true);
    expect(body.isOwner).toBe(false);
  });

  test("owner settings endpoint rejects unauthenticated requests", async ({
    request,
  }) => {
    const res = await request.get("/api/owner/settings");
    expect(res.status()).toBe(401);
  });

  test("owner console page renders without sign-in", async ({ page }) => {
    await page.goto("/owner");
    await expect(page.getByText("Owner Console", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Live Orders")).toBeVisible();
  });
});
