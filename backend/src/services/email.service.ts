import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { getEmailTransporter } from "../config/email.js";
import { renderRentalConfirmationEmail } from "../templates/rental-confirmation.template.js";

export type EmailDeliveryResult = "sent" | "skipped" | "failed";

export interface SendRentalConfirmationEmailResult {
  delivery: EmailDeliveryResult;
  message?: string;
  error?: unknown;
}

export type RentalConfirmationData = import("../templates/rental-confirmation.template.js").RentalConfirmationData;

/**
 * Sends a rental confirmation email to the customer.
 *
 * Best-effort delivery: SMTP failures are logged and returned as "failed"
 * without throwing, so checkout is never broken by email delivery.
 */
export async function sendRentalConfirmationEmail(
  data: RentalConfirmationData,
): Promise<SendRentalConfirmationEmailResult> {
  if (!data.customerEmail || data.customerEmail.trim().length === 0) {
    return { delivery: "skipped", message: "No customer email provided" };
  }

  const transporter = getEmailTransporter();
  if (!transporter) {
    return {
      delivery: "skipped",
      message: "Email notifications are disabled (EMAIL_ENABLED=false)",
    };
  }

  const { subject, html, text } = renderRentalConfirmationEmail(data);

  try {
    await transporter.sendMail({
      from: `${env.EMAIL_FROM_NAME} <${env.EMAIL_FROM_ADDRESS}>`,
      to: data.customerEmail,
      subject,
      html,
      text,
    });

    logger.info({ orderId: data.orderId }, "Rental confirmation email sent");
    return { delivery: "sent", message: "Confirmation email sent" };
  } catch (err) {
    logger.error(
      { orderId: data.orderId, err: err instanceof Error ? err.message : String(err) },
      "Failed to send rental confirmation email",
    );
    return {
      delivery: "failed",
      message: "Confirmation email delivery failed",
      error: err,
    };
  }
}
