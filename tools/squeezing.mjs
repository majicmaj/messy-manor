import { readFileSync } from "node:fs";

const squeeze = (source) =>
  source
    .replace(/\s*\n\s*/g, "\n")
    .replace(/ ?([=+*/,;(){}<>?:-]) ?/g, "$1")
    .replace(/([;{},+*])\n/g, "$1");

export const squeezedShaders = {
  name: "squeezed-shaders",
  setup(build) {
    build.onLoad({ filter: /shaders\.ts$/ }, ({ path }) => ({
      contents: readFileSync(path, "utf8").replace(/`[^`]*`/g, squeeze),
      loader: "ts",
    }));
  },
};
