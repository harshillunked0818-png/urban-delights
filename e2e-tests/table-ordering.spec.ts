import { test, expect } from "@playwright/test";

/**
 * Critical journey: a dine-in customer scans a table QR stand, lands on the
 * table page, browses the menu, adds a dish, checks out, pays via UPI
 * (entering the reference ID), and sees the order confirmation.
 */
test("customer can order from a table QR and pay via UPI", async ({ page }) => {
  test.setTimeout(60_000);

  // 1. Customer lands on the table page (as if they scanned the QR stand)
  await page.goto("/table/T-04");
  await expect(
    page.getByRole("heading", { name: /Welcome to Urban Delights/i })
  ).toBeVisible();
  await expect(page.getByText("Table T-04", { exact: true })).toBeVisible();

  // 2. Browse the full menu
  await page
    .getByRole("button", { name: /Browse Full Menu & Order/i })
    .click();
  await expect(page).toHaveURL(/\/menu/);
  await expect(
    page.getByRole("heading", { name: "Our Menu" })
  ).toBeVisible();

  // 3. Add the first dish to the cart — the cart drawer opens
  await page.getByRole("button", { name: /^Add$/ }).first().click();
  await expect(page.getByText("Review Your Order")).toBeVisible();

  // 4. Proceed to checkout
  await page.getByRole("button", { name: /Proceed to Checkout/i }).click();
  await expect(page).toHaveURL(/\/checkout/);
  await expect(page.getByText("Your Details")).toBeVisible();

  // 5. Fill in customer details and place the order
  await page.getByLabel("Full Name").fill("Test Customer");
  await page.getByLabel("Phone Number").fill("+91 98765 43210");
  await page.getByRole("button", { name: /^Place Order$/ }).click();

  // 6. Payment page — UPI is the default method, money goes to the owner
  await expect(page).toHaveURL(/\/payment\//);
  await expect(
    page.getByRole("heading", { name: /Secure Payment/i })
  ).toBeVisible();
  await expect(page.getByText(/Paying/).first()).toBeVisible();

  // 7. Confirm payment with a UPI reference ID
  await page.getByRole("button", { name: /Pay Now/i }).click();
  await expect(page.getByText(/Paid\? Enter UPI reference ID/i)).toBeVisible();
  await page.getByPlaceholder("e.g. 412345678901").fill("412345678901");
  await page.getByRole("button", { name: /I've Paid/i }).click();

  // 8. Order confirmation screen with a UD- order number
  await expect(page).toHaveURL(/\/order-success\//);
  await expect(
    page.getByRole("heading", { name: /Order Confirmed!/i })
  ).toBeVisible();
  await expect(page.getByText(/UD-\d+/).first()).toBeVisible();
});
