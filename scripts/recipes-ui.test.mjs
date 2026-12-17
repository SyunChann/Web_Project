import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
const actualRequire = createRequire(import.meta.url);
const owner = "20000000-0000-4000-8000-000000000001";
const mine = "10000000-0000-4000-8000-000000000001", other = "10000000-0000-4000-8000-000000000002";
async function listHtml(user, { admin = false } = {}) {
  let ownershipReads = 0;
  const rows = [mine, other].map((id, i) => ({ id, title: i ? "다른 사람 요리" : "내 요리", category: "main", summary: "메모", servings: "", ingredient_preview: "감자", step_count: 1 }));
  const exports = {};
  const dependencies = {
    "react/jsx-runtime": actualRequire("react/jsx-runtime"),
    "next/link": { default: ({ href, children }) => React.createElement("a", { href }, children) },
    "lucide-react": { ArrowUpRight: () => null, BookOpen: () => null, ChefHat: () => null, Plus: () => null },
    "@/components/Pagination": { default: () => null },
    "@/components/recipes/RecipeListFreshness": { RecipeListFreshness: () => null },
    "@/components/recipes/DeleteRecipeButton": { DeleteRecipeButton: ({ id }) => React.createElement("button", { "data-delete-id": id }, "삭제") },
    "@/data/recipes": { getRecipes: async () => ({ posts: rows, count: 2, page: 1, error: null, filters: { q: "", category: "", page: 1 } }) },
    "@/lib/recipes": { recipeCategories: { main: "메인 요리" }, recipeHref: () => "/recipes", recipeLines: value => value.split("\n"), recipePageSize: 12 },
    "@/lib/recipeAccess": { isRecipeAdmin: async () => Boolean(user) && admin },
    "@/lib/returnTo": { loginHref: to => "/login?returnTo=" + encodeURIComponent(to) },
    "@/components/recipes/Recipes.module.css": { default: {} },
    "@/lib/supabase/session": { getSupabaseServerSession: async () => ({ user, supabase: {
      from() { ownershipReads++; return { select: () => ({ eq: () => ({ in: async () => ({ data: [{ id: mine }] }) }) }) }; },
    } }) },
  };
  vm.runInNewContext(ts.transpileModule(readFileSync("src/app/recipes/page.tsx", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, { exports, Set, Promise, require(name) { if (name in dependencies) return dependencies[name]; throw Error(name); } });
  const element = await exports.default({ searchParams: Promise.resolve({}) });
  return { html: renderToStaticMarkup(element), ownershipReads };
}
test("logged-in authors can edit and delete their list cards, while other cards remain read-only", async () => {
  const { html, ownershipReads } = await listHtml({ id: owner });
  assert.equal(ownershipReads, 1);
  assert.ok(html.includes('href="/recipes/' + mine + '/edit"'));
  assert.ok(html.includes('data-delete-id="' + mine + '"'));
  assert.ok(!html.includes('href="/recipes/' + other + '/edit"'));
  assert.ok(!html.includes('data-delete-id="' + other + '"'));
  assert.ok(!/<a[^>]*>[^<]*<button/.test(html));
});
test("a logged-in admin sees edit and delete for every recipe even with a different author ID", async () => {
  const { html, ownershipReads } = await listHtml({ id: "30000000-0000-4000-8000-000000000001" }, { admin: true });
  assert.equal(ownershipReads, 0);
  for (const postId of [mine, other]) {
    assert.ok(html.includes('href="/recipes/' + postId + '/edit"'));
    assert.ok(html.includes('data-delete-id="' + postId + '"'));
  }
});

test("anonymous readers get an explicit login route instead of hidden management with no explanation", async () => {
  const { html, ownershipReads } = await listHtml(null);
  assert.equal(ownershipReads, 0);
  assert.ok(html.includes("로그인하고 내 레시피 수정·삭제"));
  assert.ok(html.includes('/login?returnTo=%2Frecipes'));
  assert.ok(!html.includes('data-delete-id='));
});

test("list refreshes on restored navigation and visible focus, and stops when hidden or unmounted", () => {
  const listeners = new Map(), timeouts = new Map(), intervals = new Map();
  let callback, nextTimer = 0, refreshes = 0;
  const doc = { visibilityState: "visible", addEventListener: (name, fn) => listeners.set(name, fn), removeEventListener: name => listeners.delete(name) };
  const win = { addEventListener: (name, fn) => listeners.set(name, fn), removeEventListener: name => listeners.delete(name) };
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync("src/components/recipes/RecipeListFreshness.tsx", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    exports, document: doc, window: win,
    setTimeout(fn) { const id = ++nextTimer; timeouts.set(id, fn); return id; },
    clearTimeout(id) { timeouts.delete(id); },
    setInterval(fn) { const id = ++nextTimer; intervals.set(id, fn); return id; },
    clearInterval(id) { intervals.delete(id); },
    require(name) {
      if (name === "react") return { useEffect: fn => { callback = fn; }, startTransition: fn => fn() };
      if (name === "next/navigation") return { useRouter: () => ({ refresh: () => refreshes++ }) };
      throw Error(name);
    },
  });
  exports.RecipeListFreshness();
  const cleanup = callback();
  const flush = () => { const tasks = [...timeouts.values()]; timeouts.clear(); tasks.forEach(fn => fn()); };
  flush(); assert.equal(refreshes, 1);
  listeners.get("focus")(); listeners.get("pageshow")(); flush(); assert.equal(refreshes, 2);
  doc.visibilityState = "hidden"; intervals.values().next().value(); flush(); assert.equal(refreshes, 2);
  doc.visibilityState = "visible"; listeners.get("visibilitychange")(); flush(); assert.equal(refreshes, 3);
  cleanup(); assert.equal(listeners.size, 0); assert.equal(intervals.size, 0); assert.equal(timeouts.size, 0);
});

function recipeView(path, { admin }) {
  const exports = {};
  const post = { id: mine, title: "기존 레시피", category: "main", author_id: owner, author_name: "원래 작성자", updated_at: "2026-12-17T00:00:00Z", ingredients: "감자", seasoning: "", steps: "끓이기", notes: "", summary: "", servings: "" };
  const deps = {
    "react/jsx-runtime": actualRequire("react/jsx-runtime"),
    "next/link": { default: ({ href, children }) => React.createElement("a", { href }, children) },
    "next/navigation": { redirect: href => { throw Error("REDIRECT:" + href); }, notFound: () => { throw Error("NOT_FOUND"); } },
    "lucide-react": { CookingPot: () => null, ListChecks: () => null, NotebookPen: () => null },
    "@/data/recipes": { getRecipe: async () => ({ post, error: null }) },
    "@/lib/recipeAccess": { isRecipeAdmin: async () => admin },
    "@/lib/supabase/session": { getSupabaseServerSession: async () => ({ user: { id: "30000000-0000-4000-8000-000000000001" }, supabase: {} }) },
    "@/lib/returnTo": { loginHref: to => "/login?returnTo=" + encodeURIComponent(to) },
    "@/lib/postMetadata": { postMetadata: () => ({}) },
    "@/lib/recipes": { recipeCategories: { main: "메인 요리" }, recipeSteps: () => ["끓이기"] },
    "@/components/recipes/RecipeForm": { RecipeForm: ({ post }) => React.createElement("form", { "data-recipe-form": post.id }) },
    "@/components/recipes/IngredientChecklist": { IngredientChecklist: () => null },
    "@/components/recipes/DeleteRecipeButton": { DeleteRecipeButton: ({ id }) => React.createElement("button", { "data-delete-id": id }, "삭제") },
    "@/components/recipes/Recipes.module.css": { default: {} },
  };
  vm.runInNewContext(ts.transpileModule(readFileSync(path, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText,
    { exports, Date, Intl, Promise, require(name) { if (name in deps) return deps[name]; throw Error(name); } });
  return exports.default;
}
test("admin detail controls and edit route both work for a different original author", async () => {
  const detail = recipeView("src/app/recipes/[id]/page.tsx", { admin: true });
  const html = renderToStaticMarkup(await detail({ params: Promise.resolve({ id: mine }) }));
  assert.ok(html.includes('href="/recipes/' + mine + '/edit"'));
  assert.ok(html.includes('data-delete-id="' + mine + '"'));
  const edit = recipeView("src/app/recipes/[id]/edit/page.tsx", { admin: true });
  assert.ok(renderToStaticMarkup(await edit({ params: Promise.resolve({ id: mine }) })).includes('data-recipe-form="' + mine + '"'));
  const denied = recipeView("src/app/recipes/[id]/edit/page.tsx", { admin: false });
  await assert.rejects(() => denied({ params: Promise.resolve({ id: mine }) }), /REDIRECT:/);
});
