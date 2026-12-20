import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

function harness({ rows = [], latest = "2026-12-14T00:00:00Z", error = false, configured = true, now = "2026-12-14T12:00:00Z" } = {}) {
  const calls = [], exports = {};
  class Clock extends Date { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return Date.parse(now); } }
  const db = { from(table) {
    const call = { table, filters: [], orders: [] }; calls.push(call);
    const query = {
      gte(key, value) { call.since = [key, value]; return query; },
      lt(key, value) { call.until = [key, value]; return query; },
      lte(key, value) { call.notFuture = [key, value]; return query; },
      select(value) { call.fields = value; return query; },
      eq(key, value) { call.filters.push([key, value]); return query; },
      order(key, value) { call.orders.push([key, value]); return query; },
      limit(value) { call.limit = value; return query; },
      range(a, b) { call.range = [a, b]; return query; },
      abortSignal(value) { assert.ok(value instanceof AbortSignal); return query; },
      maybeSingle: async () => ({ data: latest ? { collected_at: latest } : null, error: error ? Error("secret") : null }),
      then(resolve, reject) { return Promise.resolve({ data: rows, error: error ? Error("secret") : null }).then(resolve, reject); },
    }; return query;
  } };
  vm.runInNewContext(ts.transpileModule(readFileSync("src/lib/chickenBreastPrices.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require: name => {
    if (name === "@/lib/apiMonitoring") return { observeApi: async (_service, operation) => operation() };
    if (name === "server-only") return {};
    if (name === "@/lib/supabase/public") return { createSupabasePublicClient: () => configured ? db : null };
    throw Error(name);
  }, URL, Request, Response, AbortSignal, Date: Clock });
  return { api: exports, calls };
}
const request = query => new Request("https://example.test/api/v1/chicken-breast-prices" + (query ? "?" + query : ""));

test("latest snapshot, exact filters, stable unit-price order and bounded lookahead", async () => {
  const h = harness({ rows: [{ product_name: "first" }, { product_name: "second" }] });
  const response = await h.api.chickenPricesGET(request("limit=1&store=shop&category=raw_frozen"));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), "*");
  const body = await response.json();
  assert.equal(body.data.length, 1); assert.equal(body.meta.next_offset, 1);
  assert.equal(body.meta.has_more, true); assert.equal(h.calls.length, 2);
  assert.deepEqual(h.calls[1].range, [0, 1]);
  assert.deepEqual(h.calls[0].notFuture, ["collected_at", "2026-12-14T12:15:00.000Z"]);
  assert.deepEqual(h.calls[1].filters, [["collected_at", "2026-12-14T00:00:00Z"], ["store", "shop"], ["category", "raw_frozen"]]);
  assert.deepEqual(h.calls[1].orders.map(v => v[0]), ["price_per_100g", "price_krw", "id"]);
  assert.ok(!h.calls[1].fields.split(",").includes("id"));
  assert.ok(!h.calls[1].fields.includes("created_at"));
});

test("pinned snapshot avoids changing batches between pages; missing matches remain empty", async () => {
  const h = harness();
  const response = await h.api.chickenPricesGET(request("offset=20&collected_at=2026-12-14T00%3A00%3A00Z"));
  const body = await response.json();
  assert.equal(h.calls.length, 1); assert.deepEqual(h.calls[0].range, [20, 40]);
  assert.deepEqual(body.data, []); assert.equal(body.meta.has_more, false);
  assert.equal(body.meta.date, "2026-12-14"); assert.equal(body.meta.is_fallback, false);
});

test("invalid and duplicate queries never reach the database and retain CORS", async () => {
  for (const q of ["limit=0", "limit=101", "offset=-1", "offset=10001", "limit=1.5", "limit=1&limit=2", "store=", "unknown=x", "collected_at=yesterday"]) {
    const h = harness(), response = await h.api.chickenPricesGET(request(q));
    assert.equal(response.status, 400, q); assert.equal(h.calls.length, 0);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("access-control-allow-origin"), "*");
  }
});

test("empty collection is distinct from database failures and configuration errors", async () => {
  const empty = harness({ latest: null });
  const result = await (await empty.api.chickenPricesGET(request())).json();
  assert.equal(result.meta.collected_at, null); assert.equal(result.meta.data_date, null);
  assert.equal(empty.calls.length, 1);
  for (const config of [{ error: true }, { configured: false }]) {
    const h = harness(config), response = await h.api.chickenPricesGET(request());
    assert.equal(response.status, 503); assert.equal(response.headers.get("cache-control"), "no-store");
    assert.ok(!(await response.text()).includes("secret"));
  }
});

test("preflight supports anonymous cross-origin GET without credentials", () => {
  const response = harness().api.chickenPricesOPTIONS();
  assert.equal(response.status, 204);
  assert.match(response.headers.get("access-control-allow-methods"), /GET/);
  assert.equal(response.headers.get("access-control-allow-credentials"), null);
});

test("Korean calendar day bounds include yesterday only, with fallback explicitly marked", async () => {
  const h = harness({ now: "2026-12-14T15:05:00Z", latest: "2026-12-14T11:00:00Z" });
  const body = await (await h.api.chickenPricesGET(request())).json();
  assert.equal(body.meta.date, "2026-12-15");
  assert.equal(body.meta.data_date, "2026-12-14");
  assert.equal(body.meta.is_fallback, true);
  assert.deepEqual(h.calls[0].since, ["collected_at", "2026-12-13T15:00:00.000Z"]);
  assert.deepEqual(h.calls[0].until, ["collected_at", "2026-12-15T15:00:00.000Z"]);
  const invalid = await h.api.chickenPricesGET(request("collected_at=2026-12-13T00%3A00%3A00Z"));
  assert.equal(invalid.status, 400);
});

test("success caches expire at the Korean midnight boundary", async () => {
  const h = harness({ now: "2026-12-14T14:59:50Z" });
  const response = await h.api.chickenPricesGET(request());
  assert.equal(response.headers.get("cache-control"), "public, max-age=10, s-maxage=10");
});

test("product image URL is selected and returned, including missing images", async () => {
  for (const imageUrl of ["https://example.com/product.jpg", null]) {
    const h = harness({ rows: [{ product_name: "sample", image_url: imageUrl }] });
    const response = await h.api.chickenPricesGET(request());
    assert.equal(response.status, 200);
    assert.ok(h.calls[1].fields.split(",").includes("image_url"));
    const body = await response.json();
    assert.ok(Object.hasOwn(body.data[0], "image_url"));
    assert.equal(body.data[0].image_url, imageUrl);
  }
});
