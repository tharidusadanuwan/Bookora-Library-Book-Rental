import { RENTAL_CONFIG } from "../config/pricing.config.js";

export interface RentalConfirmationData {
  customerName: string;
  customerEmail: string;
  orderId: string;
  orderDate: Date | string;
  orderStatus: string;
  bookTitles: string[];
  bookFormats: string[];
  quantities: number[];
  rentalFees: number[];
  refundableDeposits: number[];
  totalAmount: number;
  currency: string;
  paymentMethod: string;
  paymentStatus: string;
  rentalDate?: Date | string | null;
  dueDate?: Date | string | null;
  rentalPeriodDays: number;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatLKR(minorUnits: number): string {
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(minorUnits / 100);
}

function formatDateColombo(date?: Date | string | null): string | null {
  if (!date) return null;
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en-LK", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function friendlyStatus(status: string): string {
  if (status === "PENDING_COLLECTION") return "Pending Collection";
  if (status === "ACTIVE") return "Active";
  if (status === "RETURNED") return "Returned";
  if (status === "CANCELLED") return "Cancelled";
  return status;
}

function friendlyPaymentMethod(method: string): string {
  if (method === "MOCK_CARD") return "Mock Card";
  if (method === "CASH_ON_COLLECTION") return "Cash on Collection";
  return method;
}

function friendlyPaymentStatus(status: string): string {
  if (status === "PAID") return "Paid";
  if (status === "PENDING") return "Pending";
  if (status === "FAILED") return "Failed";
  if (status === "REFUNDED") return "Refunded";
  if (status === "PARTIALLY_REFUNDED") return "Partially Refunded";
  if (status === "VOIDED") return "Voided";
  return status;
}

export function renderRentalConfirmationEmail(data: RentalConfirmationData): RenderedEmail {
  const customerName = escapeHtml(data.customerName);
  const orderStatusLabel = friendlyStatus(data.orderStatus);
  const orderDate = formatDateColombo(data.orderDate) ?? String(data.orderDate);
  const rentalDate = formatDateColombo(data.rentalDate);
  const dueDate = formatDateColombo(data.dueDate);
  const rentalPeriodDays = data.rentalPeriodDays ?? RENTAL_CONFIG.rentalPeriodDays;
  const totalAmount = formatLKR(data.totalAmount);
  const paymentMethodLabel = friendlyPaymentMethod(data.paymentMethod);
  const paymentStatusLabel = friendlyPaymentStatus(data.paymentStatus);

  const rowsHtml = data.bookTitles
    .map(
      (title, i) => `
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #e5e7eb;">${escapeHtml(title)}</td>
        <td style="padding:8px 0;border-bottom:1px solid #e5e7eb;text-align:right;">${escapeHtml(data.bookFormats[i] ?? "")}</td>
        <td style="padding:8px 0;border-bottom:1px solid #e5e7eb;text-align:right;">${data.quantities[i] ?? 0}</td>
        <td style="padding:8px 0;border-bottom:1px solid #e5e7eb;text-align:right;">${formatLKR(data.rentalFees[i] ?? 0)}</td>
        <td style="padding:8px 0;border-bottom:1px solid #e5e7eb;text-align:right;">${formatLKR(data.refundableDeposits[i] ?? 0)}</td>
      </tr>
    `,
    )
    .join("");

  const rowsText = data.bookTitles
    .map(
      (title, i) =>
        `  - ${title} (${data.bookFormats[i] ?? ""}) x${data.quantities[i] ?? 0} — Rental fee ${formatLKR(data.rentalFees[i] ?? 0)}, Deposit ${formatLKR(data.refundableDeposits[i] ?? 0)}`,
    )
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Rental Order Confirmed — Bookora</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f7f8;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f5f7f8;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#ffffff;border-radius:8px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td align="center" style="background-color:#0e4b53;padding:24px;">
              <h1 style="color:#ffffff;margin:0;font-size:24px;font-weight:bold;">Bookora</h1>
              <p style="color:#c4d7d1;margin:4px 0 0;font-size:14px;">Library &amp; Book Rental</p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:24px;color:#1f2933;font-size:14px;line-height:1.6;">
              <h2 style="color:#0e4b53;margin:0 0 16px;font-size:22px;font-weight:bold;">Rental Order Confirmed</h2>
              <p style="margin:0 0 12px;">Hello <strong>${customerName}</strong>,</p>
              <p style="margin:0 0 16px;">Your rental order has been confirmed. Here are the details of your rental:</p>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:16px;">
                <tr><td style="padding:6px 0;color:#6b7280;">Order ID</td><td align="right" style="padding:6px 0;"><strong>${escapeHtml(data.orderId)}</strong></td></tr>
                <tr><td style="padding:6px 0;color:#6b7280;">Order Date</td><td align="right" style="padding:6px 0;">${escapeHtml(orderDate)}</td></tr>
                <tr><td style="padding:6px 0;color:#6b7280;">Order Status</td><td align="right" style="padding:6px 0;"><strong style="color:#0f6e6a;">${escapeHtml(orderStatusLabel)}</strong></td></tr>
                <tr><td style="padding:6px 0;color:#6b7280;">Payment Method</td><td align="right" style="padding:6px 0;">${escapeHtml(paymentMethodLabel)}</td></tr>
                <tr><td style="padding:6px 0;color:#6b7280;">Payment Status</td><td align="right" style="padding:6px 0;"><strong>${escapeHtml(paymentStatusLabel)}</strong></td></tr>
              </table>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:16px;">
                <thead>
                  <tr style="background-color:#0f6e6a;">
                    <th style="padding:8px;text-align:left;color:#ffffff;font-size:12px;">Book</th>
                    <th style="padding:8px;text-align:right;color:#ffffff;font-size:12px;">Format</th>
                    <th style="padding:8px;text-align:right;color:#ffffff;font-size:12px;">Qty</th>
                    <th style="padding:8px;text-align:right;color:#ffffff;font-size:12px;">Rental Fee</th>
                    <th style="padding:8px;text-align:right;color:#ffffff;font-size:12px;">Deposit</th>
                  </tr>
                </thead>
                <tbody>
                  ${rowsHtml}
                </tbody>
              </table>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:16px;">
                <tr>
                  <td style="padding:6px 0;color:#6b7280;">Total Rental Fees</td>
                  <td align="right" style="padding:6px 0;"><strong>${formatLKR(data.rentalFees.reduce((sum, v) => sum + (v ?? 0), 0))}</strong></td>
                </tr>
                <tr>
                  <td style="padding:6px 0;color:#6b7280;">Total Refundable Deposits</td>
                  <td align="right" style="padding:6px 0;"><strong>${formatLKR(data.refundableDeposits.reduce((sum, v) => sum + (v ?? 0), 0))}</strong></td>
                </tr>
                <tr style="background-color:#c4d7d1;">
                  <td style="padding:8px 0;color:#0e4b53;font-weight:bold;">Total Amount</td>
                  <td align="right" style="padding:8px 0;color:#0e4b53;font-weight:bold;"><strong>${totalAmount}</strong></td>
                </tr>
              </table>

              ${
                data.orderStatus === "PENDING_COLLECTION"
                  ? `
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:16px;">
                <tr><td style="padding:6px 0;color:#6b7280;">Rental Date</td><td align="right" style="padding:6px 0;"><em>Awaiting collection</em></td></tr>
                <tr><td style="padding:6px 0;color:#6b7280;">Due Date</td><td align="right" style="padding:6px 0;"><em>Assigned on collection</em></td></tr>
              </table>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:16px;background-color:#f5f7f8;border-radius:6px;padding:14px;">
                <tr>
                  <td style="color:#0e4b53;font-size:14px;">
                    <strong>Collection Notice</strong><br>
                    Your order is pending collection. The rental period of ${rentalPeriodDays} days begins when you collect the books from the library. Your rental and due dates will be assigned at collection.
                  </td>
                </tr>
              </table>
              `
                  : `
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:16px;">
                ${rentalDate ? `<tr><td style="padding:6px 0;color:#6b7280;">Rental Date</td><td align="right" style="padding:6px 0;">${escapeHtml(rentalDate)}</td></tr>` : ""}
                ${dueDate ? `<tr><td style="padding:6px 0;color:#6b7280;">Due Date</td><td align="right" style="padding:6px 0;"><strong>${escapeHtml(dueDate)}</strong></td></tr>` : ""}
              </table>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:16px;background-color:#f5f7f8;border-radius:6px;padding:14px;">
                <tr>
                  <td style="color:#0e4b53;font-size:14px;">
                    <strong>Collection and Return</strong><br>
                    Please collect your books from the library circulation desk. Return all books by the due date shown above to avoid late fees. Your refundable deposit will be processed after the books are returned and inspected.
                  </td>
                </tr>
              </table>
              `
              }

              <p style="margin:0 0 12px;">Thank you for renting with Bookora.</p>
              <p style="margin:0;color:#6b7280;font-size:12px;">If you have any questions, contact the library help desk.</p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td align="center" style="background-color:#f5f7f8;padding:20px;color:#6b7280;font-size:12px;">
              <p style="margin:0;">Bookora — Library &amp; Book Rental</p>
              <p style="margin:4px 0 0;font-size:11px;">This is an automated confirmation. Please do not reply to this email.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `Bookora — Rental Order Confirmed

Hello ${data.customerName},

Your rental order has been confirmed. Here are the details:

Order ID: ${escapeHtml(data.orderId)}
Order Date: ${escapeHtml(orderDate)}
Order Status: ${escapeHtml(orderStatusLabel)}
Payment Method: ${escapeHtml(paymentMethodLabel)}
Payment Status: ${escapeHtml(paymentStatusLabel)}

Books:
${rowsText}

Total Rental Fees: ${formatLKR(data.rentalFees.reduce((sum, v) => sum + (v ?? 0), 0))}
Total Refundable Deposits: ${formatLKR(data.refundableDeposits.reduce((sum, v) => sum + (v ?? 0), 0))}
Total Amount: ${totalAmount}
${data.orderStatus === "PENDING_COLLECTION"
    ? `Rental Date: Awaiting collection\nDue Date: Assigned on collection\nYour order is pending collection. The rental period of ${rentalPeriodDays} days begins when you collect the books from the library.\n`
    : rentalDate || dueDate
    ? `${rentalDate ? `Rental Date: ${escapeHtml(rentalDate)}\n` : ""}${dueDate ? `Due Date: ${escapeHtml(dueDate)}\n` : ""}${!dueDate ? "Please return your books by the due date shown above to avoid late fees.\n" : ""}`
    : ""}
${data.orderStatus === "ACTIVE" ? "Please return your books by the due date to avoid late fees. Your refundable deposit will be processed after return.\n" : ""}

Thank you for renting with Bookora.
Bookora — Library & Book Rental`;

  return { subject: `Bookora — Rental Order Confirmed (${escapeHtml(data.orderId)})`, html, text };
}
