import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import React from "react";
import * as jsx from "react/jsx-runtime";
import * as icons from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";

function load(path, modules = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, { exports, require: name => {
    if (name === "server-only") return {};
    if (name === "next/cache") return { unstable_cache: fn => fn };
    if (!(name in modules)) throw Error(name);
    return modules[name];
  }, URL, URLSearchParams, AbortSignal, Date });
  return exports;
}
const model = load("src/lib/japanConvenience.ts");
test("query normalization bounds inputs and page links retain filters without retaining the old page", () => {
  const query = model.convenienceQuery({ chain: "familymart", q: "  牛乳  ", sort: "price-low", page: "2" });
  assert.equal(query.chain, "familymart"); assert.equal(query.q, "牛乳");
  const url = new URL(model.convenienceHref(query, 3), "https://example.test");
  assert.equal(url.searchParams.get("chain"), "familymart"); assert.equal(url.searchParams.get("q"), "牛乳"); assert.equal(url.searchParams.get("page"), "3");
  assert.equal(new URL(model.convenienceHref(query), url).searchParams.get("page"), null);
  const invalid = model.convenienceQuery({ chain: "bad", sort: "bad", q: "x".repeat(500), page: "-10" });
  assert.equal(invalid.chain, ""); assert.equal(invalid.sort, "release"); assert.equal(invalid.q.length, 80); assert.equal(invalid.page, 1);
  assert.equal(model.convenienceQuery({ page: "999999" }).page, 10000);
  assert.equal(model.convenienceQuery({ q: ["a", "b"], chain: ["lawson"] }).q, "");
});
test("official links reject script URLs, credentials and lookalike hosts; missing dates stay unknown", () => {
  assert.equal(model.convenienceUrl("https://www.sej.co.jp/products/a/item/123/", "seven_eleven"), "https://www.sej.co.jp/products/a/item/123/");
  for (const url of ["javascript:alert(1)", "http://www.sej.co.jp/a", "https://www.sej.co.jp.evil.test/a", "https://evilsej.co.jp/a", "https://user:pass@www.sej.co.jp/a", "https://www.family.co.jp/a", "https://www.sej.co.jp:8080/a"]) assert.equal(model.convenienceUrl(url, "seven_eleven"), null, url);
  for (const date of [null, "", "2026-02-30", "tomorrow"]) assert.equal(model.convenienceDate(date), null);
  assert.equal(model.convenienceDate("2026-12-16"), "2026.12.16");
  assert.equal(model.convenienceCollectedTime(null), "확인되지 않음");
});
function harness({ configured = true, failed = false, count = 49, rows = [] } = {}) {
  const calls = [];
  const db = { from(table) {
    const call = { table, filters: [], orders: [] }; calls.push(call);
    const query = {
      select(fields, options) { call.fields = fields; call.options = options; return query; },
      eq(key, value) { call.filters.push([key, value]); return query; },
      ilike(key, value) { call.search = [key, value]; return query; },
      order(key, value) { call.orders.push([key, value]); return query; },
      range(from, to) { call.range = [from, to]; return query; },
      limit(value) { call.limit = value; return query; },
      abortSignal() { return query; },
      maybeSingle: async () => ({ data: { collected_at: "2026-12-16T05:19:57Z" }, error: failed ? {} : null }),
      then(resolve, reject) { return Promise.resolve({ data: rows, count, error: failed ? {} : null }).then(resolve, reject); },
    };
    return query;
  } };
  return { calls, api: load("src/data/japanConvenience.ts", { "@/lib/japanConvenience": model, "@/lib/supabase/public": { createSupabasePublicClient: () => configured ? db : null } }) };
}
test("database reads use literal search, exact chain, stable ordering and a bounded page", async () => {
  const h = harness();
  const result = await h.api.getJapanConvenienceItems(model.convenienceQuery({ q: "100%_牛乳", chain: "lawson", sort: "price-high", page: "2" }));
  assert.equal(result.state, "ready"); assert.equal(result.page, 2); assert.equal(result.count, 49);
  const query = h.calls.find(call => call.range);
  assert.deepEqual(query.range, [24, 47]); assert.deepEqual(query.filters, [["chain", "lawson"]]);
  assert.deepEqual(query.search, ["product_name", "%100\\%\\_牛乳%"]);
  assert.equal(query.orders[0][0], "price_jpy"); assert.equal(query.orders[0][1].ascending, false);
  assert.equal(query.orders.at(-1)[0], "id");
  assert.ok(!query.fields.includes("*") && !query.fields.includes("created_at"));
});
test("out-of-range pages are clamped, while empty results remain different from query failures", async () => {
  const h = harness();
  const result = await h.api.getJapanConvenienceItems(model.convenienceQuery({ page: "999" }));
  assert.equal(result.page, 3);
  assert.deepEqual(h.calls.filter(call => call.range).map(call => call.range), [[23952, 23975], [48, 71]]);
  const empty = await harness({ count: 0 }).api.getJapanConvenienceItems(model.convenienceQuery({}));
  assert.equal(empty.state, "ready"); assert.equal(empty.items.length, 0);
  for (const options of [{ configured: false }, { failed: true }]) {
    assert.equal((await harness(options).api.getJapanConvenienceItems(model.convenienceQuery({}))).state, "unavailable");
  }
});
test("page keeps missing prices and release dates explicit, omits unsafe links and offers a retryable error state", async () => {
  const css = { default: new Proxy({}, { get: (_, key) => String(key) }) };
  const rows = [{ id: 1, chain: "familymart", product_name: "サンプル", price_jpy: null, release_date: null, category: null, image_url: null, product_url: "javascript:alert(1)" }];
  for (const state of ["ready", "unavailable"]) {
    const Page = load("src/app/japan-convenience/page.tsx", {
      "react/jsx-runtime": jsx, "lucide-react": icons,
      "next/link": { default: ({ children, ...props }) => { delete props.prefetch; return React.createElement("a", props, children); } },
      "@/components/Pagination": { default: () => null },
      "@/components/discovery/ConvenienceArtwork": { ConvenienceArtwork: () => null },
      "@/data/japanConvenience": { getJapanConvenienceItems: async () => ({ state, items: rows, count: 1, page: 1, collectedAt: null }) },
      "@/lib/japanConvenience": model,
      "@/components/discovery/Discovery.module.css": css, "@/components/discovery/JapanConvenience.module.css": css,
    }).default;
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ chain: "familymart" }) }));
    assert.ok(html.includes("일본 편의점 신상품"));
    if (state === "ready") { assert.ok(html.includes("가격 미확인") && html.includes("출시일 미확인")); assert.ok(!html.includes("javascript:") && !html.includes("¥0")); }
    else assert.ok(html.includes("신상품 정보를 불러오지 못했습니다"));
  }
});
