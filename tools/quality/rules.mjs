import { extname } from "node:path";
import { measureBlood } from "./blood-measure.mjs";
import { limits, shortNames } from "./limits.mjs";
import { measureScript } from "./script-measure.mjs";

const measured = [
  ["lines", limits.functionLines, "lines long"],
  ["nesting", limits.nesting, "levels of nesting"],
  ["cyclomatic", limits.cyclomatic, "cyclomatic complexity"],
  ["cognitive", limits.cognitive, "cognitive complexity"],
];

const markupComment = { ".css": "/*", ".html": "<!--", ".yml": "# " };

export function inspect(filename, source) {
  const { comments, functions } = measure(filename, source);
  const problems = [
    ...inspectLines(source),
    ...comments.map((line) => ({ line, message: "comment: let names and structure explain the code" })),
    ...functions.flatMap(inspectFunction),
  ];
  return problems.map(({ line, message }) => `${filename}:${line} ${message}`);
}

function measure(filename, source) {
  const extension = extname(filename);
  if (extension === ".blood") return measureBlood(source);
  if (extension === ".ts" || extension === ".mjs") return measureScript(filename, source);
  const marker = markupComment[extension];
  const lines = source.split("\n").flatMap((line, index) => (line.includes(marker) ? [index + 1] : []));
  return { comments: lines, functions: [] };
}

function inspectLines(source) {
  const lines = source.trimEnd().split("\n");
  const problems = lines.flatMap((text, index) => inspectLine(text, index + 1));
  if (lines.length > limits.fileLines) {
    problems.push({ line: 1, message: `file is ${lines.length} lines long, limit ${limits.fileLines}` });
  }
  return problems;
}

function inspectLine(text, line) {
  const problems = [];
  if (text.length > limits.lineWidth) {
    problems.push({ line, message: `line is ${text.length} wide, limit ${limits.lineWidth}` });
  }
  if (/\s$|\t/.test(text)) problems.push({ line, message: "stray whitespace" });
  return problems;
}

function inspectFunction(measurement) {
  const { name, line, parameters, names } = measurement;
  const problems = measured
    .filter(([key, limit]) => measurement[key] > limit)
    .map(([key, limit, label]) => ({ line, message: `${name}: ${measurement[key]} ${label}, limit ${limit}` }));
  if (parameters.length > limits.parameters) {
    problems.push({ line, message: `${name}: ${parameters.length} parameters, limit ${limits.parameters}` });
  }
  const unclear = names.filter((bound) => bound.length < limits.nameLength && !shortNames.has(bound));
  return problems.concat(unclear.map((bound) => ({ line, message: `${name}: unclear name "${bound}"` })));
}
