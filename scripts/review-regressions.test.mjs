import test from "node:test";
import assert from "node:assert/strict";
import { File } from "node:buffer";
import { loadDiscovery } from "./helpers/discovery.mjs";

const coordinates = loadDiscovery("src/lib/coordinates.ts");
test("missing coordinates stay absent and real zero coordinates remain valid", () => {
  for (const pair of [[null, null], [undefined, undefined], ["", ""], ["  ", null]]) {
    const value = coordinates.readCoordinates(...pair);
    assert.equal(value.latitude, null); assert.equal(value.longitude, null);
  }
  for (const pair of [[0, 0], ["0", "139"], [-90, -180], [90, 180]]) {
    const value = coordinates.readCoordinates(...pair);
    assert.equal(value.latitude, Number(pair[0])); assert.equal(value.longitude, Number(pair[1]));
  }
});
test("incomplete, malformed and out-of-range coordinates are rejected", () => {
  for (const pair of [[null, "139"], ["35", ""], [NaN, 1], [Infinity, 1], [91, 1], [1, -181], ["bad", 1], [true, 1], [{}, 1]]) {
    assert.throws(() => coordinates.readCoordinates(...pair), /좌표/);
  }
});
function harness(user = { id: "owner" }, options = {}) {
  const rows = new Map(), writes = [], invalidations = [], entries = new Map(), rpcCalls = [];
  const cache = {
    unstable_cache: (work, keys, options) => async (...args) => {
      const key = JSON.stringify([keys, args]);
      if (!entries.has(key)) entries.set(key, { value: await work(...args), tags: options.tags });
      return entries.get(key).value;
    },
    updateTag: tag => { invalidations.push(["tag", tag]); for (const [key, value] of entries) if (value.tags.includes(tag)) entries.delete(key); },
    revalidatePath: path => invalidations.push(["path", path]),
  };
  const client = {
    rpc: async (name, args) => {
      assert.equal(name, "manage_travel_v1");
      rpcCalls.push(args);
      if (options.rpcError) return { error: { message: "묶음 저장 실패" } };
      writes.push(["travel", args.p_delete ? "delete" : "update", args.p_id]);
      if (args.p_delete) rows.delete(args.p_id);
      else rows.set(args.p_id, { ...rows.get(args.p_id), ...args.p_payload });
      return { data: options.affectedIds ?? [args.p_id], error: null };
    },
    auth: { getUser: async () => ({ data: { user } }) },
    from: table => {
      let id, operation, payload;
      const q = {
        select: () => q, eq: (field, value) => { if (field === "id") id = value; return q; },
        not: () => q, or: () => q,
        order: async () => ({ data: [...rows.values()], error: null }),
        maybeSingle: async () => ({ data: rows.get(id) ?? null, error: null }),
        insert: async value => { writes.push([table, value]); rows.set(value.id, value); return { error: null }; },
        update: value => { operation = "update"; payload = value; return q; },
        delete: () => { operation = "delete"; return q; },
        then: resolve => {
          writes.push([table, operation, id]);
          if (operation === "delete") rows.delete(id);
          if (operation === "update") rows.set(id, { ...rows.get(id), ...payload });
          return Promise.resolve({ error: null }).then(resolve);
        },
      };
      return q;
    },
  };
  const modules = {
    "@/lib/coordinates": coordinates,
    "@/lib/restaurantPhotos": { storedRestaurantPhoto: value => value || null },
    "@/lib/thumbnailReference": { readUploadedThumbnail: async () => options.thumbnail ?? null },
    crypto: { randomUUID: () => "fixture" },
    "next/cache": cache,
    "next/navigation": { redirect: href => { throw Object.assign(Error("redirect"), { href }); } },
    "@/lib/returnTo": { loginHref: () => "/login" },
    "@/lib/contentPermissions": { canManageContent: (actor, author) => actor?.id === author || actor?.role === "admin" },
    "@/lib/discord": { notifyDiscord: async () => {} },
    "@/lib/supabase/server": { createSupabaseServerClient: async () => client },
    "@/lib/supabase/public": { createSupabasePublicClient: () => client },
    "@/data/contentPage": { fetchContentPage: async () => ({ rows: [] }) },
    "../../data/overseas-restaurant-image-sources.json": { default: [] },
  };
  const globals = { File, FormData };
  return { rows, writes, invalidations, rpcCalls,
    restaurants: loadDiscovery("src/app/actions/restaurants.ts", modules, globals),
    travel: loadDiscovery("src/app/actions/travel.ts", modules, globals),
    data: loadDiscovery("src/data/restaurants.ts", modules),
  };
}
function form(overrides = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({ id: "fixture", scope: "overseas", title: "Visit", storeName: "Manual place", summary: "Summary", review: "Review", rating: "4", ...overrides })) data.set(key, value);
  return data;
}
test("restaurant and travel creation store null for manual places, and preserve selected coordinates", async () => {
  for (const board of ["restaurants", "travel"]) for (const pair of [null, ["0", "139"]]) {
    const h = harness();
    const data = form({ ...(board === "travel" ? { scope: "domestic", category: "other" } : {}), ...(pair ? { latitude: pair[0], longitude: pair[1] } : {}) });
    await (board === "restaurants" ? h.restaurants.createRestaurantReview(data) : h.travel.createTravel(data));
    const row = h.writes[0][1];
    assert.equal(row.latitude, pair ? 0 : null); assert.equal(row.longitude, pair ? 139 : null);
  }
});
test("invalid coordinates fail before writes; itinerary places use the same validation", async () => {
  for (const board of ["restaurants", "travel"]) {
    const h = harness();
    await assert.rejects(() => board === "restaurants"
      ? h.restaurants.createRestaurantReview(form({ latitude: "35" }))
      : h.travel.createTravel(form({ latitude: "35" })), /좌표/);
    assert.equal(h.writes.length, 0);
  }
  const h = harness();
  await h.travel.createTravel(form({ tripTitle: "Trip", itinerary: JSON.stringify([{ storeName: "Manual", visitedAt: "2026-12-21" }]) }));
  assert.equal(h.writes[0][1].itinerary[0].latitude, null);
  assert.equal(h.writes[0][1].latitude, null);
  const bad = harness();
  await assert.rejects(() => bad.travel.createTravel(form({ tripTitle: "Trip", itinerary: JSON.stringify([{ storeName: "Bad", visitedAt: "2026-12-21", latitude: 91, longitude: 1 }]) })), /좌표/);
  assert.equal(bad.writes.length, 0);
});
const row = { id: "fixture", scope: "overseas", title: "Visit", store_name: "Cafe", rating: 4, author_id: "owner", author_name: "Owner", created_at: "2026-12-21", latitude: 35, longitude: 139 };
test("deleting a restaurant expires a previously cached detail, list and map", async () => {
  const h = harness(); h.rows.set(row.id, row);
  assert.equal((await h.data.getRestaurantsReview(row.id)).id, row.id);
  assert.equal((await h.data.getRestaurantsReviews("overseas")).length, 1);
  assert.equal((await h.data.getRestaurantMapItems("overseas")).length, 1);
  await assert.rejects(() => h.restaurants.deleteRestaurantReview(row.id), error => error.href === "/restaurants/items");
  assert.equal(await h.data.getRestaurantsReview(row.id), undefined);
  assert.equal((await h.data.getRestaurantsReviews("overseas")).length, 0);
  assert.equal((await h.data.getRestaurantMapItems("overseas")).length, 0);
  for (const path of ["/restaurants/fixture", "/sitemap.xml"]) assert.ok(h.invalidations.some(x => x[0] === "path" && x[1] === path));
});
test("map reads ignore legacy malformed coordinates but retain the equator", async () => {
  const h = harness();
  for (const [id, latitude, longitude] of [["valid", 0, 139], ["missing", null, null], ["bad", 91, 139], ["text", "0", 139]]) h.rows.set(id, { ...row, id, latitude, longitude });
  assert.deepEqual(Array.from(await h.data.getRestaurantMapItems(), item => item.id), ["valid"]);
});
test("ownership checks remain in place for restaurant and travel mutations", async () => {
  for (const action of ["restaurants", "travel"]) {
    const h = harness({ id: "other" }); h.rows.set(row.id, row);
    await assert.rejects(() => action === "restaurants" ? h.restaurants.deleteRestaurantReview(row.id) : h.travel.deleteTravel(row.id), /권한/);
    assert.equal(h.writes.length, 0); assert.ok(h.rows.has(row.id));
  }
});

test("owner updates retain absent coordinates and invalidate matching detail and sitemap", async () => {
  for (const board of ["restaurants", "travel"]) {
    const h = harness(); h.rows.set(row.id, row);
    if (board === "restaurants") await h.restaurants.updateRestaurantReview(row.id, form());
    else await h.travel.updateTravel(row.id, form({ scope: "domestic", category: "other" }));
    assert.equal(h.rows.get(row.id).latitude, null);
    assert.equal(h.rows.get(row.id).longitude, null);
    assert.ok(h.invalidations.some(x => x[0] === "path" && x[1] === "/" + board + "/fixture"));
    assert.ok(h.invalidations.some(x => x[0] === "path" && x[1] === "/sitemap.xml"));
  }
});

test("여행 대표 이미지 업로드는 동선 생성에도 적용",async()=>{
 const h=harness(undefined,{thumbnail:"https://example.com/cover.webp"});
 await h.travel.createTravel(form({tripTitle:"여행",itinerary:JSON.stringify([{storeName:"장소",visitedAt:"2026-12-01",photoUrl:"https://example.com/place.webp"}])}));
 assert.equal(h.writes[0][1].thumbnail,"https://example.com/cover.webp");
});
test("관리자는 타인 여행도 원자 RPC로 수정하며 제출된 임의 묶음 ID는 무시",async()=>{
 const h=harness({id:"admin",role:"admin"},{affectedIds:["fixture","legacy"]});h.rows.set(row.id,row);
 await h.travel.updateTravel(row.id,form({tripTitle:"여행",legacyTravelIds:JSON.stringify(["unrelated"]),itinerary:JSON.stringify([{storeName:"장소",visitedAt:"2026-12-01"}])}));
 assert.equal(h.rpcCalls.length,1);assert.equal(h.rpcCalls[0].p_id,row.id);
 assert.equal(JSON.stringify(h.rpcCalls).includes("unrelated"),false);
 for(const id of ["fixture","legacy"])for(const suffix of ["","/map","/edit"])assert.ok(h.invalidations.some(x=>x[1]==="/travel/"+id+suffix));
});
test("여행 저장 실패 시 캐시를 갱신하거나 성공으로 처리하지 않음",async()=>{
 const h=harness(undefined,{rpcError:true});h.rows.set(row.id,row);
 await assert.rejects(()=>h.travel.updateTravel(row.id,form({scope:"domestic",category:"other"})),/묶음 저장 실패/);
 assert.equal(h.invalidations.length,0);assert.equal(h.writes.length,0);
});
test("여행 삭제는 전체 묶음 경로를 무효화한 뒤 실제 목록으로 이동",async()=>{
 const h=harness(undefined,{affectedIds:["fixture","legacy"]});h.rows.set(row.id,row);
 await assert.rejects(()=>h.travel.deleteTravel(row.id),e=>e.href==="/travel/items");
 assert.equal(h.rpcCalls[0].p_delete,true);
 assert.ok(h.invalidations.some(x=>x[1]==="/travel/legacy"));
 assert.ok(h.invalidations.some(x=>x[0]==="tag"&&x[1]==="travel"));
});

test("예전 여행 묶음 조회는 같은 제목의 새 동선 글을 포함하지 않음",async()=>{
 const seen=[];
 const query={
  select:value=>{seen.push(["select",value]);return query;},
  eq:(...args)=>{seen.push(["eq",...args]);return query;},
  or:value=>{seen.push(["or",value]);return query;},
  gte:()=>query,lt:()=>query,is:()=>query,order:()=>query,
  limit:async()=>({error:null,data:[
   {id:"legacy",store_name:"예전 장소",visited_at:"2026-12-01",itinerary:[]},
   {id:"new",store_name:"새 여행",visited_at:"2026-12-01",itinerary:[{storeName:"새 장소",visitedAt:"2026-12-01"}]},
  ]}),
 };
 const data=loadDiscovery("src/data/travel.ts",{
  "@/lib/restaurantPhotos":{storedRestaurantPhoto:value=>value||null},
  "next/cache":{unstable_cache:fn=>fn},
  "@/lib/supabase/public":{createSupabasePublicClient:()=>({from:()=>query})},
  "@/data/contentPage":{fetchContentPage:async()=>({rows:[]})},
 });
 const stops=await data.getTravelGroup("여행","owner","2026-12-01");
 assert.deepEqual(Array.from(stops,x=>x.id),["legacy"]);
 assert.ok(seen.some(x=>x[0]==="eq"&&x[1]==="author_id"&&x[2]==="owner"));
 assert.ok(seen.some(x=>x[0]==="or"&&x[1]==="scope.eq.overseas,scope.is.null"));
});
