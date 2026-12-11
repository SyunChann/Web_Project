import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
function harness() {
  const slots = [], pendingEffects = [], timers = new Map(), requests = [], selections = [];
  let cursor = 0, timerId = 0, tree;
  const react = {
    useId: () => "place-search",
    useRef(value) { const index = cursor++; return slots[index] ??= { current: value }; },
    useState(value) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = value;
      return [slots[index], next => { slots[index] = typeof next === "function" ? next(slots[index]) : next; }];
    },
    useEffect(effect, deps) {
      const index = cursor++, previous = slots[index];
      if (!previous || deps.some((value, i) => !Object.is(value, previous.deps[i]))) {
        slots[index] = { deps, cleanup: previous?.cleanup };
        pendingEffects.push(() => {
          previous?.cleanup?.();
          slots[index].cleanup = effect();
        });
      }
    },
  };
  const library = { AutocompleteSuggestion: { fetchAutocompleteSuggestions(request) {
    const job = deferred(); requests.push({ request, ...job }); return job.promise;
  } } };
  const modules = {
    react, "react/jsx-runtime": require("react/jsx-runtime"),
    "lucide-react": { CheckCircle2: () => null, Search: () => null },
    "@/lib/googleMaps": { loadGoogleMapsLibrary: async () => library },
  };
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync("src/components/PlaceSearch.tsx", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, {
    exports, console: { error() {} },
    window: { setTimeout(fn) { const id = ++timerId; timers.set(id, fn); return id; }, clearTimeout(id) { timers.delete(id); } },
    require(name) { if (!(name in modules)) throw Error(name); return modules[name]; },
  });
  function nodes(node) {
    if (!node || typeof node !== "object") return [];
    return [node, ...[node.props?.children].flat(Infinity).flatMap(nodes)];
  }
  const api = {
    requests, selections,
    render() {
      cursor = 0;
      tree = exports.PlaceSearch({ includedRegionCodes: ["jp"], onSelectPlace: data => selections.push(data) });
      while (pendingEffects.length) pendingEffects.shift()();
      return tree;
    },
    input(value) { nodes(tree).find(node => node.type === "input").props.onChange({ target: { value } }); api.render(); },
    runTimers() { const jobs = [...timers.values()]; timers.clear(); for (const job of jobs) job(); api.render(); },
    click() { const button = nodes(tree).find(node => node.type === "button"); assert.ok(button, "expected a suggestion"); button.props.onClick(); api.render(); },
    texts() { return JSON.stringify(tree); },
    unmount() { for (const slot of slots) slot?.cleanup?.(); },
    async ready() { api.render(); await flush(); api.render(); },
    async settle() { await flush(); api.render(); },
  };
  return api;
}
function suggestion(name = "Tokyo Cafe", details = Promise.resolve()) {
  return { placePrediction: { text: { toString: () => name }, toPlace: () => ({
    displayName: name, formattedAddress: "Tokyo", id: "place-id",
    location: { lat: () => 35, lng: () => 139 },
    fetchFields: () => details,
  }) } };
}
test("choosing a place stops autocomplete; editing the selection starts it again", async () => {
  const h = harness(); await h.ready();
  h.input("Tokyo"); h.runTimers();
  h.requests[0].resolve({ suggestions: [suggestion()] }); await h.settle();
  h.click(); await h.settle(); h.runTimers();
  assert.equal(h.requests.length, 1);
  assert.equal(h.selections.length, 1);
  assert.equal(h.selections[0].storeName, "Tokyo Cafe");
  assert.match(h.texts(), /선택 완료/);
  h.input("Osaka"); h.runTimers();
  assert.equal(h.requests.length, 2);
});
test("clearing a query ignores both late success and late failure without restoring suggestions", async () => {
  for (const failure of [false, true]) {
    const h = harness(); await h.ready();
    h.input("Tokyo"); h.runTimers(); h.input("");
    if (failure) h.requests[0].reject(Error("late error"));
    else h.requests[0].resolve({ suggestions: [suggestion("stale suggestion")] });
    await h.settle();
    assert.doesNotMatch(h.texts(), /stale suggestion|장소를 검색하는 중|장소 검색 중 오류/);
    assert.equal(h.selections.length, 0);
  }
});
test("equal region codes in new arrays do not repeat requests, and changed queries reject older results", async () => {
  const h = harness(); await h.ready();
  h.input("Tokyo"); h.runTimers(); h.render(); h.runTimers();
  assert.equal(h.requests.length, 1);
  assert.equal(h.requests[0].request.includedRegionCodes.join(","), "jp");
  h.input("Osaka"); h.runTimers();
  h.requests[1].resolve({ suggestions: [suggestion("new result")] }); await h.settle();
  h.requests[0].resolve({ suggestions: [suggestion("old result")] }); await h.settle();
  assert.match(h.texts(), /new result/); assert.doesNotMatch(h.texts(), /old result/);
});
test("editing while place details load cannot apply an obsolete selection", async () => {
  const h = harness(); await h.ready(); const details = deferred();
  h.input("Tokyo"); h.runTimers();
  h.requests[0].resolve({ suggestions: [suggestion("Tokyo Cafe", details.promise)] }); await h.settle();
  h.click(); h.input("Osaka"); details.resolve(); await h.settle();
  assert.equal(h.selections.length, 0);
  assert.doesNotMatch(h.texts(), /選択|선택 완료/);
  h.runTimers(); assert.equal(h.requests.length, 2);
});
test("unmount invalidates an in-flight place selection", async () => {
  const h = harness(); await h.ready(); const details = deferred();
  h.input("Tokyo"); h.runTimers();
  h.requests[0].resolve({ suggestions: [suggestion("Tokyo Cafe", details.promise)] }); await h.settle();
  h.click(); h.unmount(); details.resolve(); await flush();
  assert.equal(h.selections.length, 0);
});
