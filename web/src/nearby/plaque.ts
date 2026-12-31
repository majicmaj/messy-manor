import encodeQR from "qr";

const MARGIN = 3;
const NAMESPACE = "http://www.w3.org/2000/svg";

export function plaque(text: string): SVGSVGElement {
  const rows = encodeQR(text, "raw", { ecc: "low", border: MARGIN });
  const drawing = document.createElementNS(NAMESPACE, "svg");
  const path = document.createElementNS(NAMESPACE, "path");
  const squares = rows.flatMap((row, y) => row.map((isDark, x) => (isDark ? `M${x} ${y}h1v1h-1z` : "")));
  drawing.setAttribute("class", "plaque");
  drawing.setAttribute("viewBox", `0 0 ${rows.length} ${rows.length}`);
  drawing.setAttribute("shape-rendering", "crispEdges");
  path.setAttribute("d", squares.join(""));
  drawing.dataset["text"] = text;
  drawing.append(path);
  return drawing;
}
