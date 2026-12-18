import { describe, it, expect } from "@jest/globals";
import { renderRentalConfirmationEmail } from "../../src/templates/rental-confirmation.template.js";
import { sendRentalConfirmationEmail } from "../../src/services/email.service.js";
import { env } from "../../src/config/env.js";

describe("Email Template & Service (Phase 21)", () => {
  const sampleData = {
    customerName: "John <script>alert(1)</script>",
    customerEmail: "john@example.com",
    orderId: "6507f1f77bcf86cd79943901",
    orderDate: new Date("2026-12-18T10:00:00.000Z"),
    orderStatus: "PENDING_COLLECTION",
    bookTitles: ["The Great Gatsby & Co."],
    bookFormats: ["Hardcover"],
    quantities: [1],
    rentalFees: [35000],
    refundableDeposits: [25000],
    totalAmount: 60000,
    currency: "LKR",
    paymentMethod: "MOCK_CARD",
    paymentStatus: "PAID",
    rentalPeriodDays: 14,
  };

  it("renders email template, formats currency correctly, and escapes HTML", () => {
    const rendered = renderRentalConfirmationEmail(sampleData);

    expect(rendered.subject).toContain("6507f1f77bcf86cd79943901");
    // Escaping check
    expect(rendered.html).not.toContain("<script>alert(1)</script>");
    expect(rendered.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(rendered.html).toContain("LKR");
    expect(rendered.html).toContain("350.00");
    expect(rendered.html).toContain("Pending Collection");
    expect(rendered.text).toContain("The Great Gatsby & Co.");
  });

  it("renders active rental email content correctly when order status is ACTIVE", () => {
    const activeData = {
      ...sampleData,
      orderStatus: "ACTIVE",
      rentalDate: new Date("2026-12-18T12:00:00.000Z"),
      dueDate: new Date("2027-01-01T12:00:00.000Z"),
    };
    const rendered = renderRentalConfirmationEmail(activeData);
    expect(rendered.html).toContain("Active");
    expect(rendered.html).toContain("Rental Date");
    expect(rendered.html).toContain("Due Date");
  });

  it("skips email sending gracefully when EMAIL_ENABLED is false", async () => {
    const original = env.EMAIL_ENABLED;
    (env as { EMAIL_ENABLED: boolean }).EMAIL_ENABLED = false;

    const result = await sendRentalConfirmationEmail(sampleData);
    expect(result.delivery).toBe("skipped");
    expect(result.message).toContain("disabled");

    (env as { EMAIL_ENABLED: boolean }).EMAIL_ENABLED = original;
  });

  it("skips email when customerEmail is missing or empty", async () => {
    const result = await sendRentalConfirmationEmail({
      ...sampleData,
      customerEmail: "",
    });
    expect(result.delivery).toBe("skipped");
    expect(result.message).toContain("No customer email");
  });
});
