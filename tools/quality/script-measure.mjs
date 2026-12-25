import { parseSync, Visitor } from "oxc-parser";

const branches = new Set([
  "IfStatement",
  "ForStatement",
  "ForInStatement",
  "ForOfStatement",
  "WhileStatement",
  "DoWhileStatement",
  "CatchClause",
  "ConditionalExpression",
  "SwitchStatement",
]);
const functionTypes = ["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"];

export function measureScript(filename, source) {
  const { program, comments, errors } = parseSync(filename, source);
  if (errors.length > 0) throw new Error(`${filename}: ${errors[0].message}`);
  const lineAt = (offset) => source.slice(0, offset).split("\n").length;
  const functions = [];
  const record = (node) => functions.push(measureFunction(node, lineAt));
  new Visitor(Object.fromEntries(functionTypes.map((type) => [type, record]))).visit(program);
  return { comments: comments.map(({ start }) => lineAt(start)), functions };
}

function measureFunction(node, lineAt) {
  const line = lineAt(node.start);
  const total = { cyclomatic: 1, cognitive: 0, nesting: 0 };
  walk(node.body, { depth: 0, nestedFunctions: 0 }, total);
  return {
    name: node.id?.name ?? "function",
    line,
    lines: lineAt(node.end) - line + 1,
    parameters: node.params,
    names: [],
    ...total,
  };
}

function walk(node, place, total) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) return node.forEach((child) => walk(child, place, total));
  if (branches.has(node.type)) return walkBranch(node, place, total);
  if (node.type === "SwitchCase" && node.test) total.cyclomatic += 1;
  if (node.type === "LogicalExpression") countLogical(node, place, total);
  const inside = { ...place, operator: node.type === "LogicalExpression" ? node.operator : null };
  if (functionTypes.includes(node.type)) inside.nestedFunctions += 1;
  walkChildren(node, inside, total);
}

function walkBranch(node, place, total) {
  if (node.type !== "SwitchStatement") total.cyclomatic += 1;
  total.cognitive += place.continues ? 1 : 1 + place.depth + place.nestedFunctions;
  const depth = place.continues ? place.depth : place.depth + 1;
  if (node.type !== "ConditionalExpression") total.nesting = Math.max(total.nesting, depth);
  const inside = { ...place, depth, operator: null, continues: false };
  const { alternate, ...others } = node;
  walkChildren(others, inside, total);
  if (alternate) walkAlternate(alternate, inside, total);
}

function walkAlternate(alternate, inside, total) {
  if (alternate.type === "IfStatement") return walk(alternate, { ...inside, continues: true }, total);
  total.cognitive += 1;
  walk(alternate, inside, total);
}

function countLogical(node, place, total) {
  total.cyclomatic += 1;
  if (place.operator !== node.operator) total.cognitive += 1;
}

function walkChildren(node, place, total) {
  for (const child of Object.values(node)) walk(child, place, total);
}
