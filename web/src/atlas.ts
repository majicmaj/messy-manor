const CELL_WIDTH = 512;
const CELL_HEIGHT = 64;
const CELL_PADDING = 24;
const COLUMNS = 4;
const FONT = 'italic 800 42px "Avenir Next Condensed", Futura, Impact, sans-serif-condensed, sans-serif';
const OUTLINE_WIDTH = 12;

export interface AtlasGrid {
  columns: number;
  rows: number;
}

export function uploadAtlas(gl: WebGL2RenderingContext, labels: string[]): AtlasGrid {
  const grid = { columns: COLUMNS, rows: Math.ceil(labels.length / COLUMNS) };
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, drawLabels(labels, grid));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return grid;
}

function drawLabels(labels: string[], grid: AtlasGrid): HTMLCanvasElement {
  const sheet = document.createElement("canvas");
  sheet.width = CELL_WIDTH * grid.columns;
  sheet.height = CELL_HEIGHT * grid.rows;
  const pen = sheet.getContext("2d");
  if (!pen) throw new Error("Labels could not be drawn");
  pen.fillRect(0, 0, sheet.width, sheet.height);
  pen.fillStyle = "red";
  pen.strokeStyle = "lime";
  pen.lineWidth = OUTLINE_WIDTH;
  pen.lineJoin = "round";
  pen.globalCompositeOperation = "lighter";
  pen.font = FONT;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  for (const [index, label] of labels.entries()) {
    const column = index % grid.columns;
    const row = Math.floor(index / grid.columns);
    const [x, y] = [(column + 0.5) * CELL_WIDTH, (row + 0.5) * CELL_HEIGHT];
    pen.strokeText(label.toUpperCase(), x, y, CELL_WIDTH - CELL_PADDING);
    pen.fillText(label.toUpperCase(), x, y, CELL_WIDTH - CELL_PADDING);
  }
  return sheet;
}
