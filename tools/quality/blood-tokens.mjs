const patterns = [
  ["space", /\s+/y],
  ["comment", /\/\/[^\n]*|\/\*[\s\S]*?\*\//y],
  ["character", /'(?:\\.|[^'\\])+'/y],
  ["name", /[A-Za-z_]\w*/y],
  ["number", /\d[\w]*(?:\.\d\w*)?/y],
  ["symbol", /=>|->|&&|\|\||\?\?|\.\.|[=!<>]=|[^\s\w]/y],
];

export function tokenize(source) {
  const tokens = [];
  let offset = 0;
  let line = 1;
  while (offset < source.length) {
    const token = source[offset] === '"' ? readString(source, offset) : readPattern(source, offset);
    if (token.kind !== "space") tokens.push({ ...token, line });
    line += token.text.split("\n").length - 1;
    offset += token.text.length;
  }
  return tokens;
}

function readPattern(source, offset) {
  for (const [kind, pattern] of patterns) {
    pattern.lastIndex = offset;
    const text = pattern.exec(source)?.[0];
    if (text) return { kind, text };
  }
  throw new Error(`Unreadable source at offset ${offset}`);
}

function readString(source, start) {
  let offset = start + 1;
  while (offset < source.length && source[offset] !== '"') {
    if (source.startsWith("${", offset)) offset = skipInterpolation(source, offset + 2);
    else offset += source[offset] === "\\" ? 2 : 1;
  }
  return { kind: "string", text: source.slice(start, offset + 1) };
}

function skipInterpolation(source, start) {
  let offset = start;
  let depth = 1;
  while (offset < source.length && depth > 0) {
    if (source[offset] === '"') {
      offset += readString(source, offset).text.length;
      continue;
    }
    if (source[offset] === "{") depth += 1;
    if (source[offset] === "}") depth -= 1;
    offset += 1;
  }
  return offset;
}
