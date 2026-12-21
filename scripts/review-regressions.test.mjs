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
function harness(user = { id: "owner" }) {
  const rows = new Map(), writes = [], invalidations = [], entries = new Map();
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
    "@/lib/thumbnailReference": { readUploadedThumbnail: async () => null },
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
  return { rows, writes, invalidations,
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
