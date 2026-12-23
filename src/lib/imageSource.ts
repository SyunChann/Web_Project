// 공개 사진만 자체 이미지 파이프라인으로 보냅니다. 프로필의 비공개·서명 URL은 제외합니다.
export const imageWidths = [96, 256, 384, 640, 960, 1280, 1920] as const;
export const imageVariantVersion = "v2";
const externalPaths: Record<string, readonly string[]> = {
  "www.keychron.com": ["/cdn/shop/"],
  "www.kleankanteen.com": ["/cdn/shop/"],
  "www.manduka.com": ["/cdn/shop/"],
  "www.ikea.com": ["/"],
  "cdn.shopify.com": ["/s/files/1/0493/9834/9974/"],
  "www.gotokyo.org": ["/en/spot/"],
  "www.osakacastle.net": ["/"],
  "www.kiyomizudera.or.jp": ["/en/img/common/ogp/"],
  "www.bonif.co.kr": ["/static/assets/images/"],
  "onionkr.com": ["/"],
  "terarosa.com": ["/common/img/"],
  "www.isaac-toast.co.kr": ["/img/"],
  "www.family.co.jp": ["/content/"],
  "www.lawson.co.jp": ["/"],
  "img-afd.7api-01.dp1.sej.co.jp": ["/"],
  "shared.akamai.steamstatic.com": ["/store_item_assets/steam/apps/"],
  "cdn.akamai.steamstatic.com": ["/steam/apps/"],
  "steamcdn-a.akamaihd.net": ["/steam/apps/"],
  "cdn.cloudflare.steamstatic.com": ["/steam/apps/"],
  "ddragon.leagueoflegends.com": ["/cdn/"],
  "s4.anilist.co": ["/file/anilistcdn/"],
  "shopping-phinf.pstatic.net": ["/"],
};
export function imageWidth(value: number) {
  return imageWidths.find(width => width >= value) ?? imageWidths[imageWidths.length - 1];
}
export function publicImageSource(raw: string, supabaseUrl: string | undefined): string | null {
  if (!raw || raw.length > 2048) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.username || url.password || url.port || url.hash) return null;
    // 인코딩한 경로 우회도 허용하지 않습니다.
    if (/%(?:2f|5c|00|2e)/i.test(url.pathname) || url.pathname.includes("\\")) return null;
    if (supabaseUrl) {
      const own = new URL(supabaseUrl);
      if (url.origin === own.origin && /^\/storage\/v1\/object\/public\/(?:review-thumbnails|drink-photos)\/[^/]+\/[^/]+\.(?:jpe?g|png|webp|gif)$/i.test(url.pathname)) {
        if (url.search) return null;
        return url.href;
      }
    }
    const paths = externalPaths[url.hostname];
    if (!paths?.some(path => url.pathname.startsWith(path)) || !/\.(?:jpe?g|png|webp|avif|gif)$/i.test(url.pathname)) return null;
    // 표시 크기·추적 쿼리로 같은 원본의 저장 사본이 무한히 생기지 않게 정규화합니다.
    url.search = "";
    return url.href;
  } catch { return null; }
}
