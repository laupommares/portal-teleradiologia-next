export function formatPatientName(name: string | null | undefined): string {
  if (name === null || name === undefined) return "-";
  return name
    .replaceAll("^", " ")
    .toLocaleLowerCase("es")
    .replace(/(^|[^\p{L}\p{M}\p{N}'’])(\p{L})/gu, (_, before: string, letter: string) => before + letter.toLocaleUpperCase("es"));
}

export function initials(...words: string[]): string {
  return words
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => [...word][0]!.toLocaleUpperCase("es"))
    .join("");
}
