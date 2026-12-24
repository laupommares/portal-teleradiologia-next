import { brand } from "@/config/brand";

export type Mail = { subject: string; html: string; text: string };

type Parts = {
  subject: string;
  heading: string;
  paragraphs: string[];
  details?: [string, string][];
  button: { label: string; url: string };
  note?: string;
};

const escape = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
const FOOTER = "Este correo se envió automáticamente. Las respuestas a esta dirección no se reciben.";

export function renderMail({ subject, heading, paragraphs, details = [], button, note }: Parts): Mail {
  const accent = escape(brand.accent);
  const html = `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8" /><title>${escape(subject)}</title></head>
<body style="background-color: #F4F8FA; font-family: 'Inter', sans-serif; font-size: 16px; color: #333333; padding: 40px;">
<div style="max-width: 600px; margin: 0 auto; background-color: #FFFFFF; padding: 32px; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
<h2 style="color: ${accent}; margin-bottom: 24px;">${escape(heading)}</h2>
${paragraphs.map((text) => `<p style="margin-bottom: 16px;">${escape(text)}</p>`).join("\n")}
${details.length ? `<ul style="margin-bottom: 24px; padding-left: 18px; color: #555555;">${details.map(([label, value]) => `<li><strong>${escape(label)}:</strong> ${escape(value)}</li>`).join("")}</ul>` : ""}
<a href="${escape(button.url)}" style="display: inline-block; background-color: ${accent}; color: #FFFFFF; text-decoration: none; padding: 14px 24px; border-radius: 8px; font-weight: bold;">${escape(button.label)}</a>
${note ? `<p style="font-size: 14px; color: #6D6D6D; margin-top: 32px;">${escape(note)}</p>` : ""}
<p style="font-size: 13px; color: #999999; margin-top: 32px;">${FOOTER}</p>
</div>
</body>
</html>`;
  const text = [heading, ...paragraphs, ...details.map(([label, value]) => `${label}: ${value}`), `${button.label}: ${button.url}`, note, FOOTER].filter(Boolean).join("\n\n");
  return { subject, html, text };
}
