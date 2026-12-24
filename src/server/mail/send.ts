import nodemailer, { type Transporter } from "nodemailer";

import { env } from "../env";
import type { Outgoing } from "./compose";

let smtp: Transporter | undefined;

export async function sendMail({ to, subject, html, text }: Outgoing) {
  const { MAIL_DRIVER, MAIL_FROM_ADDRESS: address, MAIL_FROM_NAME: name, SMTP_URL, SENDGRID_API_KEY } = env();
  if (MAIL_DRIVER === "smtp") {
    smtp ??= nodemailer.createTransport(SMTP_URL);
    await smtp.sendMail({ from: { address, name }, to, subject, html, text });
    return;
  }
  const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
    method: "POST",
    headers: { authorization: `Bearer ${SENDGRID_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }], subject }],
      from: { email: address, name },
      content: [
        { type: "text/plain", value: text },
        { type: "text/html", value: html },
      ],
      // Sin reescritura de enlaces: llevan permisos de un solo uso.
      tracking_settings: { click_tracking: { enable: false }, open_tracking: { enable: false } },
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`SendGrid respondió ${response.status}`);
}
