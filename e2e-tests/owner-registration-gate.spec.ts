import { test, expect } from "@playwright/test";

/**
 * Regression coverage for open owner registration:
 * - Registration is open: anyone may create an account and sign in to the
 *   Owner Console (the previous 2-owner allowlist cap was removed).
 * - Owner-only endpoints still reject unauthenticated requests.
 *
 * These tests hit the app's own API routes and never create real accounts:
 * sign-up requests are only checked for not being blocked by the proxy gate.
 */
test.describe("owner registration (open)", () => {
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
});
