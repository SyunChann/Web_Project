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
    if (name === "@/lib/apiMonitoring") return { observeApi: async (_service, operation) => operation() };
    if (name === "@/lib/apiMonitoringModel") return { databaseObservation: () => ({ state: "ok" }) };
    if (name === "server-only") return {};
    if (name === "next/cache") return { unstable_cache: fn => fn };
    if (!(name in modules)) throw Error(name);
    return modules[name];
  }, URL, URLSearchParams, AbortSignal, Date });
  return exports;
}
const model = load("src/lib/japanConvenience.ts");
test("query normalization bounds inputs and page links retain filters without retaining the old page", () => {
  const query = model.convenienceQuery({ chain: "familymart", q: "  牛乳  ", sort: "price-low", page: "2", week: "2026-12-14" });
  assert.equal(query.chain, "familymart"); assert.equal(query.q, "牛乳");
  const url = new URL(model.convenienceHref(query, 3), "https://example.test");
  assert.equal(url.searchParams.get("chain"), "familymart"); assert.equal(url.searchParams.get("q"), "牛乳"); assert.equal(url.searchParams.get("page"), "3"); assert.equal(url.searchParams.get("week"), "2026-12-14");
  assert.equal(new URL(model.convenienceHref(query), url).searchParams.get("page"), null);
  const invalid = model.convenienceQuery({ chain: "bad", sort: "bad", q: "x".repeat(500), page: "-10" });
  assert.equal(invalid.chain, ""); assert.equal(invalid.sort, "recent"); assert.equal(invalid.q.length, 80); assert.equal(invalid.page, 1);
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
function harness({ configured = true, failed = false, count = 49, rows = [], rangeRejected = false, weeks = [{ week_start: "2026-12-14", item_count: 49, collected_at: "2026-12-16T05:19:57Z" }] } = {}) {
  const calls = [];
  const db = { rpc(name, params) { calls.push({ rpc: name, params }); return { abortSignal: async () => ({ data: weeks, error: failed ? {} : null }) }; }, from(table) {
    const call = { table, filters: [], orders: [] }; calls.push(call);
    const query = {
      select(fields, options) { call.fields = fields; call.options = options; return query; },
      eq(key, value) { call.filters.push([key, value]); return query; },
      or(value) { call.weekFilter = value; return query; },
      ilike(key, value) { call.search = [key, value]; return query; },
      order(key, value) { call.orders.push([key, value]); return query; },
      range(from, to) { call.range = [from, to]; return query; },
      limit(value) { call.limit = value; return query; },
      abortSignal() { return query; },
      maybeSingle: async () => ({ data: { collected_at: "2026-12-16T05:19:57Z" }, error: failed ? {} : null }),
      then(resolve, reject) {
        const outside = rangeRejected && call.range && call.range[0] > 0 && call.range[0] >= count;
        return Promise.resolve({ data: outside ? null : rows, count: outside ? null : count, error: failed ? {} : outside ? { code: "PGRST103" } : null, status: outside ? 416 : 200 }).then(resolve, reject);
      },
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
  assert.deepEqual(query.range, [12, 23]);
  assert.equal(query.weekFilter, "and(release_date.gte.2026-12-14,release_date.lt.2026-12-21),and(release_date.is.null,collected_at.gte.2026-12-13T15:00:00.000Z,collected_at.lt.2026-12-20T15:00:00.000Z)"); assert.deepEqual(query.filters, [["chain", "lawson"]]);
  assert.deepEqual(query.search, ["product_name", "%100\\%\\_牛乳%"]);
  assert.equal(query.orders[0][0], "price_jpy"); assert.equal(query.orders[0][1].ascending, false);
  assert.equal(query.orders.at(-1)[0], "id");
  assert.ok(!query.fields.includes("*") && !query.fields.includes("created_at"));
});
test("out-of-range pages are clamped, while empty results remain different from query failures", async () => {
  const h = harness();
  const result = await h.api.getJapanConvenienceItems(model.convenienceQuery({ page: "999" }));
  assert.equal(result.page, 5);
  assert.deepEqual(h.calls.filter(call => call.range).map(call => call.range), [[11976, 11987], [48, 59]]);
  const empty = await harness({ count: 0 }).api.getJapanConvenienceItems(model.convenienceQuery({}));
  assert.equal(empty.state, "ready"); assert.equal(empty.items.length, 0);
  for (const options of [{ configured: false }, { failed: true }]) {
    assert.equal((await harness(options).api.getJapanConvenienceItems(model.convenienceQuery({}))).state, "unavailable");
  }
});
test("page uses weekly captions instead of individual release dates, keeps prices explicit and rejects unsafe links", async () => {
  const css = { default: new Proxy({}, { get: (_, key) => String(key) }) };
  const rows = [{ id: 1, chain: "familymart", product_name: "サンプル", price_jpy: null, release_date: null, category: null, image_url: null, product_url: "javascript:alert(1)" }];
  for (const state of ["ready", "unavailable"]) {
    const Page = load("src/app/japan-convenience/page.tsx", {
      "react/jsx-runtime": jsx, "lucide-react": icons,
      "next/link": { default: ({ children, ...props }) => { delete props.prefetch; return React.createElement("a", props, children); } },
      "@/components/Pagination": { default: () => null },
      "@/components/discovery/ConvenienceArtwork": { ConvenienceArtwork: () => null },
      "@/components/discovery/ConvenienceBrand": { ConvenienceBrand: ({ chain }) => React.createElement("span", null, chain) },
      "@/data/japanConvenience": { getJapanConvenienceItems: async () => ({ state, items: rows, count: 1, page: 1, collectedAt: null, weeks: [{ key: "2026-12-14", count: 1, collectedAt: null }], week: "2026-12-14" }) },
      "@/lib/japanConvenience": model,
      "@/components/discovery/Discovery.module.css": css, "@/components/discovery/JapanConvenience.module.css": css,
    }).default;
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ chain: "familymart" }) }));
    assert.ok(html.includes("일본 편의점 신상품"));
    if (state === "ready") { assert.ok(html.includes("가격 미확인") && /이번 주 신상품|주간 신상품/.test(html)); assert.ok(!html.includes("출시일 미확인") && !html.includes("<time")); assert.ok(!html.includes("javascript:") && !html.includes("¥0")); }
    else assert.ok(html.includes("신상품 정보를 불러오지 못했습니다"));
  }
});

test("release weeks handle Sunday, year boundaries and the Japanese calendar without inventing unknown dates", () => {
  assert.equal(model.convenienceWeekStart("2027-01-03"), "2026-12-28");
  assert.equal(model.convenienceWeekStart("2027-01-04"), "2027-01-04");
  assert.equal(model.convenienceWeekStart(null), null);
  assert.equal(model.convenienceWeekLabel("2026-12-28"), "2026.12.28 ~ 2027.01.03");
  assert.equal(model.convenienceQuery({ week: "2026-12-15" }).week, "");
  assert.equal(model.convenienceQuery({ week: "unknown" }).week, "");
  assert.equal(model.convenienceQuery({ sort: "release" }).sort, "recent");
  const weeks = [{ key: "2026-12-21" }, { key: "2026-12-14" }, { key: "unknown" }];
  assert.equal(model.convenienceDefaultWeek(weeks, Date.parse("2026-12-20T15:01:00Z")), "2026-12-21");
  assert.equal(model.convenienceDefaultWeek([], Date.parse("2026-12-16T00:00:00Z")), "2026-12-14");
  assert.equal(model.convenienceDefaultWeek(weeks, Date.parse("2026-12-16T00:00:00Z")), "2026-12-14");
});
test("missing release dates use the collection week filter without changing the saved date", async () => {
  const row = { id: 1, chain: "familymart", release_date: null, collected_at: "2026-12-16T05:00:00Z" };
  const h = harness({ rows: [row], weeks: [{ week_start: "2026-12-14", item_count: 83, collected_at: row.collected_at }] });
  const result = await h.api.getJapanConvenienceItems(model.convenienceQuery({ chain: "familymart", week: "unknown" }));
  assert.equal(result.week, "2026-12-14");
  assert.equal(result.items[0].release_date, null);
  assert.ok(h.calls.find(call => call.range).weekFilter.includes("release_date.is.null,collected_at.gte.2026-12-13T15:00:00.000Z"));
  assert.equal(h.calls[0].rpc, "jp_convenience_item_weeks_v1");
  assert.equal(h.calls[0].params.p_chain, "familymart");
  assert.ok(model.convenienceUrl("https://img-afd.7api-01.dp1.sej.co.jp/product.jpg", "seven_eleven"));
  assert.equal(model.convenienceUrl("https://img-afd.7api-01.dp1.sej.co.jp.evil.test/product.jpg", "seven_eleven"), null);
});
test("weekly captions and fallback windows follow Japanese Monday boundaries", () => {
  const now = Date.parse("2026-12-20T15:00:00Z");
  assert.equal(model.convenienceWeeklyCaption("2026-12-21", now), "이번 주 신상품");
  assert.equal(model.convenienceWeeklyCaption("2026-12-14", now), "주간 신상품");
  const filter = model.convenienceWeekFilter("2026-12-28");
  assert.ok(filter.includes("release_date.lt.2027-01-04"));
  assert.ok(filter.includes("collected_at.gte.2026-12-27T15:00:00.000Z"));
  assert.ok(filter.includes("collected_at.lt.2027-01-03T15:00:00.000Z"));
  assert.equal(model.convenienceWeekFilter("unknown"), null);
});
test("missing image paths keep a visible fallback, and saved product photos render as images", () => {
  const Artwork = load("src/components/discovery/ConvenienceArtwork.tsx", {
    react: React, "react/jsx-runtime": jsx, "lucide-react": icons,
    "next/image": { default: ({ unoptimized, ...props }) => { void unoptimized; return React.createElement("img", props); } },
    "./JapanConvenience.module.css": { default: new Proxy({}, { get: (_, key) => String(key) }) },
  }).ConvenienceArtwork;
  const missing = renderToStaticMarkup(React.createElement(Artwork, { src: null, name: "商品" }));
  assert.ok(missing.includes("상품 이미지 준비 중"));
  const photo = renderToStaticMarkup(React.createElement(Artwork, { src: "https://www.family.co.jp/product.jpg", name: "商品" }));
  assert.ok(photo.includes("<img") && photo.includes("product.jpg"));
});

test("주차 상품이 줄어 발생한 실제 416 범위 오류는 마지막 페이지로 보정한다", async () => {
  for (const [count, requested, expected, ranges] of [
    [4, 2, 1, [[12, 23], [0, 11]]],
    [49, 999, 5, [[11976, 11987], [0, 11], [48, 59]]],
    [0, 2, 1, [[12, 23], [0, 11]]],
  ]) {
    const h = harness({ count, rangeRejected: true });
    const result = await h.api.getJapanConvenienceItems(model.convenienceQuery({ page: String(requested) }));
    assert.equal(result.state, "ready");
    assert.equal(result.page, expected);
    assert.equal(result.count, count);
    assert.deepEqual(h.calls.filter(call => call.range).map(call => call.range), ranges);
  }
});
