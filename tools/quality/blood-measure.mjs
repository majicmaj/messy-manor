import { findFunctions } from "./blood-functions.mjs";
import { tokenize } from "./blood-tokens.mjs";

const branches = new Set(["if", "while", "for", "match", "catch"]);
const alternatives = new Set(["&&", "||", "??"]);
const operandEnds = new Set(["name", "number", "string", "character"]);

export function measureBlood(source) {
  const tokens = tokenize(source);
  const code = tokens.filter(({ kind }) => kind !== "comment");
  return {
    comments: tokens.filter(({ kind }) => kind === "comment").map(({ line }) => line),
    functions: findFunctions(code).map(measureFunction),
  };
}

function measureFunction({ body, ...outline }) {
  const walk = new Walk(body);
  body.forEach((token, index) => walk.visit(token, index));
  const { cyclomatic, cognitive, nesting } = walk;
  return { ...outline, names: [...outline.parameters, ...boundNames(body)], cyclomatic, cognitive, nesting };
}

class Walk {
  cyclomatic = 1;
  cognitive = 0;
  nesting = 0;
  depth = 0;
  blocks = [];
  awaited = null;
  operator = null;

  constructor(tokens) {
    this.tokens = tokens;
  }

  visit({ text }, index) {
    if (branches.has(text)) this.branch(text, index);
    else if (text === "else") this.fallback(index);
    else if (text === "=>") this.countArm();
    else if (this.isAlternative(text, index)) this.combine(text);
    else if (text === "{") this.open();
    else if (text === "}") this.close();
  }

  branch(text, index) {
    const continues = this.tokens[index - 1]?.text === "else";
    if (text !== "match" && text !== "catch") this.cyclomatic += 1;
    if (!continues) this.cognitive += 1 + this.depth;
    this.awaited = text;
    this.operator = null;
  }

  fallback(index) {
    const closesBlock = this.tokens[index - 1].text === "}";
    this.cognitive += 1;
    if (!closesBlock) this.cyclomatic += 1;
    this.awaited = "else";
  }

  countArm() {
    this.operator = null;
    const block = this.blocks.at(-1);
    if (!block?.hasArms) return;
    block.arms += 1;
    if (block.arms > 1 || block.kind === "catch") this.cyclomatic += 1;
  }

  isAlternative(text, index) {
    if (!alternatives.has(text)) return false;
    const before = this.tokens[index - 1];
    return operandEnds.has(before?.kind) || ")]}".includes(before?.text);
  }

  combine(text) {
    this.cyclomatic += 1;
    if (this.operator !== text) this.cognitive += 1;
    this.operator = text;
  }

  open() {
    const kind = this.awaited;
    this.blocks.push({ kind, arms: 0, hasArms: kind === "match" || kind === "catch" });
    if (kind) this.depth += 1;
    this.nesting = Math.max(this.nesting, this.depth);
    this.awaited = null;
    this.operator = null;
  }

  close() {
    if (this.blocks.pop()?.kind) this.depth -= 1;
    this.operator = null;
  }
}

function boundNames(tokens) {
  return tokens.flatMap(({ text }, index) => {
    if (text !== "let" && text !== "for") return [];
    const next = tokens[index + 1];
    const name = next?.text === "mut" ? tokens[index + 2] : next;
    return name?.kind === "name" && name.text !== "_" ? [name.text] : [];
  });
}
