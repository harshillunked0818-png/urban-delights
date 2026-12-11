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
