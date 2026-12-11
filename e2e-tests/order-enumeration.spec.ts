import { test, expect } from "@playwright/test";

/**
 * Regression test for the unauthenticated order-enumeration PII leak.
 *
 * Before the fix, `GET /api/orders/UD-1000` … `UD-9999` returned the full
 * order (customer name, phone, delivery address, payment refs) to anyone.
 * Now:
 *  - the 4-digit order number is never a public lookup key (404),
 *  - an unauthenticated lookup by internal id returns only the stripped
 *    public view (status/items/total — no PII),
 *  - the creator's capability token unlocks the full record.
 */
test.describe("order enumeration hardening", () => {
  test("order number is not a public lookup key and public view strips PII", async ({ request }) => {
    // Create an order through the app's own API (server-side pricing).
    const createRes = await request.post("/api/orders", {
      data: {
        orderType: "delivery",
        customerName: "Enumeration Victim",
        customerPhone: "9999999999",
        deliveryAddress: "1 Secret Lane, Hidden Town",
        items: [{ menuItemId: "kf-main-1", quantity: 1 }],
        paymentMethod: "UPI / QR",
      },
    });
    expect(createRes.ok()).toBeTruthy();
    const created = await createRes.json();
    expect(created.id).toBeTruthy();
    expect(created.orderNumber).toMatch(/^UD-\d{4}$/);
    expect(created.accessToken).toBeTruthy();

    // 1. The guessable order number must NOT resolve publicly.
    const byNumber = await request.get(`/api/orders/${created.orderNumber}`);
    expect(byNumber.status()).toBe(404);

    // 2. Unauthenticated lookup by internal id returns the stripped view:
    //    status/items/total only — no name, phone, address or payment refs.
    const pubRes = await request.get(`/api/orders/${created.id}`);
    expect(pubRes.ok()).toBeTruthy();
    const pub = await pubRes.json();
    expect(pub.status).toBeTruthy();
    expect(pub.total).toBeGreaterThan(0);
    expect(pub.customerName).toBeUndefined();
    expect(pub.customerPhone).toBeUndefined();
    expect(pub.deliveryAddress).toBeUndefined();
    expect(pub.paymentId).toBeUndefined();
    expect(pub.paidToUpiId).toBeUndefined();
    expect(pub.accessToken).toBeUndefined();
    // Free-text special instructions (gate codes etc.) must never leak publicly.
    for (const item of pub.items ?? []) {
      expect(item.specialInstructions).toBeUndefined();
    }

    // 3. The creator's capability token (sent in a header, never the URL)
    //    unlocks the full record.
    const fullRes = await request.get(`/api/orders/${created.id}`, {
      headers: { "x-order-token": created.accessToken },
    });
    expect(fullRes.ok()).toBeTruthy();
    const full = await fullRes.json();
    expect(full.customerName).toBe("Enumeration Victim");
    expect(full.customerPhone).toBe("9999999999");
    expect(full.deliveryAddress).toContain("Secret Lane");
  });
});
