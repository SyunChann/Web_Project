import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

function compile(path, dependencies = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(path, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText,
    { exports, FormData, URLSearchParams, AbortSignal, Date, Object, require(name) { if (name === "@/lib/apiMonitoring") return { observeApi: async (_service, operation) => operation() };
    if (name === "@/lib/apiMonitoringModel") return { databaseObservation: () => ({ state: "ok" }) };
    if (name in dependencies) return dependencies[name]; throw Error(name); } });
  return exports;
}
const model = compile("src/lib/recipes.ts");
const id = "10000000-0000-4000-8000-000000000001", owner = "20000000-0000-4000-8000-000000000001";
function form(extra = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({ title: "콩불", category: "main", ingredients: "대패삼겹 600~800g\n콩나물", ...extra })) data.set(key, value);
  return data;
}
test("ingredient-only, sauce-only and instruction-only recipes retain unspecified amounts", () => {
  assert.match(model.readRecipePayload(form()).ingredients, /600~800g/);
  assert.equal(model.readRecipePayload(form({ ingredients: "", seasoning: "고추장 3" })).seasoning, "고추장 3");
  assert.equal(model.readRecipePayload(form({ ingredients: "", steps: "핏물을 제거한다." })).steps, "핏물을 제거한다.");
  assert.deepEqual(Array.from(model.recipeSteps("1. 볶기\n\n2) 끓이기")), ["볶기", "끓이기"]);
});
test("empty recipes, unknown categories, long and non-text inputs are rejected", () => {
  for (const values of [{ title: "" }, { category: "unknown" }, { ingredients: "" }, { summary: "x".repeat(201) }, { steps: "x".repeat(20001) }]) assert.throws(() => model.readRecipePayload(form(values)));
  const bad = form(); bad.set("ingredients", new Blob(["file"]), "recipe.txt");
  assert.throws(() => model.readRecipePayload(bad));
});
test("query normalization and URLs keep recipe browsing bounded", () => {
  const filters = model.recipeFilters({ q: "  콩불  ", category: "soup", page: "2" });
  assert.equal(model.recipeHref(filters, 2), "/recipes?q=%EC%BD%A9%EB%B6%88&category=soup&page=2");
  for (const value of ["Infinity", "NaN", "0", "-1", "1.5"]) assert.equal(model.recipeFilters({ page: value }).page, 1);
  assert.equal(model.recipeFilters({ page: "99999" }).page, 10000);
  assert.equal(model.recipeFilters({ category: "constructor" }).category, "");
});
function actionHarness({ user = { id: owner, email_confirmed_at: "2026-01-01", is_anonymous: false }, oldOwner = owner, failed = false, admin = false } = {}) {
  const calls = [], invalidations = [];
  const db = { auth: { getUser: async () => ({ data: { user } }) }, from(table) {
    const call = { table, operation: "select", filters: [] }; calls.push(call);
    const value = () => {
      if (failed) return { data: null, error: Error("private database details") };
      if (table === "member_profiles") return { data: { nickname: "요리 친구" }, error: null };
      if (call.operation === "select") return { data: { author_id: oldOwner }, error: null };
      if (call.operation === "delete" && oldOwner !== user?.id && !admin) return { data: null, error: null };
      return { data: { id }, error: null };
    };
    const query = {
      select(fields) { call.fields = fields; return query; },
      eq(key, val) { call.filters.push([key, val]); return query; },
      insert(data) { call.operation = "insert"; call.payload = data; return query; },
      update(data) { call.operation = "update"; call.payload = data; return query; },
      delete() { call.operation = "delete"; return query; },
      maybeSingle: async () => value(), single: async () => value(),
    };
    return query;
  } };
  const actions = compile("src/app/actions/recipes.ts", {
    "node:crypto": { randomUUID: () => id },
    "next/cache": { updateTag: tag => invalidations.push(tag), revalidatePath: () => {} },
    "@/lib/supabase/server": { createSupabaseServerClient: async () => db },
    "@/lib/recipes": model,
    "@/lib/recipeAccess": { isRecipeAdmin: async () => admin },
  });
  return { actions, calls, invalidations };
}
test("unauthenticated and unverified users cannot create or delete recipes", async () => {
  for (const user of [null, { id: owner, email_confirmed_at: null }, { id: owner, email_confirmed_at: "yes", is_anonymous: true }]) {
    const h = actionHarness({ user });
    assert.ok((await h.actions.saveRecipe(null, form())).error);
    assert.ok((await h.actions.deleteRecipe(id)).error);
    assert.equal(h.calls.length, 0);
  }
});
test("forged author fields never override the authenticated author", async () => {
  const h = actionHarness();
  assert.equal((await h.actions.saveRecipe(null, form({ author_id: id, author_name: "forged" }))).id, id);
  const call = h.calls.find(call => call.operation === "insert");
  assert.equal(call.payload.author_id, owner);
  assert.equal(call.payload.author_name, "요리 친구");
  assert.ok(h.invalidations.includes("recipes"));
});
test("foreign recipes cannot be edited and mutations stay scoped to their author", async () => {
  const denied = actionHarness({ oldOwner: id });
  assert.ok((await denied.actions.saveRecipe(id, form())).error);
  assert.ok(!denied.calls.some(call => call.operation === "update"));
  assert.ok((await denied.actions.deleteRecipe(id)).error);
  assert.deepEqual(denied.calls.at(-1).filters, [["id", id], ["author_id", owner]]);
  const own = actionHarness();
  assert.equal((await own.actions.saveRecipe(id, form())).id, id);
  assert.deepEqual(own.calls.find(call => call.operation === "update").filters, [["id", id], ["author_id", owner]]);
});
test("failed saves do not invalidate cached recipes or expose database details", async () => {
  const h = actionHarness({ failed: true });
  const result = await h.actions.saveRecipe(null, form());
  assert.ok(result.error); assert.ok(!result.error.includes("private database"));
  assert.equal(h.invalidations.length, 0);
});
test("all 16 personal notes stay valid without invented mandatory steps", () => {
  const notes = JSON.parse(readFileSync("src/data/recipe-seed.json", "utf8"));
  assert.equal(notes.length, 16);
  assert.equal(new Set(notes.map(note => note.title)).size, 16);
  for (const note of notes) { const data = new FormData(); for (const [key, value] of Object.entries(note)) data.set(key, value); assert.equal(model.readRecipePayload(data).title, note.title); }
  assert.equal(notes.find(note => note.title === "콩불").steps, "");
});

test("numbered instruction notes stay attached to their original cooking step", () => {
  const steps = Array.from(model.recipeSteps("1. 손질\n2. 끓이기\n*간을 확인\n*쌀뜨물 대체 가능\n3. 마무리"));
  assert.deepEqual(steps, ["손질", "끓이기\n*간을 확인\n*쌀뜨물 대체 가능", "마무리"]);
  assert.deepEqual(Array.from(model.recipeSteps("볶기\n끓이기")), ["볶기", "끓이기"]);
  assert.deepEqual(Array.from(model.recipeSteps("")), []);
});
test("reviewed recipes preserve original quantities and omit editor-added warnings", () => {
  const rows = JSON.parse(readFileSync("src/data/recipe-seed.json", "utf8"));
  const get = title => rows.find(row => row.title === title);
  assert.equal(get("감자탕"), undefined);
  assert.match(get("대패 삼겹살 감자탕").steps, /물\(200ml\)/);
  assert.match(get("부타노가쿠니").seasoning, /85도.*1\.5리터.*가쓰오부시 15g/);
  assert.match(get("부타노가쿠니").steps, /1\.5L 물 넣고 80도/);
  assert.match(get("지코바 양념 및 레시피").seasoning, /고추2/);
  assert.match(get("지코바 양념 및 레시피").steps, /소고기다시다1/);
  assert.match(get("찜닭").seasoning, /물1\n다진마늘 1/);
  assert.equal(model.recipeSteps(get("꽃게해장국").steps).length, 9);
  assert.match(model.recipeSteps(get("꽃게해장국").steps)[5], /MSG.*1\/5큰술/);
  assert.equal(model.recipeSteps(get("꽃게탕&꽃게해장국 레시피").steps).length, 4);
  assert.ok(!rows.some(row => /원문|확인해야|확인 필요/.test(row.notes)));
});

test("a deleted recipe disappears from the next list read without returning a previous snapshot", async () => {
  let calls = 0;
  const snapshots = [
    { items: [{ id, title: "임시 레시피" }], total_count: 1, page: 1 },
    { items: [], total_count: 0, page: 1 },
  ];
  const api = compile("src/data/recipes.ts", {
    "server-only": {}, react: { cache: fn => fn },
    "next/cache": { unstable_cache(fn) { let prior; return async (...args) => prior ??= await fn(...args); } },
    "@/lib/recipes": model,
    "@/lib/supabase/public": { createSupabasePublicClient: () => ({
      rpc: () => ({ abortSignal: async () => ({ data: snapshots[calls++], error: null }) }),
    }) },
  });
  const first = await api.getRecipes({});
  const next = await api.getRecipes({});
  assert.equal(first.posts.length, 1);
  assert.equal(next.posts.length, 0);
  assert.equal(next.count, 0);
  assert.equal(calls, 2);
});

test("a registered admin can edit and delete another author's recipe without reassigning ownership", async () => {
  const h = actionHarness({ oldOwner: id, admin: true });
  assert.equal((await h.actions.saveRecipe(id, form())).id, id);
  const update = h.calls.find(call => call.operation === "update");
  assert.deepEqual(update.filters, [["id", id]]);
  assert.equal(Object.hasOwn(update.payload, "author_id"), false);
  assert.equal(Object.hasOwn(update.payload, "author_name"), false);
  assert.equal((await h.actions.deleteRecipe(id)).id, id);
  assert.deepEqual(h.calls.at(-1).filters, [["id", id]]);
});

test("recipe admin status comes from the DB rule, ignores forged profile data and fails closed", async () => {
  const access = compile("src/lib/recipeAccess.ts", { "server-only": {} });
  const verified = { id: owner, email_confirmed_at: "2026-01-01", is_anonymous: false, user_metadata: { nickname: "관리자", role: "admin" } };
  let calls = 0;
  const db = result => ({ rpc: async name => { calls++; assert.equal(name, "is_admin"); return result; } });
  assert.equal(await access.isRecipeAdmin(db({ data: false, error: null }), verified), false);
  assert.equal(await access.isRecipeAdmin(db({ data: true, error: null }), verified), true);
  assert.equal(await access.isRecipeAdmin(db({ data: "true", error: null }), verified), false);
  assert.equal(await access.isRecipeAdmin(db({ data: true, error: Error("not available") }), verified), false);
  const before = calls;
  assert.equal(await access.isRecipeAdmin(db({ data: true }), null), false);
  assert.equal(await access.isRecipeAdmin(db({ data: true }), { ...verified, email_confirmed_at: null }), false);
  assert.equal(calls, before);
});
