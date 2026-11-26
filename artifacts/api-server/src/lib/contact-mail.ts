import nodemailer from "nodemailer";
import type { EnquiryInput } from "@workspace/api-zod";

export class MailUnavailable extends Error {}

export function mailConfiguration(config: NodeJS.ProcessEnv = process.env) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM, CONTACT_RECIPIENT } = config;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASSWORD || !SMTP_FROM ||
    CONTACT_RECIPIENT !== "info@uvmar.in" ||
    (config.NODE_ENV === "production" && (config.CONTACT_CHALLENGE_SECRET?.length ?? 0) < 32)) {
    throw new MailUnavailable("Email configuration is incomplete");
  }
  const port = Number(SMTP_PORT);
  if (port !== 465 && port !== 587) throw new MailUnavailable("Use authenticated TLS SMTP");
  return {
    host: SMTP_HOST, port, secure: port === 465, requireTLS: true,
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
    disableFileAccess: true, disableUrlAccess: true,
  };
}

export function contactMessage(enquiry: EnquiryInput, config: NodeJS.ProcessEnv = process.env) {
  // Revalidate configuration before constructing a fixed-recipient message.
  mailConfiguration(config);
  return {
    from: config.SMTP_FROM, to: "info@uvmar.in", replyTo: enquiry.email,
    subject: `UVMAR website enquiry — ${enquiry.service}`,
    text: [
      `Name: ${enquiry.name}`, `Email: ${enquiry.email}`, `Phone: ${enquiry.phone}`,
      `Purpose: ${enquiry.leadGeneration}`, `Service: ${enquiry.service}`, "", enquiry.message,
    ].join("\n"),
  };
}

export async function deliverContact(enquiry: EnquiryInput): Promise<void> {
  const transport = nodemailer.createTransport(mailConfiguration());
  try {
    const result = await transport.sendMail(contactMessage(enquiry));
    if (!result.accepted?.length || result.rejected?.length) throw new Error("Mail not accepted");
  } finally {
    transport.close();
  }
}
