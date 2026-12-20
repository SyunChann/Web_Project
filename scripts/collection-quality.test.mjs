import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const exports = {};
vm.runInNewContext(
  ts.transpileModule(readFileSync(new URL("../src/lib/collectionQualityModel.ts", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText,
  { exports, require: () => ({}) },
);

test("닭가슴살 수집 품질: 배치·이미지·배송비 미확인 비율", () => {
  const summary = exports.summarizeChickenQuality([
    { collected_at: "2026-12-20T08:00:00+09:00", image_url: "a", shipping_krw: 3000, category: "raw_frozen" },
    { collected_at: "2026-12-20T08:00:00+09:00", image_url: null, shipping_krw: null, category: "cooked" },
    { collected_at: "2026-12-20T20:00:00+09:00", image_url: "b", shipping_krw: 0, category: "cooked" },
  ]);
  assert.equal(summary.total, 3);
  assert.equal(summary.batches, 2);
  assert.equal(summary.imageRate, 66.7);
  assert.equal(summary.missingRate, 33.3);
  assert.equal(summary.latestBatch.total, 1);
  assert.equal(summary.groups[0].label, "조리"); assert.equal(summary.groups[0].count, 2);
});

test("편의점 수집 품질: 체인별 건수와 가격 미확인 비율", () => {
  const summary = exports.summarizeConvenienceQuality([
    { collected_at: "2026-12-18T12:00:00+09:00", image_url: "a", price_jpy: 100, release_date: null, chain: "lawson" },
    { collected_at: "2026-12-18T12:00:00+09:00", image_url: "b", price_jpy: null, release_date: null, chain: "familymart" },
  ]);
  assert.equal(summary.imageRate, 100);
  assert.equal(summary.missingRate, 50);
  assert.equal(summary.groups.length, 2);
});

test("빈 데이터는 비율을 0으로 만들지 않는다", () => {
  const summary = exports.summarizeChickenQuality([]);
  assert.equal(summary.imageRate, null);
  assert.equal(summary.missingRate, null);
  assert.equal(summary.latestBatch, null);
});
