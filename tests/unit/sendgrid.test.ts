import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("arma el pedido a SendGrid y falla si lo rechaza", async () => {
  vi.stubEnv("MAIL_DRIVER", "sendgrid");
  vi.stubEnv("SENDGRID_API_KEY", "clave-ficticia");
  const request = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(null, { status: 202 })).mockResolvedValueOnce(new Response("detalle", { status: 401 }));
  vi.stubGlobal("fetch", request);
  const { sendMail } = await import("@/server/mail/send");
  const mail = { to: "destino@example.test", subject: "Asunto", html: "<p>Hola</p>", text: "Hola" };
  await sendMail(mail);
  const [url, init] = request.mock.calls[0]!;
  expect(url).toBe("https://api.sendgrid.com/v3/mail/send");
  expect(init!.headers).toMatchObject({ authorization: "Bearer clave-ficticia" });
  expect(JSON.parse(init!.body as string)).toMatchObject({ personalizations: [{ to: [{ email: mail.to }], subject: "Asunto" }], from: { email: "portal@example.test" } });
  await expect(sendMail(mail)).rejects.toThrow("SendGrid respondió 401");
});
