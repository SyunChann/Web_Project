import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import React from "react";
import * as jsx from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";

function load(path, modules = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, { exports, require: name => {
    if (!(name in modules)) throw Error(`Unexpected dependency: ${name}`);
    return modules[name];
  } });
  return exports;
}

test("old shopping addresses show an honest notice, remain noindex and never load product data", () => {
  const { ShoppingUnavailable } = load("src/components/ShoppingUnavailable.tsx", {
    "react/jsx-runtime": jsx,
    "next/link": { default: ({ children, ...props }) => React.createElement("a", props, children) },
  });
  for (const path of ["src/app/recommendations/page.tsx", "src/app/recommendations/fashion/page.tsx"]) {
    const page = load(path, { "react/jsx-runtime": jsx, "@/components/ShoppingUnavailable": { ShoppingUnavailable } });
    const html = renderToStaticMarkup(page.default());
    assert.equal(page.metadata.robots.index, false);
    assert.ok(html.includes("API 이용 권한이 종료"));
    assert.ok(html.includes('href="/merchandise"'));
    assert.ok(html.includes('href="/"'));
    assert.ok(!html.includes("잠시 후"));
    assert.ok(!html.includes("<img"));
  }
});
