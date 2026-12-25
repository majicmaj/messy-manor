const CELL_WIDTH = 512;
const CELL_HEIGHT = 64;
const CELL_PADDING = 24;
const COLUMNS = 4;
const FONT = '600 44px "Iowan Old Style", Palatino, Georgia, serif';

export interface AtlasGrid {
  columns: number;
  rows: number;
}

export function uploadAtlas(gl: WebGL2RenderingContext, labels: string[]): AtlasGrid {
  const grid = { columns: COLUMNS, rows: Math.ceil(labels.length / COLUMNS) };
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, drawLabels(labels, grid));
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
  pen.fillStyle = "white";
  pen.font = FONT;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  for (const [index, label] of labels.entries()) {
    const column = index % grid.columns;
    const row = Math.floor(index / grid.columns);
    pen.fillText(label, (column + 0.5) * CELL_WIDTH, (row + 0.5) * CELL_HEIGHT, CELL_WIDTH - CELL_PADDING);
  }
  return sheet;
}
