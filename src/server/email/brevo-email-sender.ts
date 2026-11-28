import "server-only";

import type { VerificationPurpose } from "@/server/domain/verification";

type VerificationEmail = {
  payload: { challengeId: string; code: string; purpose: VerificationPurpose };
  recipient: string;
};

export class BrevoEmailSender {
  async send(item: VerificationEmail) {
    const apiKey = process.env.BREVO_API_KEY;
    const senderEmail = process.env.BREVO_SENDER_EMAIL;
    const senderName = process.env.BREVO_SENDER_NAME;

    if (!apiKey || !senderEmail) {
      if (process.env.NODE_ENV !== "production") {
        console.info(`[Bill Bee email preview] ${item.payload.purpose} for ${item.recipient}: ${item.payload.code}`);
        return;
      }
      throw new Error("Email delivery is not configured");
    }

    const isConfirmation = item.payload.purpose === "EMAIL_CONFIRMATION";
    const applicationUrl = process.env.APP_URL ?? "http://localhost:3000";
    const actionUrl = isConfirmation
      ? `${applicationUrl}/verify?challenge=${encodeURIComponent(item.payload.challengeId)}`
      : `${applicationUrl}/reset-password?challenge=${encodeURIComponent(item.payload.challengeId)}`;
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      body: JSON.stringify({
        sender: {
          email: senderEmail,
          ...(senderName ? { name: senderName } : {}),
        },
        subject: isConfirmation ? "Confirm your Bill Bee email" : "Reset your Bill Bee password",
        textContent: `Your Bill Bee code is ${item.payload.code}. It expires in five minutes. Continue at ${actionUrl}`,
        to: [{ email: item.recipient }],
      }),
      headers: {
        accept: "application/json",
        "api-key": apiKey,
        "content-type": "application/json",
      },
      method: "POST",
    });

    if (!response.ok) throw new Error("Email provider rejected the request");
  }
}
