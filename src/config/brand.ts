/** Marca provisoria: todo se cambia por variables de entorno, sin tocar código. */
export const brand = {
  get name() {
    return process.env.BRAND_NAME || "Portal de Imágenes";
  },
  get accent() {
    return process.env.BRAND_ACCENT || "#04798B";
  },
  get accentHover() {
    return process.env.BRAND_ACCENT_HOVER || "#035C6D";
  },
};
