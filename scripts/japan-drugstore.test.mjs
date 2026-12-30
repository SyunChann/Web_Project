import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import * as React from "react";
import * as jsx from "react/jsx-runtime";
import * as icons from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";

function load(path, modules = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, {
    exports, URL, Intl, Date, AbortSignal,
    require(name) {
      if (name === "server-only") return {};
      if (name in modules) return modules[name];
      throw Error(name);
    },
  });
  return exports;
}
const model = load("src/lib/japanDrugstore.ts");
const now = Date.parse("2026-12-30T12:00:00Z");
function offer(source, price, extra = {}) {
  return {
    source, price_jpy: price,
    url: source === "matsukiyo" ? "https://www.matsukiyococokara-online.com/store/catalog/product/view/id/1234567890123" : "https://shop.tsuruha.co.jp/item/123456.html",
    collected_at: "2026-12-30T06:40:33Z", expires_at: "2027-01-06T06:40:33Z", ...extra,
  };
}
function product(id, offers = [], extra = {}) {
  return { id, name_ko: "동전파스", name_ja: "ロイヒつぼ膏", category: "상비약·건강", spec: "156매", image_url: null, drugstore_offers_current: offers, ...extra };
}
function items(catalogue) { return catalogue.groups.flatMap(group => group.products); }

test("드럭스토어는 고정 카테고리와 숫자 ID 순으로 묶고 오퍼가 없는 상품도 유지한다", () => {
  const input = [product(12), product(2), product(3, [], { category: "메이크업·생활·영양" }), product(4, null, { category: "스킨케어·선케어·헤어" })];
  const result = model.buildDrugstoreCatalogue(input, now);
  assert.equal(result.groups.map(g => g.name).join("|"), "상비약·건강|스킨케어·선케어·헤어|메이크업·생활·영양");
  assert.equal(result.groups[0].products.map(p => p.id).join(","), "2,12");
  assert.equal(result.productCount, 4);
  assert.equal(result.offerCount, 0);
  assert.equal(result.collectedAt, null);
  assert.equal(input[0].id, 12);
});

test("두 체인의 상품가만 비교하고 동가·한쪽 가격·양쪽 누락을 구분한다", () => {
  const result = model.buildDrugstoreCatalogue([
    product(1, [offer("matsukiyo", 1188), offer("tsuruha", 798)]),
    product(2, [offer("matsukiyo", 657), offer("tsuruha", 770)]),
    product(3, [offer("matsukiyo", 1000), offer("tsuruha", 1000)]),
    product(4, [offer("matsukiyo", 1000)]),
    product(5),
  ], now);
  const values = items(result);
  assert.equal(values[0].lowerPriceShop, "tsuruha");
  assert.equal(values[1].lowerPriceShop, "matsukiyo");
  assert.equal(values[2].lowerPriceShop, null);
  assert.equal(values[2].equalPrices, true);
  assert.equal(values[3].lowerPriceShop, null);
  assert.equal(values[3].equalPrices, false);
  assert.equal(Object.keys(values[4].offers).length, 0);
  assert.equal(result.offerCount, 7);
  assert.equal(model.drugstorePrice(1188), "¥1,188");
});

test("만료 경계·잘못된 가격·잘못된 날짜·다른 출처를 제외하며 무료 배송을 만들지 않는다", () => {
  for (const extra of [
    { expires_at: new Date(now).toISOString() },
    { expires_at: new Date(now - 1).toISOString() },
    { expires_at: "invalid" },
    { collected_at: "invalid" },
    { collected_at: new Date(now + 600000).toISOString() },
    { price_jpy: null }, { price_jpy: -1 }, { price_jpy: 1.5 }, { price_jpy: "798" },
    { url: "https://evil.test/item" },
    { source: "yahoo_shopping" },
  ]) {
    const result = model.buildDrugstoreCatalogue([product(1, [offer("tsuruha", 798, extra)])], now);
    assert.equal(result.offerCount, 0, JSON.stringify(extra));
    assert.equal(result.collectedAt, null);
    assert.equal(result.productCount, 1);
  }
  const value = items(model.buildDrugstoreCatalogue([product(1, [offer("tsuruha", 798, { shipping_jpy: null, total_jpy: null })])], now))[0];
  assert.equal(value.offers.tsuruha.price, 798);
  assert.equal("total_jpy" in value.offers.tsuruha, false);
  assert.equal("shipping_jpy" in value.offers.tsuruha, false);
});

test("최신 유효 오퍼만 남기고 최신 수집 시각과 일본 날짜 경계를 계산한다", () => {
  const result = model.buildDrugstoreCatalogue([product(1, [
    offer("matsukiyo", 1188, { collected_at: "2026-12-29T23:00:00Z" }),
    offer("matsukiyo", 1100, { collected_at: "2026-12-30T01:00:00+09:00" }),
    offer("tsuruha", 798),
  ])], now);
  assert.equal(items(result)[0].offers.matsukiyo.price, 1188);
  assert.equal(result.offerCount, 2);
  assert.equal(result.collectedAt, "2026-12-30T06:40:33.000Z");
  assert.equal(model.drugstoreCollectedDate("2026-12-30T15:00:00Z"), "2026-12-31");
  assert.equal(model.drugstoreCollectedDate("2026-12-30T14:59:59Z"), "2026-12-30");
  assert.equal(model.drugstoreCollectedDate(null), null);
  assert.equal(model.drugstoreCollectedDate("invalid"), null);
});

test("공식 HTTPS 링크만 허용하고 다른 체인·인증 정보·포트·유사 호스트를 거부한다", () => {
  assert.ok(model.drugstoreUrl(offer("matsukiyo", 1).url, "matsukiyo"));
  assert.ok(model.drugstoreUrl(offer("tsuruha", 1).url, "tsuruha"));
  for (const value of [
    null, "javascript:alert(1)", "http://shop.tsuruha.co.jp/a", "https://shop.tsuruha.co.jp.evil.test/a",
    "https://user:pass@shop.tsuruha.co.jp/a", "https://shop.tsuruha.co.jp:8080/a",
    "https://www.matsukiyococokara-online.com/a",
  ]) assert.equal(model.drugstoreUrl(value, "tsuruha"), null);
});

function harness({ configured = true, fail = false, throws = false, rows = [] } = {}) {
  const calls = [];
  const db = { from(table) {
    const call = { table, filters: [], orders: [] }; calls.push(call);
    const query = {
      select(fields) { call.fields = fields; return query; },
      eq(column, value) { call.filters.push(["eq", column, value]); return query; },
      gt(column, value) { call.filters.push(["gt", column, value]); return query; },
      order(column, options) { call.orders.push([column, options]); return query; },
      async abortSignal(signal) {
        call.hasSignal = signal instanceof AbortSignal;
        if (throws) throw new Error("timeout");
        return { data: rows, error: fail ? { code: "42501" } : null };
      },
    };
    return query;
  } };
  return { calls, api: load("src/data/japanDrugstore.ts", {
    "@/lib/japanDrugstore": model,
    "@/lib/supabase/public": { createSupabasePublicClient: () => configured ? db : null },
  }) };
}
test("공개 조회는 활성 상품과 만료 필터를 적용하며 오퍼 없는 상품을 제거하지 않는다", async () => {
  const h = harness({ rows: [product(1)] });
  const result = await h.api.getJapanDrugstorePrices();
  assert.equal(result.state, "ready");
  assert.equal(result.productCount, 1);
  assert.equal(h.calls.length, 1);
  const call = h.calls[0];
  assert.equal(call.table, "drugstore_products");
  assert.equal(call.filters[0].join(","), "eq,is_active,true");
  assert.equal(call.filters[1][1], "drugstore_offers_current.expires_at");
  assert.ok(Number.isFinite(Date.parse(call.filters[1][2])));
  assert.ok(!call.fields.includes("!inner") && !call.fields.includes("*"));
  assert.ok(call.fields.includes("image_url"));
  assert.ok(!/shipping_jpy|total_jpy|collection_runs/.test(call.fields));
  assert.equal(call.orders.map(item => item[0]).join(","), "category,id");
  assert.ok(call.hasSignal);
});

test("DB 설정 없음·조회 실패·시간 초과는 정상 빈 목록과 구분한다", async () => {
  assert.equal((await harness().api.getJapanDrugstorePrices()).state, "ready");
  for (const options of [{ configured: false }, { fail: true }, { throws: true }]) {
    assert.equal((await harness(options).api.getJapanDrugstorePrices()).state, "unavailable");
  }
});

const imageModule = load("src/components/discovery/DrugstoreProductImage.tsx", {
  react: React, "react/jsx-runtime": jsx,
  "next/image": { default: ({ unoptimized, ...props }) => jsx.jsx("img", { ...props, "data-unoptimized": String(unoptimized) }) },
  "./JapanDrugstore.module.css": { default: new Proxy({}, { get: (_, key) => String(key) }) },
});

async function render(result) {
  const css = { default: new Proxy({}, { get: (_, key) => String(key) }) };
  const api = load("src/app/japan-drugstore/page.tsx", {
    "react/jsx-runtime": jsx, "lucide-react": icons,
    "@/lib/japanDrugstore": model,
    "@/components/discovery/DrugstoreProductImage": imageModule,
    "@/data/japanDrugstore": { getJapanDrugstorePrices: async () => result },
    "@/components/discovery/Discovery.module.css": css,
    "@/components/discovery/JapanDrugstore.module.css": css,
  });
  return { html: renderToStaticMarkup(await api.default()), metadata: api.metadata, dynamic: api.dynamic };
}

test("가격 화면은 상품·규격·원문 링크·낮은 상품가와 필수 고지를 표시하고 이미지를 복제하지 않는다", async () => {
  const catalog = model.buildDrugstoreCatalogue([
    product(1, [offer("matsukiyo", 1188), offer("tsuruha", 798)]),
    product(2, [offer("matsukiyo", 1000)]),
    product(3, [], { name_ko: "<script>alert(1)</script>", name_ja: null }),
  ], now);
  const { html, metadata, dynamic } = await render({ state: "ready", ...catalog });
  assert.ok(html.includes("156매") && html.includes('lang="ja"') && html.includes("¥1,188") && html.includes("¥798"));
  assert.equal((html.match(/class="badge"/g) ?? []).length, 1);
  assert.ok(html.includes("현재 확인된 온라인 가격 없음"));
  assert.ok(html.includes("매장 가격과 다를 수 있습니다.") && html.includes("배송비 제외") && html.includes("효능을 보장하거나"));
  assert.ok(html.includes('rel="noopener noreferrer"'));
  assert.match(html, /datetime="2026-12-30"/i);
  assert.ok(html.includes("&lt;script&gt;") && !html.includes("<script>alert"));
  assert.ok(!/<img|¥0|무료배송|가격 추이/.test(html));
  assert.equal(metadata.alternates.canonical, "/japan-drugstore");
  assert.equal(metadata.openGraph.url, "/japan-drugstore");
  assert.equal(metadata.twitter.card, "summary_large_image");
  assert.equal(dynamic, "force-dynamic");
});

test("갱신 지연·상품 없음·조회 실패를 별도 표시하고 만료 가격을 되살리지 않는다", async () => {
  const emptyOffers = { state: "ready", ...model.buildDrugstoreCatalogue([product(1, [offer("matsukiyo", 1188, { expires_at: new Date(now).toISOString() })])], now) };
  const delayed = (await render(emptyOffers)).html;
  assert.ok(delayed.includes("가격 갱신 지연 중"));
  assert.ok(delayed.includes('data-drugstore-product="1"'));
  assert.ok(!delayed.includes("¥1,188"));
  const empty = (await render({ state: "ready", ...model.buildDrugstoreCatalogue([], now) })).html;
  assert.ok(empty.includes("등록된 상품이 없습니다") && !empty.includes("가격 갱신 지연 중"));
  const failed = (await render({ state: "unavailable" })).html;
  assert.ok(failed.includes("가격 정보를 불러오지 못했습니다") && !failed.includes("가격 갱신 지연 중"));
});

test("메뉴와 사이트맵에 일본 드럭스토어 경로를 등록한다", () => {
  const navigation = load("src/lib/siteNavigation.ts");
  assert.equal(navigation.siteSectionLabel("/japan-drugstore"), "일본 드럭스토어 가격");
  assert.ok(navigation.informationNavigationGroups.find(group => group.label === "여행 정보").items.some(item => item.href === "/japan-drugstore"));
});

test("상품 이미지는 확인한 공식 경로만 그대로 유지하고 누락·다른 호스트를 제외한다", () => {
  const image = "https://shop.tsuruha.co.jp/media/catalog/product/1/0/10000500_1.jpg";
  assert.equal(model.drugstoreImageUrl(image), image);
  for (const bad of [null, "", "javascript:alert(1)", image.replace("https:", "http:"),
    image.replace("shop.tsuruha.co.jp", "shop.tsuruha.co.jp.evil.test"),
    image.replace("https://", "https://user:pass@"), image.replace(".jp/", ".jp:8080/"),
    "https://shop.tsuruha.co.jp/item/123456.jpg", image.replace(".jpg", ".svg")]) {
    assert.equal(model.drugstoreImageUrl(bad), null);
  }
  const result = model.buildDrugstoreCatalogue([product(1, [], { image_url: image }), product(2)], now);
  assert.equal(items(result)[0].imageUrl, image);
  assert.equal(items(result)[1].imageUrl, null);
});

test("공식 사진을 직접 표시하고 최적화·재호스팅 주소와 빈 이미지 자리를 만들지 않는다", async () => {
  const image = "https://shop.tsuruha.co.jp/media/catalog/product/1/0/10000500_1.jpg";
  const result = model.buildDrugstoreCatalogue([product(1, [offer("tsuruha", 798)], { image_url: image }), product(2)], now);
  const { html } = await render({ state: "ready", ...result });
  assert.equal((html.match(/<img /g) ?? []).length, 1);
  assert.ok(html.includes('src="' + image + '"') && html.includes('data-unoptimized="true"'));
  assert.ok(html.includes('loading="lazy"'));
  assert.match(html, /referrerpolicy="no-referrer"/i);
  assert.ok(!/\/_next\/image|\/api\/images|image-variants|상품 이미지 준비 중/.test(html));
  assert.equal((html.match(/data-drugstore-product=/g) ?? []).length, 2);
});
