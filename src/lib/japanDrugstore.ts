export const drugstoreCategories = [
  { key: "health", name: "상비약·건강" },
  { key: "skincare", name: "스킨케어·선케어·헤어" },
  { key: "makeup", name: "메이크업·생활·영양" },
] as const;

export const drugstoreSourceLabels = {
  matsukiyo: "마츠키요",
  tsuruha: "츠루하",
  yahoo_shopping: "Yahoo!쇼핑",
  rakuten: "라쿠텐",
} as const;

export const drugstoreShops = [
  { key: "matsukiyo", name: drugstoreSourceLabels.matsukiyo, url: "https://www.matsukiyococokara-online.com/" },
  { key: "tsuruha", name: drugstoreSourceLabels.tsuruha, url: "https://shop.tsuruha.co.jp/" },
] as const;
export type DrugstoreShop = typeof drugstoreShops[number]["key"];
export type DrugstoreOfferRow = {
  source: string;
  price_jpy: number;
  url: string;
  collected_at: string;
  expires_at: string;
};
export type DrugstoreProductRow = {
  id: number | string;
  name_ko: string;
  name_ja: string | null;
  category: string;
  spec: string;
  image_url: string | null;
  drugstore_offers_current: DrugstoreOfferRow[] | null;
};
export type DrugstoreOffer = {
  price: number;
  url: string;
  collectedAt: string;
  expiresAt: string;
};
export type DrugstoreProduct = {
  id: number | string;
  name: string;
  japaneseName: string | null;
  imageUrl: string | null;
  spec: string;
  offers: Partial<Record<DrugstoreShop, DrugstoreOffer>>;
  lowerPriceShop: DrugstoreShop | null;
  equalPrices: boolean;
};
export type DrugstoreGroup = {
  key: typeof drugstoreCategories[number]["key"];
  name: string;
  products: DrugstoreProduct[];
};
export type DrugstoreCatalogue = {
  groups: DrugstoreGroup[];
  productCount: number;
  offerCount: number;
  collectedAt: string | null;
};

/** 공식 온라인스토어의 HTTPS 링크만 표시합니다. */
export function drugstoreUrl(value: unknown, source: DrugstoreShop): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    const host = source === "matsukiyo" ? "www.matsukiyococokara-online.com" : "shop.tsuruha.co.jp";
    if (url.protocol !== "https:" || url.hostname !== host || url.port || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

/** 확인한 공식 이미지 경로만 허용하며 주소를 프록시나 저장소 경로로 바꾸지 않습니다. */
export function drugstoreImageUrl(value: unknown): string | null {
  const url = drugstoreUrl(value, "tsuruha");
  if (!url) return null;
  const path = new URL(url).pathname;
  return path.startsWith("/media/catalog/product/") && /\.(?:jpe?g|png|webp|gif)$/i.test(path) ? url : null;
}

export function drugstoreCollectedDate(value: string | null): string | null {
  if (!value || !Number.isFinite(Date.parse(value))) return null;
  const parts = new Intl.DateTimeFormat("en", { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(value));
  return ["year", "month", "day"].map(type => parts.find(part => part.type === type)!.value).join("-");
}

export function drugstorePrice(price: number): string {
  return "¥" + new Intl.NumberFormat("ko-KR").format(price);
}

/** 서버 조회 이후에도 만료 여부를 확인합니다. 배송비·총액은 비교에 사용하지 않습니다. */
export function buildDrugstoreCatalogue(rows: DrugstoreProductRow[], now = Date.now()): DrugstoreCatalogue {
  let offerCount = 0;
  let newest = -Infinity;
  const groups = drugstoreCategories.map(category => ({
    ...category,
    products: rows.filter(row => row.category === category.name).sort((a, b) => {
      const first = BigInt(a.id), second = BigInt(b.id);
      return first < second ? -1 : first > second ? 1 : 0;
    }).map(row => {
      const offers: DrugstoreProduct["offers"] = {};
      for (const offer of row.drugstore_offers_current ?? []) {
        const shop = drugstoreShops.find(shop => shop.key === offer.source);
        if (!shop || !Number.isSafeInteger(offer.price_jpy) || offer.price_jpy < 0) continue;
        const collected = Date.parse(offer.collected_at), expires = Date.parse(offer.expires_at);
        const url = drugstoreUrl(offer.url, shop.key);
        if (!url || !Number.isFinite(collected) || !Number.isFinite(expires) || expires <= now || expires <= collected || collected > now + 300000) continue;
        const previous = offers[shop.key];
        if (previous && Date.parse(previous.collectedAt) >= collected) continue;
        offers[shop.key] = { price: offer.price_jpy, url, collectedAt: new Date(collected).toISOString(), expiresAt: new Date(expires).toISOString() };
      }
      for (const offer of Object.values(offers)) {
        offerCount++;
        newest = Math.max(newest, Date.parse(offer.collectedAt));
      }
      const a = offers.matsukiyo, b = offers.tsuruha;
      const lowerPriceShop: DrugstoreShop | null = a && b && a.price !== b.price ? a.price < b.price ? "matsukiyo" : "tsuruha" : null;
      return { id: row.id, name: row.name_ko, japaneseName: row.name_ja, imageUrl: drugstoreImageUrl(row.image_url), spec: row.spec, offers, lowerPriceShop, equalPrices: !!a && !!b && a.price === b.price };
    }),
  }));
  return { groups, productCount: groups.reduce((sum, group) => sum + group.products.length, 0), offerCount, collectedAt: Number.isFinite(newest) ? new Date(newest).toISOString() : null };
}
