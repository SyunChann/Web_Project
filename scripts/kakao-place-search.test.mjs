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
function domesticHarness() {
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
  const modules = {
    react, "react/jsx-runtime": require("react/jsx-runtime"),
    "lucide-react": { Loader2: () => null, MapPin: () => null, Search: () => null },
    "@/lib/kakaoMaps": { loadKakaoMapsScript: async () => {} },
  };
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync("src/components/DomesticPlaceSearch.tsx", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, {
    exports, console: { error() {} },
    window: { kakao: { maps: { services: { Status: { OK: "OK", ZERO_RESULT: "ZERO_RESULT" }, Places: class { keywordSearch(query, callback) { requests.push({ query, callback }); } } } } }, setTimeout(fn) { const id = ++timerId; timers.set(id, fn); return id; }, clearTimeout(id) { timers.delete(id); } },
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
      tree = exports.DomesticPlaceSearch({ onSelectPlace: data => selections.push(data) });
      while (pendingEffects.length) pendingEffects.shift()();
      return tree;
    },
    input(value) { nodes(tree).find(node => node.type === "input").props.onChange({ target: { value } }); api.render(); },
    runTimers() { const jobs = [...timers.values()]; timers.clear(); for (const job of jobs) job(); api.render(); },
    click() { const button = nodes(tree).find(node => node.type === "button"); assert.ok(button, "expected a suggestion"); button.props.onClick(); api.render(); },
    choose() { nodes(tree).filter(node => node.type === "button")[1].props.onClick(); api.render(); },
    texts() { return JSON.stringify(tree); },
    unmount() { for (const slot of slots) slot?.cleanup?.(); },
    async ready() { api.render(); await flush(); api.render(); },
    async settle() { await flush(); api.render(); },
  };
  return api;
}
const domesticResult = { id: "123", place_name: "서울 식당", category_name: "음식점", road_address_name: "서울로 1", address_name: "지번", phone: "", y: "37.5", x: "127", place_url: "https://place.map.kakao.com/123" };
test("domestic selection delivers all saved fields and displays address and coordinates", async () => {
 const h = domesticHarness(); await h.ready(); h.input("서울"); h.click(); await h.settle();
 h.requests[0].callback([domesticResult], "OK"); await h.settle(); h.choose();
 assert.equal(h.selections.length, 1);
 assert.deepEqual(JSON.parse(JSON.stringify(h.selections[0])), { storeName: "서울 식당", address: "서울로 1", latitude: 37.5, longitude: 127, mapUrl: domesticResult.place_url, placeId: "123" });
 assert.match(h.texts(), /선택 완료/); assert.match(h.texts(), /서울로 1/);
});
test("domestic query edits ignore stale callbacks and distinguish provider errors from empty results", async () => {
 const h = domesticHarness(); await h.ready(); h.input("이전"); h.click(); await h.settle(); h.input("다음");
 h.requests[0].callback([domesticResult], "OK"); await h.settle(); assert.doesNotMatch(h.texts(), /서울 식당/);
 h.click(); await h.settle(); h.requests[1].callback([], "ERROR"); await h.settle(); assert.match(h.texts(), /요청에 실패/);
 h.click(); await h.settle(); h.requests[2].callback([], "ZERO_RESULT"); await h.settle(); assert.match(h.texts(), /검색 결과가 없습니다/);
});
function sdkHarness() {
 let element, timer, callback;
 const window = { setTimeout(fn) { timer = fn; return 1; }, clearTimeout() {} };
 const document = { getElementById: () => element, createElement: () => ({ addEventListener(type, fn) { this[type] = fn; }, removeEventListener() {}, remove() { element = null; } }), head: { appendChild(script) { element = script; } } };
 const exports = {};
 vm.runInNewContext(ts.transpileModule(fs.readFileSync("src/lib/kakaoMaps.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, { exports, window, document, process: { env: { NEXT_PUBLIC_KAKAO_JS_KEY: "fixture" } } });
 return { load: exports.loadKakaoMapsScript, window, script: () => element, timeout: () => timer(), stub() { window.kakao = { maps: { load(fn) { callback = fn; } } }; }, complete() { window.kakao.maps.Map = function() {}; window.kakao.maps.services = { Places: function() {} }; callback(); } };
}
test("SDK shares concurrent initialization and waits for Maps services despite a namespace stub", async () => {
 const h = sdkHarness(); h.stub(); let done = false;
 const first = h.load(); assert.equal(h.load(), first); first.then(() => { done = true; });
 await flush(); assert.equal(done, false); h.complete(); await first; assert.equal(done, true);
});
test("SDK errors remove failed scripts and allow a new attempt", async () => {
 const h = sdkHarness(); const first = h.load(); h.script().error(); await assert.rejects(first); await flush();
 const second = h.load(); assert.ok(h.script()); h.timeout(); await assert.rejects(second, /초過|초과/);
});
