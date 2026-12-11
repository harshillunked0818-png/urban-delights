import { test, expect } from "@playwright/test";

/**
 * Regression coverage for the owner-registration security fix:
 * - Public sign-up is closed: only allowlisted owner emails may register.
 * - The gate covers every sign-up path, not just /sign-up/email.
 * - Social sign-in (which auto-creates accounts) is blocked outright.
 * - Owner-only endpoints reject unauthenticated requests.
 *
 * These tests hit the app's own API routes and never create real accounts:
 * non-allowlisted sign-ups must be rejected by the proxy before forwarding.
 */
test.describe("owner registration gate", () => {
  test("rejects sign-up for a non-allowlisted email", async ({ request }) => {
    const res = await request.post("/api/auth/sign-up/email", {
      data: {
        email: "attacker@example.com",
        password: "attacker-password-123",
        name: "Attacker",
      },
    });
    expect(res.status()).toBe(403);
    const body = await res.json();
    expect(body.code).toBe("OWNER_REGISTRATION_CLOSED");
  });

  test("rejects concurrent sign-ups for non-allowlisted emails (no count race)", async ({
    request,
  }) => {
    const attempts = Array.from({ length: 5 }, (_, i) =>
      request.post("/api/auth/sign-up/email", {
        data: {
          email: `attacker${i}@example.com`,
          password: "attacker-password-123",
          name: `Attacker ${i}`,
        },
      }),
    );
    const results = await Promise.all(attempts);
    for (const res of results) {
      expect(res.status()).toBe(403);
    }
  });

  test("blocks social sign-in, which would auto-create an account", async ({
    request,
  }) => {
    const res = await request.post("/api/auth/sign-in/social", {
      data: { provider: "google" },
    });
    expect(res.status()).toBe(403);
    const body = await res.json();
    expect(body.code).toBe("OWNER_REGISTRATION_CLOSED");
  });

  test("rejects encoded / duplicate-slash sign-up path variants", async ({ request }) => {
    // Variants that a naive prefix check misses but an upstream server may
    // normalize to the sign-up handler must fail closed (403), never forward.
    for (const path of [
      "/api/auth/sign-up%2Femail",
      "/api/auth//sign-up/email",
      "/api/auth/sign-up%252Femail",
    ]) {
      const res = await request.post(path, {
        data: {
          email: "attacker@example.com",
          password: "attacker-password-123",
          name: "Attacker",
        },
      });
      expect(res.status(), path).toBe(403);
    }
  });

  test("blocks other account-creating paths (magic link / OTP / phone)", async ({ request }) => {
    for (const path of [
      "/api/auth/magic-link",
      "/api/auth/sign-in/magic-link",
      "/api/auth/email-otp/sign-in",
      "/api/auth/phone-number/send-otp",
    ]) {
      const res = await request.post(path, {
        data: { email: "attacker@example.com", phoneNumber: "+919999999999" },
      });
      expect(res.status(), path).toBe(403);
    }
  });

  test("owner settings endpoint rejects unauthenticated requests", async ({
    request,
  }) => {
    const res = await request.get("/api/owner/settings");
    expect(res.status()).toBe(401);
  });

  test("auth-status reports registration closed", async ({ request }) => {
    const res = await request.get("/api/auth-status");
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.registrationOpen).toBe(false);
    expect(body.isOwner).toBe(false);
  });
});
