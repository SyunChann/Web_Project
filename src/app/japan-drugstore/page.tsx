import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { DrugstoreProductImage } from "@/components/discovery/DrugstoreProductImage";
import { getJapanDrugstorePrices } from "@/data/japanDrugstore";
import { drugstoreCollectedDate, drugstorePrice, drugstoreShops, type DrugstoreProduct } from "@/lib/japanDrugstore";
import common from "@/components/discovery/Discovery.module.css";
import styles from "@/components/discovery/JapanDrugstore.module.css";

const title = "일본 드럭스토어 가격 | 취향 보관소";
const description = "마츠키요·츠루하 공식 온라인스토어의 동일 상품·규격별 세금포함 온라인가를 비교하세요. 배송비는 제외되며 매장 가격과 다를 수 있습니다.";
const shareImage = { url: "/share/home-v5", width: 1200, height: 630, alt: "취향 보관소 · 일본 드럭스토어 가격" };
export const metadata: Metadata = {
  title, description,
  alternates: { canonical: "/japan-drugstore" },
  openGraph: { type: "website", locale: "ko_KR", siteName: "취향 보관소", title, description, url: "/japan-drugstore", images: [shareImage] },
  twitter: { card: "summary_large_image", title, description, images: [shareImage] },
};
// 만료된 오퍼가 정적 페이지나 데이터 캐시에 남지 않도록 요청마다 공개 RLS로 조회합니다.
export const dynamic = "force-dynamic";

export default async function JapanDrugstorePage() {
  const result = await getJapanDrugstorePrices();
  const collected = result.state === "ready" ? drugstoreCollectedDate(result.collectedAt) : null;
  return <main className={common.page} data-drugstore-state={result.state}>
    <header className={common.hero}>
      <p className={common.eyebrow}>JAPAN DRUGSTORE · ONLINE PRICES</p>
      <h1>일본 드럭스토어 가격</h1>
      <p className={common.description}>같은 상품·규격의 온라인 가격을 나란히 확인하세요. 가격을 누르면 해당 체인의 공식 상품 페이지로 이동합니다.</p>
    </header>
    <aside className={common.notice} aria-label="가격 비교 안내">
      <p><strong>마츠키요·츠루하 공식 온라인스토어의 세금포함 온라인가입니다. 매장 가격과 다를 수 있습니다.</strong></p>
      <p>일본 엔화(JPY) 기준 · 배송비 제외 상품가 비교입니다. 배송비가 확인되지 않아 결제 총액을 뜻하지 않습니다. 의약품은 가격 정보만 제공하며 효능을 보장하거나 복용을 권하지 않습니다.</p>
    </aside>
    {result.state === "unavailable"
      ? <section className={common.empty} role="status"><h2>가격 정보를 불러오지 못했습니다</h2><p>조회가 지연되고 있습니다. 잠시 후 다시 확인해 주세요.</p></section>
      : <>
        <div className={styles.summary}>
          <p>상품 <strong>{result.productCount}종</strong><span aria-hidden="true"> · </span>확인된 온라인 가격 <strong>{result.offerCount}건</strong></p>
          <p>{collected ? <><time dateTime={collected}>{collected}</time> 수집 · 일본 시간</> : "유효한 수집 가격 없음"}</p>
        </div>
        {result.productCount > 0 && result.offerCount === 0
          ? <section className={styles.delayed} role="status"><h2>가격 갱신 지연 중</h2><p>현재 유효한 가격이 없습니다. 수집 후 7일이 지난 가격은 표시하지 않으며, 다음 수집이 완료되면 다시 확인할 수 있습니다.</p></section>
          : null}
        {result.productCount === 0
          ? <section className={common.empty} role="status"><h2>등록된 상품이 없습니다</h2><p>상품 정보가 준비되면 이곳에 표시됩니다.</p></section>
          : <>
            <nav className={styles.categories} aria-label="드럭스토어 상품 분류">
              {result.groups.filter(group => group.products.length).map(group => <a key={group.key} href={`#drugstore-${group.key}`}>{group.name}<span>{group.products.length}</span></a>)}
            </nav>
            <p className={styles.legend}>‘낮은 상품가’는 두 체인에서 확인된 가격끼리 비교한 결과입니다. 한 곳만 확인되면 비교 표시를 하지 않습니다.</p>
            {result.groups.filter(group => group.products.length).map(group => <section key={group.key} id={`drugstore-${group.key}`} className={styles.section} aria-labelledby={`drugstore-heading-${group.key}`}>
              <div className={styles.heading}><h2 id={`drugstore-heading-${group.key}`}>{group.name}</h2><span>{group.products.length}종</span></div>
              <table className={styles.table}>
                <caption className={styles.srOnly}>{group.name} 상품별 규격과 마츠키요·츠루하 온라인 상품가</caption>
                <thead><tr><th scope="col">상품 · 규격</th>{drugstoreShops.map(shop => <th scope="col" key={shop.key}>{shop.name}<small>세금포함 · 배송비 제외</small></th>)}</tr></thead>
                <tbody>{group.products.map(product => <tr key={String(product.id)} data-drugstore-product={String(product.id)}>
                  <th scope="row" className={styles.product}>
                    <div className={styles.productContent}>
                      <DrugstoreProductImage src={product.imageUrl} name={`${product.name} ${product.spec}`} />
                      <div className={styles.productCopy} data-drugstore-product-copy>
                    <span className={styles.productName}>{product.name}</span>
                    <span className={styles.spec}>{product.spec}</span>
                    {product.japaneseName ? <span className={styles.japanese} lang="ja">{product.japaneseName}</span> : null}
                    {!Object.keys(product.offers).length ? <span className={styles.unavailable}>현재 확인된 온라인 가격 없음</span> : null}
                      </div>
                    </div>
                  </th>
                  {drugstoreShops.map(shop => <PriceCell key={shop.key} product={product} shop={shop} />)}
                </tr>)}</tbody>
              </table>
            </section>)}
          </>}
      </>}
    <footer className={common.source}>
      출처 {drugstoreShops.map((shop, index) => <span key={shop.key}>{index ? " · " : ""}<a href={shop.url} target="_blank" rel="noopener noreferrer">{shop.name} 공식 온라인스토어</a></span>)}<br />
      매주 수요일 오전 수집 자료를 제공합니다. 수집 이후 가격·판매 상태가 달라질 수 있으니 구매 전 원문을 확인해 주세요.<br />
      가격 없음은 미취급·미확인·수집분 만료를 포함하며, 오프라인 매장의 판매 여부를 뜻하지 않습니다.
    </footer>
  </main>;
}

function PriceCell({ product, shop }: { product: DrugstoreProduct; shop: typeof drugstoreShops[number] }) {
  const offer = product.offers[shop.key];
  const lower = product.lowerPriceShop === shop.key;
  return <td className={lower ? `${styles.priceCell} ${styles.lower}` : styles.priceCell} data-shop={shop.key}>
    <span className={styles.mobileShop}>{shop.name}</span>
    {offer ? <a className={styles.priceLink} href={offer.url} target="_blank" rel="noopener noreferrer" aria-label={`${product.name} ${product.spec} · ${shop.name} ${drugstorePrice(offer.price)} 공식 상품 보기`}>
      <span className={styles.amount}>{drugstorePrice(offer.price)}<ExternalLink size={13} aria-hidden="true" /></span>
      <span className={lower ? styles.badge : styles.priceNote}>{lower ? "낮은 상품가" : product.equalPrices ? "동일 상품가" : "공식 상품 보기"}</span>
    </a> : <span className={styles.noPrice}>가격 없음</span>}
  </td>;
}
