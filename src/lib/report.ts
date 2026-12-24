import { visibleTextError } from "./html";

export const reportError = (html: string) => visibleTextError(html, 10, "El informe es obligatorio.", "El informe debe tener al menos 10 caracteres.");

export const templateContentError = (html: string) =>
  visibleTextError(html, 10, "El contenido es obligatorio.", "El contenido debe tener al menos 10 caracteres.");
