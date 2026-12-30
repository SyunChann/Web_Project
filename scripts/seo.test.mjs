import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
function compile(path, dependencies = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(path, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, {
    exports, URLSearchParams, AbortSignal, Date, Promise, Map,
    require(name) { if (name in dependencies) return dependencies[name]; throw Error(name); },
  });
  return exports;
}
const meta = compile("src/lib/restaurantMetadata.ts");
test("domestic and overseas restaurant lists keep distinct canonical URLs and search titles", () => {
  assert.equal(meta.restaurantListMetadata({}).alternates.canonical, "/restaurants/items");
  const overseas = meta.restaurantListMetadata({ scope: "overseas" });
  assert.equal(overseas.alternates.canonical, "/restaurants/items?scope=overseas");
  assert.match(overseas.title, /해외 맛집/);
  assert.equal(meta.restaurantScope(["overseas", "domestic"]), "overseas");
  assert.equal(meta.restaurantScope("unknown"), "domestic");
});
test("canonical URLs retain pagination without keeping transient search and sort filters", () => {
  assert.equal(meta.restaurantListMetadata({ scope: "overseas", page: "2", q: "ramen", sort: "rating-desc" }).alternates.canonical, "/restaurants/items?scope=overseas&page=2");
  assert.equal(meta.restaurantListMetadata({ page: "2" }).alternates.canonical, "/restaurants/items?page=2");
  for (const page of ["0", "-1", "NaN", "1.5", ["2", "3"]]) assert.equal(meta.restaurantListMetadata({ page }).alternates.canonical, "/restaurants/items");
});
function contentApi({ tables = {}, error = false } = {}) {
  const calls = [];
  const db = { from(table) {
    const call = { table }; calls.push(call);
    const query = {
      select(fields) { call.fields = fields; return query; },
      order(field, options) { call.order = { field, ...options }; return query; },
      limit(size) { call.limit = size; return query; },
      gt(field, cursor) { call.cursor = { field, value: cursor }; return query; },
      abortSignal: async () => ({ data: (tables[table] ?? []).filter(row => !call.cursor || row.id > call.cursor.value).slice(0, call.limit), error: error ? Error("DB unavailable") : null }),
    }; return query;
  } };
  return { calls, api: compile("src/data/sitemapContent.ts", { "server-only": {}, "@/lib/supabase/public": { createSupabasePublicClient: () => db } }) };
}
test("sitemap reads use id and updated_at only and continue after the API row limit", async () => {
  const drinks = Array.from({ length: 1001 }, (_, i) => ({ id: String(i).padStart(5, "0"), updated_at: "2026-12-18T01:00:00Z" }));
  const h = contentApi({ tables: { drink_posts: drinks, recipe_posts: [{ id: "recipe-one", updated_at: "2026-12-18T02:00:00Z" }] } });
  const result = await h.api.getSitemapContent();
  assert.equal(result.drinks.length, 1001);
  assert.equal(result.recipes.length, 1);
  assert.ok(h.calls.every(call => call.fields === "id,updated_at" && call.order.field === "id" && call.order.ascending));
  assert.deepEqual(h.calls.filter(call => call.table === "drink_posts")[1].cursor, { field: "id", value: "00999" });
});
test("configured database errors do not silently publish an incomplete successful sitemap", async () => {
  const h = contentApi({ error: true });
  await assert.rejects(() => h.api.getSitemapContent(), /Sitemap content unavailable/);
});
test("sitemap includes both restaurant scopes, recipes and real update times, and drops deleted rows", async () => {
  let content = { drinks: [{ id: "drink-one", updated_at: "2026-12-18T05:00:00Z" }], recipes: [{ id: "recipe-one", updated_at: "2026-12-18T06:00:00Z" }] };
  const sitemap = compile("src/app/sitemap.ts", {
    "@/lib/japanWeather": { japanCities: [] },
    "@/data/merchandise": { getMerchandiseReviews: async () => [] },
    "@/data/restaurants": { getRestaurantsReviews: async () => [] },
    "@/data/reviews": { getReviews: async () => [] },
    "@/data/travel": { getTravels: async () => [], groupTravelPosts: () => [] },
    "@/data/watchlist": { getWatchItems: async () => [] },
    "@/data/sitemapContent": { getSitemapContent: async () => content },
    "@/lib/siteUrl": { getSiteUrl: () => "https://example.test" },
  });
  const first = await sitemap.default();
  assert.ok(first.some(item => item.url === "https://example.test/japan-drugstore" && item.changeFrequency === "weekly"));
  assert.ok(first.some(item => item.url === "https://example.test/restaurants/items?scope=overseas"));
  assert.equal(first.find(item => item.url.endsWith("/drinks/drink-one")).lastModified, "2026-12-18T05:00:00Z");
  assert.equal(first.find(item => item.url.endsWith("/recipes/recipe-one")).lastModified, "2026-12-18T06:00:00Z");
  content = { drinks: [], recipes: [] };
  assert.ok(!(await sitemap.default()).some(item => item.url.endsWith("/recipes/recipe-one")));
});
