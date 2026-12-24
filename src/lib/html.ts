const ENTITIES: Record<string, string> = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

export function visibleText(html: string): string {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
      if (code[0] === "#") {
        const point = code[1]?.toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
        return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : "";
      }
      return ENTITIES[code.toLowerCase()] ?? match;
    })
    .replaceAll("\u00a0", " ")
    .trim();
}

/** Devuelve el mensaje de error, o null si el contenido alcanza el mínimo de texto visible. */
export function visibleTextError(html: string, min: number, emptyMessage: string, shortMessage: string): string | null {
  const text = visibleText(html);
  if (text === "") return emptyMessage;
  return [...text].length < min ? shortMessage : null;
}
