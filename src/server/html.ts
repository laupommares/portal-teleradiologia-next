import { DomUtils, parseDocument } from "htmlparser2";
import sanitizeHtml from "sanitize-html";

import { visibleText } from "@/lib/html";

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["p", "strong", "em", "u", "ul", "ol", "li", "a", "br", "div", "span"],
  allowedAttributes: { a: ["href", "rel"] },
  allowedSchemes: ["http", "https", "mailto"],
  allowProtocolRelative: false,
  transformTags: { a: (tagName, { href }) => ({ tagName, attribs: { ...(href ? { href } : {}), rel: "nofollow" } }) },
};

const BLOCKS = new Set(["p", "div", "ul", "ol", "li"]);
const URL_PATTERN = /\bhttps?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)]/g;

/** Mismo resultado que HTMLPurifier en la referencia: etiquetas permitidas, párrafos en la raíz, enlaces y nofollow. */
export function sanitizeReport(html: string): string {
  const root = parseDocument(sanitizeHtml(html, OPTIONS));
  let inline = "";
  let output = "";
  const flush = () => {
    if (visibleText(inline)) output += inline.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean).map((part) => `<p>${part}</p>`).join("");
    inline = "";
  };
  for (const node of root.children) {
    const text = DomUtils.getOuterHTML(node);
    if ("name" in node && BLOCKS.has(String(node.name))) {
      flush();
      output += text;
    } else {
      inline += text;
    }
  }
  flush();
  return linkify(output);
}

function linkify(html: string): string {
  let depth = 0;
  return html
    .split(/(<[^>]+>)/)
    .map((part) => {
      if (/^<a[\s>]/i.test(part)) depth++;
      else if (/^<\/a>/i.test(part)) depth--;
      else if (depth === 0 && !part.startsWith("<")) return part.replace(URL_PATTERN, (url) => `<a href="${url}" rel="nofollow">${url}</a>`);
      return part;
    })
    .join("");
}
