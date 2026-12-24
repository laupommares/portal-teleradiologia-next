import { ElementType, parseDocument } from "htmlparser2";
import pdfmake from "pdfmake";
import type { Content, ContentText, TDocumentDefinitions } from "pdfmake/interfaces";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

type Node = ReturnType<typeof parseDocument>["children"][number];
type Style = { bold?: boolean; italics?: boolean; decoration?: "underline"; link?: string; color?: string };
type Run = Style & { text: string };

const isElement = (node: Node): node is Extract<Node, { attribs: unknown }> => node.type === ElementType.Tag;

let ready = false;
function setup() {
  if (ready) return;
  const fonts = join(dirname(createRequire(join(process.cwd(), "package.json")).resolve("pdfmake/package.json")), "fonts", "Roboto");
  pdfmake.addFonts({
    Roboto: {
      normal: join(fonts, "Roboto-Regular.ttf"),
      bold: join(fonts, "Roboto-Medium.ttf"),
      italics: join(fonts, "Roboto-Italic.ttf"),
      bolditalics: join(fonts, "Roboto-MediumItalic.ttf"),
    },
  });
  // El contenido no carga nada de afuera ni lee archivos, salvo las tipografías.
  pdfmake.setLocalAccessPolicy((path) => path.startsWith(fonts));
  pdfmake.setUrlAccessPolicy(() => false);
  ready = true;
}

const STYLES: Record<string, Style> = { strong: { bold: true }, em: { italics: true }, u: { decoration: "underline" } };

/** Convierte las etiquetas que deja pasar el saneador en bloques de pdfmake. */
export function toContent(html: string): Content[] {
  return blocks(parseDocument(html).children, {});
}

function blocks(nodes: Node[], style: Style): Content[] {
  const output: Content[] = [];
  let runs: Run[] = [];
  const flush = (margin = 0) => {
    if (runs.some((run) => run.text.trim() || run.text.includes("\n"))) output.push({ text: runs, margin: [0, 0, 0, margin] } as ContentText);
    runs = [];
  };
  const visit = (node: Node, current: Style) => {
    if (node.type === ElementType.Text) {
      const text = node.data.replace(/[ \t\r\n]+/g, " ");
      const last = runs.at(-1)?.text;
      const trimmed = last === undefined || /[\s]$/.test(last) ? text.replace(/^ /, "") : text;
      if (trimmed) runs.push({ ...current, text: trimmed });
      return;
    }
    if (!isElement(node)) return;
    const { name, children, attribs } = node;
    if (name === "br") {
      runs.push({ text: "\n" });
    } else if (name === "ul" || name === "ol") {
      flush();
      const items = children.filter(isElement).filter((child) => child.name === "li").map((item) => ({ stack: blocks(item.children, current) }));
      output.push(name === "ul" ? { ul: items, margin: [0, 2, 0, 6] } : { ol: items, margin: [0, 2, 0, 6] });
    } else if (name === "p" || name === "div" || name === "li") {
      flush();
      output.push(...blocks(children, current));
      if (name === "p") output.push({ text: "", margin: [0, 0, 0, 8] });
    } else {
      const next = name === "a" && attribs.href ? { ...current, link: attribs.href, color: "#1155cc" } : { ...current, ...STYLES[name] };
      children.forEach((child) => visit(child, next));
    }
  };
  nodes.forEach((node) => visit(node, style));
  flush();
  return output;
}

export async function renderReport({ patientName, content }: { patientName: string; content: string }): Promise<Buffer> {
  setup();
  const definition: TDocumentDefinitions = {
    pageSize: "A4",
    pageMargins: [42, 42, 42, 42],
    info: { title: patientName },
    defaultStyle: { font: "Roboto", fontSize: 12, color: "#333333", lineHeight: 1.25 },
    content: [
      { text: `Paciente: ${patientName}`, fontSize: 14, bold: true, margin: [0, 0, 0, 8] },
      { canvas: [{ type: "line", x1: 0, y1: 0, x2: 511, y2: 0, lineWidth: 0.75, lineColor: "#cccccc" }], margin: [0, 0, 0, 16] },
      ...toContent(content),
    ],
  };
  return pdfmake.createPdf(definition).getBuffer();
}
