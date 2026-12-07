import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
export function loadDiscovery(path, modules = {}, globals = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(path, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, {
    exports, require: name => {
      if (name === "server-only") return {};
      if (!(name in modules)) throw Error(`Unexpected dependency ${name}`);
      return modules[name];
    }, URL, URLSearchParams, Number, Date, Intl, Map, Set, AbortSignal, ...globals,
  });
  return exports;
}
