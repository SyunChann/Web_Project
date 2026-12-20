import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import React from "react";
import * as jsx from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";

const instant = Date.parse("2026-11-18T03:00:00Z");
function harness(options = {}) {
  let now = instant;
  class Clock extends Date { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return now; } }
  const env = { NEXT_PUBLIC_SUPABASE_URL: "https://fixture.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "private-fixture-marker", DATA_GO_KR_API_KEY: "upstream-fixture-key", KOREAEXIM_API_KEY: "upstream-fixture-key", TOSS_PROXY_BASE_URL: "https://proxy.invalid", TOSS_PROXY_API_KEY: "upstream-fixture-key", NAVER_CLIENT_ID: "id", NAVER_CLIENT_SECRET: "upstream-fixture-key", ...options.env };
  const afters = [], writes = [], warnings = []; let clients = 0, reads = 0;
  const modules = {
    "next/cache": { unstable_cache: fn => fn },
    "next/server": { after: (fn) => { if (options.afterError) throw Error("no request"); afters.push(fn); } },
    "@/lib/admin": { isAdminUser: (user) => user?.email === "admin@example.com" },
    "@supabase/supabase-js": { createClient: () => { clients++; return {
      rpc: async (name, args) => {
        if (name === "get_api_operation_stats_v1") { reads++; return { data: options.statistics ?? null, error: options.readError ? {} : null }; }
        writes.push({ name, ...args }); return { error: options.writeError ? { message: "private-fixture-marker" } : null };
      },
      from: () => ({ select: () => ({ limit: async () => { reads++; return { data: options.rows ?? [], error: options.readError ? {} : null }; } }) }),
    }; } },
  };
  function load(path, extra = {}, extraGlobals = {}) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText,
      { exports, require: (name) => extra[name] ?? modules[name] ?? {}, process: { env }, Date: Clock, URLSearchParams, AbortSignal, console: { warn: (message) => warnings.push(message), error() {} }, ...extraGlobals });
    return exports;
  }
  const model = load("src/lib/apiMonitoringModel.ts"); modules["@/lib/apiMonitoringModel"] = model;
  modules["@/lib/apiStatisticsModel"] = load("src/lib/apiStatisticsModel.ts");
  modules["@/lib/exchangeRateModel"] = load("src/lib/exchangeRateModel.ts");
  const core = load("src/lib/apiMonitoring.ts"); modules["@/lib/apiMonitoring"] = core;
  return { core, model, env, afters, writes, warnings, load, setTime: (time) => { now = time; }, stats: () => ({ clients, reads }) };
}
const admin = { id: "admin", email: "admin@example.com" };
test("normalization only persists fixed operational fields and never response/query/secrets", () => {
  const { model } = harness();
  const event = model.normalizeApiEvent("icn-t1", { state: "authentication", httpStatus: 403, url: "https://api.invalid?key=private-fixture-marker", message: "private-fixture-marker", sourceUpdatedAt: "bad" }, Infinity, instant);
  assert.equal(event.state, "authentication"); assert.equal(event.duration_ms, 0); assert.equal(event.source_updated_at, null); assert.equal(event.http_status, 403);
  assert.ok(!JSON.stringify(event).includes("private-fixture-marker")); assert.equal(Object.keys(event).length, 6);
  assert.equal(model.normalizeApiEvent("unknown", { state: "ok" }, 10, instant), null);
  assert.equal(model.normalizeApiEvent("icn-t1", { state: "invalid-kind" }, 10, instant), null);
});
test("HTTP, timeout, parsing, empty and missing-key outcomes stay distinct", () => {
  const { model } = harness();
  assert.equal(model.httpObservation(401).state, "authentication"); assert.equal(model.httpObservation(429).state, "rate-limit");
  assert.equal(model.failureObservation({ name: "TimeoutError" }).state, "timeout"); assert.equal(model.failureObservation({ name: "SyntaxError" }).state, "invalid-response");
  assert.equal(model.resultObservation({ state: "empty" }).state, "empty"); assert.equal(model.resultObservation({ state: "missing-key" }), null);
  assert.equal(model.batchObservation([{ status: "fulfilled", value: 1 }, { status: "rejected", reason: {} }]).state, "partial");
});
test("no traffic is neutral; stale source data is a separate warning", () => {
  const { model } = harness();
  const row = { state: "ok", checked_at: new Date(instant).toISOString(), source_updated_at: new Date(instant - 11 * 60000).toISOString() };
  assert.equal(model.apiHealthPresentation("icn-t1", row, instant).label, "자료 갱신 지연");
  assert.equal(model.apiHealthPresentation("icn-t1", { ...row, checked_at: new Date(instant - 20 * 60000).toISOString() }, instant).label, "최근 조회 없음");
  assert.equal(model.apiHealthPresentation("anilist", undefined, instant).label, "확인 기록 없음");
});
test("optional official exchange setup is neutral without masking required provider configuration", () => {
  const { model } = harness({ env: { KOREAEXIM_API_KEY: "", DATA_GO_KR_API_KEY: "" } });
  assert.equal(model.apiHealthPresentation("exchange-koreaexim", undefined, instant).label, "API 설정 필요");
  assert.equal(model.apiHealthPresentation("exchange-koreaexim", undefined, instant).tone, "gray");
  assert.equal(model.apiHealthPresentation("icn-flights", undefined, instant).label, "API 설정 필요");
});
test("missing official credentials do not request or observe a fallback provider", async () => {
 const h = harness({ env: { KOREAEXIM_API_KEY: "" } }); const urls = [];
 const { getExchangeRateSnapshot } = h.load("src/data/exchangeRates.ts", {}, { fetch: async url => { urls.push(url); throw Error("unexpected"); } });
 assert.equal(await getExchangeRateSnapshot(), null);
 assert.equal(urls.length, 0); assert.equal(h.afters.length, 0);
});
test("responses return before persistence; repeated state is throttled and batched", async () => {
  const h = harness();
  assert.equal(await h.core.observeApi("anilist", async () => "ok"), "ok");
  await h.core.observeApi("anilist", async () => "ok");
  await h.core.observeApi("exchange-ecb", async () => "ok");
  assert.equal(h.writes.length, 0); assert.equal(h.afters.length, 1);
  await h.afters.shift()(); assert.equal(h.writes.length, 1); assert.equal(h.writes[0].p_events.length, 2);
  h.setTime(instant + 61000); await h.core.observeApi("anilist", async () => "ok"); assert.equal(h.afters.length, 1);
});
test("bursts preserve successful observation and problem; recovery wins same-millisecond races", async () => {
  const h = harness();
  await h.core.observeApi("anilist", async () => true);
  await h.core.observeApi("anilist", async () => true, () => ({ state: "rate-limit", httpStatus: 429 }));
  await h.afters.shift()(); let events = h.writes[0].p_events;
  assert.equal(events.length, 2); assert.equal(events[0].state, "ok"); assert.equal(events[1].state, "rate-limit"); assert.ok(events[0].checked_at < events[1].checked_at);
  await h.core.observeApi("anilist", async () => true);
  await h.afters.shift()(); events = h.writes[1].p_events; assert.equal(events[0].state, "ok");
  const burst = harness();
  await burst.core.observeApi("anilist", async () => true);
  await burst.core.observeApi("anilist", async () => true, () => ({ state: "timeout" }));
  await burst.core.observeApi("anilist", async () => true);
  await burst.afters.shift()(); assert.equal(burst.writes[0].p_events.at(-1).state, "ok");
});
test("original errors and successful values survive monitoring failures", async () => {
  const h = harness({ afterError: true }); const original = Error("private-fixture-marker");
  await assert.rejects(() => h.core.observeApi("anilist", async () => { throw original; }), (error) => error === original);
  assert.equal(await h.core.observeApi("anilist", async () => 42), 42);
  assert.equal(await h.core.observeApi("anilist", async () => 7, () => { throw Error("classifier failed"); }), 7);
  const failed = harness({ writeError: true }); await failed.core.observeApi("anilist", async () => true); await failed.afters.shift()();
  assert.ok(!JSON.stringify(failed.warnings).includes("private-fixture-marker"));
});
test("admin read is protected before client creation and never probes external providers", async () => {
  const h = harness();
  assert.equal((await h.core.getApiHealth(null)).state, "forbidden"); assert.equal((await h.core.getApiHealth({ email: "member@example.com" })).state, "forbidden"); assert.equal(h.stats().clients, 0);
  assert.equal((await h.core.getApiHealth(admin)).state, "ready"); assert.equal(h.stats().reads, 1); assert.equal(h.afters.length, 0); assert.equal(h.writes.length, 0);
  const missing = harness({ env: { SUPABASE_SERVICE_ROLE_KEY: "" } }); assert.equal((await missing.core.getApiHealth(admin)).state, "unconfigured");
  await missing.core.observeApi("anilist", async () => true); assert.equal(missing.afters.length, 0);
  assert.equal((await harness({ readError: true }).core.getApiHealth(admin)).state, "unavailable");
});
test("historical statistics deny guests before client creation and read only the private aggregate RPC", async () => {
  const data = { window_start: "2026-11-12T15:00:00Z", window_end: "2026-11-18T10:00:00Z", first_observation_at: null, daily: [], incidents: [], private_field: "private-fixture-marker" };
  const h = harness({ statistics: data });
  assert.equal((await h.core.getApiStatistics(null)).state, "forbidden");
  assert.equal((await h.core.getApiStatistics({ email: "member@example.com" })).state, "forbidden");
  assert.equal(h.stats().clients, 0);
  const result = await h.core.getApiStatistics(admin);
  assert.equal(result.state, "ready"); assert.equal(h.stats().reads, 1); assert.equal(h.writes.length, 0); assert.equal(h.afters.length, 0);
  assert.ok(!JSON.stringify(result).includes("private-fixture-marker"));
  assert.equal((await harness({ readError: true }).core.getApiStatistics(admin)).state, "unavailable");
  assert.equal((await harness({ statistics: {} }).core.getApiStatistics(admin)).state, "unavailable");
  assert.equal((await harness({ env: { SUPABASE_SERVICE_ROLE_KEY: "" } }).core.getApiStatistics(admin)).state, "unconfigured");
});
test("old congestion source timestamps become stale observations without changing other services", () => {
  const { model } = harness();
  const observation = { state: "ok", sourceUpdatedAt: new Date(instant - 11 * 60000).toISOString() };
  assert.equal(model.normalizeApiEvent("icn-t1", observation, 100, instant).state, "stale");
  assert.equal(model.normalizeApiEvent("icn-t2", { ...observation, state: "authentication" }, 100, instant).state, "authentication");
  assert.equal(model.normalizeApiEvent("exchange-ecb", observation, 100, instant).state, "ok");
});
test("admin panel renders safe configuration guidance without service key values", async () => {
  const h = harness();
  const { AdminApiStatus } = h.load("src/components/admin/AdminApiStatus.tsx", {
    "react/jsx-runtime": jsx, "next/link": { default: ({ href, children, ...props }) => React.createElement("a", { href, ...props }, children) },
    "./AdminApiRefresh": { AdminApiRefresh: () => React.createElement("button", null, "기록 새로고침") },
    "@/lib/apiMonitoring": { getApiHealth: async () => ({ state: "unconfigured", rows: [] }), getApiStatistics: async () => ({ state: "unconfigured", data: null }) },
    "@/lib/collectionQuality": { getCollectionQuality: async () => ({ state: "unavailable", chicken: null, convenience: null }) },
    "./AdminCollectionQuality": { AdminCollectionQuality: () => React.createElement("section", null, "수집 품질 지표") },
  });
  const html = renderToStaticMarkup(await AdminApiStatus({ user: admin, now: instant }));
  assert.ok(html.includes("서버·API 운영 현황") && html.includes("기록 저장 설정 필요") && html.includes("SUPABASE_SERVICE_ROLE_KEY"));
  assert.ok(!html.includes("토스 추천 상품") && !html.includes("ECB 환율"));
  assert.ok(!html.includes("private-fixture-marker") && !html.includes("upstream-fixture-key"));
});
test("official authentication failures remain unavailable and record only the official source", async () => {
  const h = harness(); const observations = [];
  const { getExchangeRateSnapshot } = h.load("src/data/exchangeRates.ts", { "@/lib/apiMonitoring": { observeApi: async (service, operation, classify) => {
    try { const value = await operation(); observations.push({ service, ...classify(value) }); return value; } catch (error) { observations.push({ service, ...h.model.failureObservation(error) }); throw error; }
  } } }, { fetch: async (url) => {
    if (url.includes("koreaexim")) return { ok: true, json: async () => [{ result: 3 }] };
    const base = new URL(url).searchParams.get("base"); return { ok: true, json: async () => [{ date: "2026-11-17", base, quote: "JPY", rate: 0.1 }, { date: "2026-11-17", base, quote: "USD", rate: 0.001 }] };
  } });
  const result = await getExchangeRateSnapshot(); assert.equal(result, null); assert.equal(observations.find((x) => x.service === "exchange-koreaexim").state, "authentication"); assert.ok(observations.every(x => x.service === "exchange-koreaexim"));
});
test("official exchange uses the API host and compact dates, preserving currency units and source priority", async () => {
  const h = harness(); let requests = 0;
  const { getExchangeRateSnapshot } = h.load("src/data/exchangeRates.ts", {}, { fetch: async raw => {
    const url = new URL(raw); requests++;
    assert.equal(url.origin, "https://oapi.koreaexim.go.kr");
    assert.equal(url.pathname, "/site/program/financial/exchangeJSON");
    assert.match(url.searchParams.get("searchdate"), /^\d{8}$/);
    assert.equal(url.searchParams.get("authkey"), "upstream-fixture-key");
    assert.equal(url.searchParams.get("data"), "AP01");
    return { ok: true, json: async () => [
      { result: 1, cur_unit: "JPY(100)", deal_bas_r: "900.50" },
      { result: 1, cur_unit: "USD", deal_bas_r: "1,400.25" },
    ] };
  } });
  const result = await getExchangeRateSnapshot();
  assert.ok(requests > 0); assert.equal(result.source, "koreaexim");
  assert.equal(result.rates.find(rate => rate.code === "JPY").value, 900.5);
  assert.equal(result.rates.find(rate => rate.code === "USD").value, 1400.25);
  assert.equal(result.rates[0].points.length, 7); assert.match(result.date, /^\d{4}-\d{2}-\d{2}$/);
  await h.afters.shift()(); assert.equal(h.writes[0].p_events.length, 1);
  assert.equal(h.writes[0].p_events[0].service, "exchange-koreaexim"); assert.equal(h.writes[0].p_events[0].state, "ok");
});
test("official connection failures return unavailable and preserve the real failure state", async () => {
  const h = harness();
  const { getExchangeRateSnapshot } = h.load("src/data/exchangeRates.ts", {}, { fetch: async raw => {
    const url = new URL(raw);
    if (url.hostname === "oapi.koreaexim.go.kr") throw new TypeError("fetch failed");
    return { ok: true, json: async () => [{ date: "2026-11-17", base: "KRW", quote: "JPY", rate: 0.1 }, { date: "2026-11-17", base: "KRW", quote: "USD", rate: 0.001 }] };
  } });
  assert.equal(await getExchangeRateSnapshot(), null);
  await h.afters.shift()();
  assert.equal(h.writes[0].p_events.find(event => event.service === "exchange-koreaexim").state, "network-error");
  assert.ok(h.writes[0].p_events.every(event => event.service === "exchange-koreaexim"));
});

test("suspended Toss status takes priority over previous success, failure and missing credentials", () => {
  for (const env of [{}, { TOSS_PROXY_API_KEY: "" }]) {
    const h = harness({ env });
    for (const row of [undefined, { state: "ok", checked_at: new Date(instant).toISOString() }, { state: "authentication", checked_at: new Date(instant).toISOString() }]) {
      assert.equal(h.model.apiHealthPresentation("toss", row, instant).label, "이용 중단");
      assert.equal(h.model.apiHealthPresentation("toss", row, instant).tone, "gray");
    }
    assert.equal(h.model.serviceSuspended("anilist"), false);
  }
});

test("board services share monitoring and preserve empty, failure and recovery without content", async () => {
  const h = harness({ env: { NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public-fixture" } });
  const observed = [];
  const modules = {
    "react": { cache: fn => fn },
    "@/lib/recipes": { recipeFilters: () => ({ q: "", category: "", page: 1 }), recipeIdValid: () => true },
    "@/lib/apiMonitoring": { observeApi: async (service, operation, classify) => {
      const result = await h.core.observeApi(service, operation, value => {
        const observation = classify(value); observed.push({ service, ...observation }); return observation;
      }); return result;
    } },
  };
  let failed = false, rows = [];
  modules["@/lib/supabase/public"] = { createSupabasePublicClient: () => ({
    rpc: () => ({ abortSignal: async () => ({ data: failed ? null : { items: rows, total_count: rows.length, page: 1 }, error: failed ? { code: "XX000", message: "private-fixture-marker" } : null }) }),
  }) };
  const recipes = h.load("src/data/recipes.ts", modules);
  assert.equal((await recipes.getRecipes({})).count, 0);
  failed = true; assert.ok((await recipes.getRecipes({})).error);
  failed = false; rows = [{ title: "private-fixture-marker" }];
  assert.equal((await recipes.getRecipes({})).count, 1);
  assert.deepEqual(observed.map(x => x.state), ["empty", "upstream-error", "ok"]);
  await h.afters.shift()();
  assert.ok(!JSON.stringify(h.writes).includes("private-fixture-marker"));
  assert.equal(h.model.serviceConfigured("recipes-read"), true);
  assert.equal(h.model.databaseObservation({ error: { code: "57014" } }).state, "timeout");
  assert.equal(h.model.databaseObservation({ error: { code: "42501" }, status: 403 }).state, "authentication");
  assert.equal(h.model.databaseObservation({ error: null, data: null }).state, "empty");
});

test("expanded monitoring flushes every service in batches accepted by the database", async () => {
  const h = harness();
  const services = Object.keys(h.model.apiServices);
  for (const service of services) {
    await h.core.observeApi(service, async () => true);
    await h.core.observeApi(service, async () => true, () => ({ state: "timeout" }));
  }
  await h.afters.shift()();
  assert.equal(h.writes.reduce((sum, write) => sum + write.p_events.length, 0), services.length * 2);
  assert.ok(h.writes.every(write => write.p_events.length <= 20));
});

test("expanded seven-day statistics accept all registered services and retain safety bounds", () => {
  const h = harness();
  const model = h.load("src/lib/apiStatisticsModel.ts");
  const daily = Object.keys(h.model.apiServices).flatMap(service => Array.from({ length: 7 }, (_, i) => ({
    service, day: "2026-11-" + (12 + i), total_count: 1, success_count: 1, limited_count: 0, duration_total_ms: 10, max_duration_ms: 10,
  })));
  assert.ok(daily.length > 70);
  assert.ok(model.parseApiStatistics({ window_start: "2026-11-11T15:00:00Z", window_end: "2026-11-18T10:00:00Z", first_observation_at: null, daily, incidents: [] }));
});
