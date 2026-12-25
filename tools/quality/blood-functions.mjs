const closers = { "(": ")", "[": "]", "{": "}" };
const effectClauses = new Set(["needs", "fails", "provide"]);

export function findFunctions(tokens) {
  const functions = [];
  for (let index = 0; index < tokens.length; index += 1) {
    if (!startsDeclaration(tokens, index)) continue;
    const found = tokens[index].text === "fn" ? readFunction(tokens, index) : readTest(tokens, index);
    if (found) functions.push(found);
  }
  return functions;
}

export function closingIndex(tokens, openIndex) {
  const open = tokens[openIndex].text;
  let depth = 0;
  for (let index = openIndex; index < tokens.length; index += 1) {
    if (tokens[index].text === open) depth += 1;
    if (tokens[index].text === closers[open]) depth -= 1;
    if (depth === 0) return index;
  }
  throw new Error(`Unclosed ${open} on line ${tokens[openIndex].line}`);
}

function startsDeclaration(tokens, index) {
  const { text } = tokens[index];
  return text === "fn" || (text === "test" && tokens[index + 1]?.kind === "string");
}

function readTest(tokens, index) {
  const open = nextBlock(tokens, index);
  return describe(tokens, { name: tokens[index + 1].text, start: index, open, parameters: [] });
}

function readFunction(tokens, index) {
  const openParameters = tokens.findIndex(({ text }, at) => at > index && text === "(");
  const closeParameters = closingIndex(tokens, openParameters);
  const name = textOf(tokens.slice(index + 1, openParameters));
  if (!name) return null;
  const open = nextBlock(tokens, closeParameters);
  const parameters = readParameters(tokens.slice(openParameters + 1, closeParameters));
  return describe(tokens, { name, start: index, open, parameters });
}

function describe(tokens, { name, start, open, parameters }) {
  const close = closingIndex(tokens, open);
  return {
    name,
    line: tokens[start].line,
    lines: tokens[close].line - tokens[start].line + 1,
    parameters,
    body: tokens.slice(open + 1, close),
  };
}

function nextBlock(tokens, from) {
  let index = from;
  while (tokens[index].text !== "{" || effectClauses.has(tokens[index - 1].text)) {
    index = tokens[index].text === "{" ? closingIndex(tokens, index) + 1 : index + 1;
  }
  return index;
}

function readParameters(tokens) {
  const names = [];
  let depth = 0;
  for (const [index, { text, kind }] of tokens.entries()) {
    if ("([{<".includes(text)) depth += 1;
    if (")]}>".includes(text)) depth -= 1;
    if (depth === 0 && kind === "name" && tokens[index + 1]?.text === ":") names.push(text);
  }
  return names;
}

function textOf(tokens) {
  return tokens.map(({ text }) => text).join("");
}
