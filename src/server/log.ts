type Fields = Record<string, string | number | boolean | null | undefined | (string | number)[]>;

/** Registro en JSON. Solo identificadores internos: nunca nombres, correos ni datos de pacientes. */
function write(level: "info" | "warn" | "error", event: string, fields: Fields = {}) {
  if (process.env.NODE_ENV === "test") return;
  const line = JSON.stringify({ time: new Date().toISOString(), level, event, ...fields });
  if (level === "error") console.error(line);
  else console.log(line);
}

/** El mensaje de un error de MySQL puede incluir valores: se registra solo su tipo, código y origen. */
export function errorFields(error: unknown): Fields {
  if (!(error instanceof Error)) return { error: "desconocido" };
  const cause = error.cause as { code?: string } | undefined;
  const code = (error as { code?: string }).code ?? cause?.code;
  return { error: error.name, code, at: error.stack?.split("\n").find((line) => line.includes("/src/") || line.includes(".next"))?.trim() };
}

export const log = {
  info: (event: string, fields?: Fields) => write("info", event, fields),
  warn: (event: string, fields?: Fields) => write("warn", event, fields),
  error: (event: string, error: unknown, fields?: Fields) => write("error", event, { ...errorFields(error), ...fields }),
};
