import { z } from "zod";

const schema = z.object({
  APP_URL: z.url().transform((value) => value.replace(/\/$/, "")),
  APP_TIMEZONE: z.string().default("America/Argentina/Buenos_Aires"),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  S3_ENDPOINT: z.string().min(1),
  S3_REGION: z.string().default("us-east-1"),
  S3_BUCKET: z.string().min(1),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  ORTHANC_URL: z.url().transform((value) => value.replace(/\/$/, "")),
  ORTHANC_USER: z.string().default(""),
  ORTHANC_PASSWORD: z.string().default(""),
  ORTHANC_DICOMWEB_PATH: z.string().default("/visor/dicom-web"),
  MAIL_DRIVER: z.enum(["smtp", "sendgrid"]).default("smtp"),
  MAIL_FROM_ADDRESS: z.string().min(1),
  MAIL_FROM_NAME: z.string().default(""),
  SMTP_URL: z.string().default(""),
  SENDGRID_API_KEY: z.string().default(""),
  OPERATOR_EMAILS: z.string().default("").transform((value) => value.split(",").map((email) => email.trim().toLowerCase()).filter(Boolean)),
  TRUST_PROXY: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
});

type Env = z.infer<typeof schema>;
let cached: Env | undefined;

/** Se valida al primer uso, no al importar: `next build` corre sin variables de entorno. */
export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) throw new Error(`Faltan o son inválidas las variables: ${parsed.error.issues.map((issue) => issue.path.join(".")).join(", ")}`);
  return (cached = parsed.data);
}
