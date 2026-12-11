import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
const row = { id: "cafe", title: "Visit", store_name: "Cafe", rating: "4.5", address: null, summary: "Summary", map_url: null, latitude: 35, longitude: 139 };
function harness(responses) {
  const calls = [], caches = [], exports = {};
  const client = responses === null ? null : { from(table) {
    const call = { table, not: [] }; calls.push(call);
    const query = {
      select(fields) { call.fields = fields.split(","); return query; },
      not(...args) { call.not.push(args); return query; },
      or(scope) { call.or = scope; return query; },
      eq(...scope) { call.eq = scope; return query; },
      async order(...args) { call.order = args; return responses.shift(); },
    };
    return query;
  } };
  const modules = {
    "../../data/overseas-restaurant-image-sources.json": [],
    "@/lib/restaurantPhotos": { storedRestaurantPhoto: value => value },
    "next/cache": { unstable_cache(fn, key, options) { caches.push({ key, options }); return fn; } },
    "@/lib/supabase/public": { createSupabasePublicClient: () => client },
    "@/data/contentPage": { fetchContentPage: async () => { throw Error("unexpected list query"); } },
  };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync("src/data/restaurants.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require(name) { if (!(name in modules)) throw Error(name); return modules[name]; } });
  return { calls, caches, get: exports.getRestaurantMapItems };
}
test("both maps query only marker fields, preserve scope, coordinates, ratings and cache invalidation", async () => {
  for (const scope of ["domestic", "overseas"]) {
    const h = harness([{ data: [row, { ...row, id: "missing-coordinate", latitude: null }], error: null }]);
    const result = await h.get(scope);
    assert.equal(h.calls.length, 1);
    const call = h.calls[0];
    assert.equal(call.table, "restaurant_reviews");
    assert.equal(call.fields.length, 9);
    for (const unnecessary of ["review", "thumbnail", "author_id", "place_id", "*"]) assert.equal(call.fields.includes(unnecessary), false);
    assert.equal(JSON.stringify(call.not), JSON.stringify([["latitude", "is", null], ["longitude", "is", null]]));
    if (scope === "domestic") assert.equal(call.or, "scope.eq.domestic,scope.is.null");
    else assert.equal(JSON.stringify(call.eq), JSON.stringify(["scope", "overseas"]));
    assert.equal(result.length, 1); assert.equal(result[0].storeName, "Cafe");
    assert.equal(result[0].rating, 4.5); assert.equal(result[0].latitude, 35); assert.equal(result[0].longitude, 139);
    assert.equal(result[0].address, undefined); assert.equal(result[0].summary, "Summary");
    const cache = h.caches.find(cache => cache.key.includes("restaurant-map-items-v1"));
    assert.equal(cache.options.revalidate, 60); assert.equal(cache.options.tags.join(","), "restaurants");
  }
});
test("only domestic maps on legacy schemas retry without a scope filter", async () => {
  const missingScope = { data: null, error: { code: "42703" } };
  const domestic = harness([missingScope, { data: [row], error: null }]);
  assert.equal((await domestic.get("domestic")).length, 1);
  assert.equal(domestic.calls.length, 2); assert.equal(domestic.calls[1].or, undefined);
  assert.equal(domestic.calls[1].fields.includes("review"), false);
  for (const [scope, error] of [["overseas", { code: "42703" }], ["domestic", { code: "42501" }]]) {
    const h = harness([{ data: null, error }]);
    assert.equal((await h.get(scope)).length, 0); assert.equal(h.calls.length, 1);
  }
  assert.equal((await harness(null).get("domestic")).length, 0);
});
