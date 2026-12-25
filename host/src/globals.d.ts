declare const EDITION: string;

declare module "*.wasm" {
  const compiled: WebAssembly.Module;
  export default compiled;
}
