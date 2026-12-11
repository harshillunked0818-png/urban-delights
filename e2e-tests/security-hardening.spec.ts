import { test, expect } from "@playwright/test";

/**
 * Regression coverage for the remaining security-hardening fixes:
 * - #5/#6: owner middleware enforces the verified-owner allowlist and
 *   same-origin CSRF checks on mutations.
 * - #7: rate limiting + input validation on public endpoints.
 * - #8: public settings no longer leak owner PII; auth-status no longer
 *   discloses owner existence; security headers are present.
 * - #2: payment claims require the capability token and never set `paid`.
 * - #3: server-side pricing ignores client-supplied prices/totals.
 */
test.describe("security hardening", () => {
  test("public settings strip owner PII", async ({ request }) => {
    const res = await request.get("/api/settings");
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    // Customers need these to pay:
    expect(body.upiId).toBeTruthy();
    expect(body.businessName).toBeTruthy();
    // Owner-only fields must not be exposed publicly:
    expect(body.ownerPhone).toBeUndefined();
    expect(body.accountHolderName).toBeUndefined();
    expect(body.accountNumber).toBeUndefined();
    expect(body.ifsc).toBeUndefined();
    expect(body.settlementNote).toBeUndefined();
  });

  test("auth-status reports open registration without owner details", async ({ request }) => {
    const res = await request.get("/api/auth-status");
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.registrationOpen).toBe(true);
    expect(body.isOwner).toBe(false);
    expect(body.hasAllowlistedOwners).toBeUndefined();
    expect(body.ownerCount).toBeUndefined();
  });

  test("security headers are present", async ({ request }) => {
    const res = await request.get("/api/settings");
    const headers = res.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBeTruthy();
    expect(headers["content-security-policy"]).toContain("frame-ancestors");
    // Tightened CSP: no wildcard connect/img exfiltration channels.
    const csp = headers["content-security-policy"] ?? "";
    expect(csp).not.toContain("connect-src 'self' https:");
    expect(csp).not.toContain("img-src 'self' data: blob: https:;");
    expect(csp).toContain("img-src 'self' data: blob: https://images.unsplash.com");
  });

  test("owner mutations reject cross-origin requests (CSRF)", async ({ request }) => {
    const res = await request.patch("/api/orders/ord-whatever", {
      data: { status: "completed" },
      headers: { origin: "https://evil.example.com" },
    });
    // Either the CSRF origin check (403) or the owner gate (401) must stop it —
    // never a success.
    expect([401, 403]).toContain(res.status());
  });

  test("waiter-call validation rejects bad type and oversized message", async ({ request }) => {
    const badType = await request.post("/api/waiter-calls", {
      data: { tableNumber: "T-01", type: "bogus-type" },
    });
    expect(badType.status()).toBe(400);

    const longMessage = await request.post("/api/waiter-calls", {
      data: { tableNumber: "T-01", type: "custom", message: "x".repeat(600) },
    });
    expect(longMessage.status()).toBe(400);

    const missingTable = await request.post("/api/waiter-calls", {
      data: { type: "water" },
    });
    expect(missingTable.status()).toBe(400);
  });

  test("order creation validates fields and ignores client prices", async ({ request }) => {
    // Oversized customer name must be rejected.
    const tooLong = await request.post("/api/orders", {
      data: {
        orderType: "delivery",
        customerName: "N".repeat(200),
        customerPhone: "9999999999",
        items: [{ menuItemId: "kf-main-1", quantity: 1 }],
      },
    });
    expect(tooLong.status()).toBe(400);

    // Tampered prices/totals must be ignored — server recomputes from menu.
    // kf-main-1 (Dal Kesari Makhani) is ₹240; 5% GST = ₹12; delivery ₹35
    // (subtotal ≤ ₹500) → total ₹287. Client claims ₹1.
    const res = await request.post("/api/orders", {
      data: {
        orderType: "delivery",
        customerName: "Price Tamperer",
        customerPhone: "9999999999",
        deliveryAddress: "1 Test Street",
        items: [{ menuItemId: "kf-main-1", quantity: 1, price: 1 }],
        subtotal: 1,
        tax: 0,
        deliveryFee: 0,
        discount: 0,
        total: 1,
        paymentMethod: "UPI / QR",
      },
    });
    expect(res.ok()).toBeTruthy();
    const created = await res.json();
    expect(created.items[0].price).toBe(240);
    expect(created.subtotal).toBe(240);
    expect(created.total).toBe(287);
  });

  test("payment claim requires capability token and never sets paid", async ({ request }) => {
    const createRes = await request.post("/api/orders", {
      data: {
        orderType: "dine-in",
        tableNumber: "T-01",
        customerName: "Claim Tester",
        customerPhone: "9999999999",
        items: [{ menuItemId: "kf-bev-2", quantity: 1 }],
        paymentMethod: "UPI / QR",
      },
    });
    expect(createRes.ok()).toBeTruthy();
    const created = await createRes.json();

    // No token → forbidden.
    const noToken = await request.post(`/api/orders/${created.id}/pay`, {
      data: { paymentId: "FAKE123456" },
    });
    expect(noToken.status()).toBe(403);

    // With token → recorded as `claimed`, never `paid`.
    const claim = await request.post(`/api/orders/${created.id}/pay`, {
      data: { paymentId: "FAKE123456", token: created.accessToken },
    });
    expect(claim.ok()).toBeTruthy();
    const claimed = await claim.json();
    expect(claimed.paymentStatus).toBe("claimed");
    expect(claimed.paymentStatus).not.toBe("paid");
  });

  test("order lookup is rate limited", async ({ request }) => {
    // 35 rapid lookups exceed the 30/min bucket; at least one must be 429.
    const attempts = Array.from({ length: 35 }, () =>
      request.get("/api/orders/ord-does-not-exist"),
    );
    const results = await Promise.all(attempts);
    const statuses = results.map((r) => r.status());
    expect(statuses).toContain(429);
  });

  test("rate limiting cannot be bypassed by rotating X-Forwarded-For", async ({ request }) => {
    // Each request carries a DIFFERENT fake first hop. The limiter keys on
    // the trusted/last hop (or platform IP), so rotating the spoofable
    // first hop must not grant unlimited attempts.
    const attempts = Array.from({ length: 35 }, (_, i) =>
      request.get("/api/orders/ord-does-not-exist", {
        headers: { "x-forwarded-for": `203.0.113.${i + 1}, 198.51.100.7` },
      }),
    );
    const results = await Promise.all(attempts);
    const statuses = results.map((r) => r.status());
    expect(statuses).toContain(429);
  });

  test("FIRSTBITE welcome code is single-use per phone number", async ({ request }) => {
    const phone = `98${String(Date.now()).slice(-8)}`;
    const payload = {
      orderType: "dine-in",
      tableNumber: "T-01",
      customerName: "Promo Tester",
      customerPhone: phone,
      items: [{ menuItemId: "kf-bev-2", quantity: 1 }],
      promoCode: "FIRSTBITE",
      paymentMethod: "UPI / QR",
    };
    const first = await request.post("/api/orders", { data: payload });
    expect(first.ok()).toBeTruthy();
    const second = await request.post("/api/orders", { data: payload });
    expect(second.status()).toBe(400);
  });

  test("public order view strips specialInstructions", async ({ request }) => {
    const createRes = await request.post("/api/orders", {
      data: {
        orderType: "dine-in",
        tableNumber: "T-02",
        customerName: "Instruction Tester",
        customerPhone: "9999999999",
        items: [
          {
            menuItemId: "kf-main-1",
            quantity: 1,
            specialInstructions: "Gate code 4321, call on arrival",
          },
        ],
        paymentMethod: "UPI / QR",
      },
    });
    expect(createRes.ok()).toBeTruthy();
    const created = await createRes.json();

    const pubRes = await request.get(`/api/orders/${created.id}`);
    expect(pubRes.ok()).toBeTruthy();
    const pub = await pubRes.json();
    for (const item of pub.items ?? []) {
      expect(item.specialInstructions).toBeUndefined();
    }
    // The creator (with token) still sees their own instructions.
    const fullRes = await request.get(`/api/orders/${created.id}`, {
      headers: { "x-order-token": created.accessToken },
    });
    const full = await fullRes.json();
    expect(full.items[0].specialInstructions).toContain("Gate code 4321");
  });
});
