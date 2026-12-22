import type { HomeEntry, HomeGroup, HomeSource } from "@/data/homeFeed";

export const homeGroups: { value: HomeGroup; label: string; href: string; description: string }[] = [
  { value: "content", label: "콘텐츠", href: "/reviews", description: "보고, 읽고, 기다리는 이야기" },
  { value: "restaurants", label: "맛집", href: "/restaurants/items", description: "다시 떠올리고 싶은 한 끼" },
  { value: "travel", label: "여행", href: "/travel/items", description: "장소마다 남겨 둔 순간들" },
  { value: "drinks", label: "술", href: "/drinks", description: "한 잔에 담긴 취향" },
  { value: "recipes", label: "요리", href: "/recipes", description: "다시 만들어 볼 한 접시" },
];
function sampleEntry(entries: HomeEntry[], seed: number) {
  const fraction = Number.isFinite(seed) ? Math.abs(seed % 1) : 0;
  return entries[Math.floor(fraction * entries.length)] ?? null;
}
export function featuredHomeEntry(entries: HomeEntry[], pinned: HomeEntry | null, seed = 0) {
  return pinned?.image ? pinned : sampleEntry(entries.filter(entry => !!entry.image), seed);
}
export function recentHomeEntries(entries: HomeEntry[], featuredId?: string, group: HomeGroup | "all" = "all") {
  return entries.filter(entry => entry.id !== featuredId && (group === "all" || entry.group === group)).slice(0, 4);
}
export function exploreHomeEntries(entries: HomeEntry[], excluded: string[], seed = 0) {
  const omit = new Set(excluded);
  return homeGroups.filter(group => group.value !== "recipes").map(group => ({
    ...group, entry: sampleEntry(entries.filter(entry => entry.group === group.value && !omit.has(entry.id)), seed),
  }));
}
// 관리자 입력도 저장소의 공개 글 주소로만 해석합니다. 임의 URL은 조회하지 않습니다.
export function homeRecordReference(raw: string): { source: HomeSource; id: string } | null {
  try {
    const url = new URL(raw, "https://syun-archive.vercel.app");
    if (url.origin !== "https://syun-archive.vercel.app" || url.username || url.password || url.search || url.hash) return null;
    const match = url.pathname.match(/^\/(reviews|watchlist|merchandise|restaurants|travel|drinks)\/([^/]+)\/?$/);
    if (!match) return null;
    const id = decodeURIComponent(match[2]);
    if (!id || id.length > 200 || /[\x00-\x1f\x7f/\\]/.test(id)) return null;
    const sources: Record<string, HomeSource> = { reviews: "reviews", watchlist: "watchlist", merchandise: "merchandise", restaurants: "restaurants", travel: "travel", drinks: "drinks" };
    return { source: sources[match[1]], id };
  } catch { return null; }
}
