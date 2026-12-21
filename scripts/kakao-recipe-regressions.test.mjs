import test from "node:test";
import assert from "node:assert/strict";
import { loadDiscovery } from "./helpers/discovery.mjs";
const recipeModel = loadDiscovery("src/lib/recipes.ts");
function harness(options = {}) {
  const calls = [];
  const post = { id: "00000000-0000-4000-8000-000000000001", title: "콩불", category: "main", summary: "", servings: "", ingredients: "콩나물", seasoning: "간장", steps: "1. 준비\n* 주의\n2. 볶기" };
  const api = loadDiscovery("src/lib/kakaoSkill.ts", {
    "@/data/japanConvenience": { getJapanConvenienceItems: async () => { throw Error("unexpected convenience request"); } },
    "@/data/recipes": {
      getRecipes: async input => { calls.push(input); if(options.failure) throw Error("upstream"); return { posts: [post], count: 1, error: null }; },
      getRecipe: async id => { calls.push(id); return { post: options.deleted ? null : post, error: null }; },
    },
    "@/lib/chickenBreastPrices": {},
    "@/lib/japanConvenience": { convenienceChains: [] },
    "@/lib/recipes": recipeModel,
  }, { Request, Response, process: { env: {} }, setTimeout, clearTimeout });
  return { ...api, calls, post };
}
function request(utterance, extra = {}) {
  return new Request("https://site.example/api/kakao/recipes", { method: "POST", body: JSON.stringify({ userRequest: { utterance }, action: { clientExtra: extra } }) });
}
test("Kakao ingredient utterances reach the shared recipe search without title-only filtering", async () => {
  const h = harness(); const response = await h.kakaoRecipesPOST(request("콩나물 레시피 검색"));
  const body = await response.json();
  assert.equal(h.calls[0].q, "콩나물");
  assert.equal(body.template.outputs[1].listCard.items[0].title, "콩불");
  assert.equal(response.headers.get("Cache-Control"), "no-store");
});
test("exact dish searches return full material and numbered cooking steps", async () => {
  const h = harness(); const body = await (await h.kakaoRecipesPOST(request("콩불 레시피"))).json();
  assert.equal(body.template.outputs[0].textCard.title, "콩불");
  assert.match(body.template.outputs[1].simpleText.text, /콩나물/);
  assert.match(body.template.outputs[2].simpleText.text, /2\. 볶기/);
});
test("a deleted recipe link returns a missing result instead of a stale card", async () => {
  const h = harness({ deleted: true }); const body = await (await h.kakaoRecipesPOST(request("", { recipeId: h.post.id }))).json();
  assert.match(body.template.outputs[0].simpleText.text, /찾지 못/);
  assert.equal(body.template.outputs.length, 1);
});
test("recipe upstream errors return the bounded Kakao fallback", async () => {
  const h = harness({ failure: true }); const response = await h.kakaoRecipesPOST(request("콩나물"));
  const body = await response.json();
  assert.equal(response.status, 200); assert.equal(body.version, "2.0");
  assert.match(body.template.outputs[0].simpleText.text, /잠시 후/);
});
