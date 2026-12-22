import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getJapanConvenienceItems } from "@/data/japanConvenience";
import { ConvenienceArtwork } from "@/components/discovery/ConvenienceArtwork";
import { ConvenienceBrand } from "@/components/discovery/ConvenienceBrand";
import { convenienceChains, convenienceHref, convenienceQuery, convenienceUrl, convenienceWeekLabel, convenienceWeeklyCaption, type ConvenienceItem } from "@/lib/japanConvenience";
import styles from "./HomeMagazine.module.css";

async function HomeConvenienceContent() {
  const query = convenienceQuery({});
  const first = await getJapanConvenienceItems(query);
  // 전체 목록과 같은 주차로 묶습니다. 다른 체인의 오래된 상품을 이번 주로 섞지 않습니다.
  const results = first.state === "ready" ? await Promise.allSettled(convenienceChains.map(chain =>
    getJapanConvenienceItems({ ...query, chain: chain.key, week: first.week }))) : [];
  const products: ConvenienceItem[] = [];
  for (const result of results) {
    if (result.status !== "fulfilled" || result.value.state !== "ready") continue;
    const item = result.value.items.find(item => !!convenienceUrl(item.image_url, item.chain)) ?? result.value.items[0];
    if (item) products.push(item);
  }
  if (!products.length && first.state === "ready") products.push(...first.items.slice(0, 3));
  const caption = first.week ? convenienceWeeklyCaption(first.week) : "주간 신상품";
  return <section className={styles.section} data-home-convenience aria-labelledby="home-convenience-title">
    <div className={styles.sectionHeader}><div><p className={styles.eyebrow}>WEEKLY FINDS</p><h2 id="home-convenience-title">{caption === "이번 주 신상품" ? "이번 주 발견" : "최근 주차의 발견"}</h2></div><Link href="/japan-convenience" prefetch={false} className={styles.more}>신상품 둘러보기 <ArrowUpRight size={14} aria-hidden="true" /></Link></div>
    {first.week ? <p className={styles.week}>{convenienceWeekLabel(first.week)}</p> : null}
    <div className={styles.productGrid}>{products.map(item => {
      const image = convenienceUrl(item.image_url, item.chain);
      const href = convenienceHref({ ...query, week: first.week, chain: item.chain });
      return <article key={String(item.id)} className={styles.product}><Link href={href} prefetch={false} aria-label={item.product_name + " · 편의점 신상품 보기"}><div className={styles.productArtwork}><ConvenienceArtwork src={image} name={item.product_name} /></div><span className={styles.productBrand}><ConvenienceBrand chain={item.chain} logoOnly /></span><h3 lang="ja">{item.product_name}</h3></Link>
        <p className={styles.productPrice}>{typeof item.price_jpy === "number" && Number.isFinite(item.price_jpy) && item.price_jpy >= 0 ? "¥" + item.price_jpy.toLocaleString("ko-KR") + " JPY" : "가격 미확인"}</p>
      </article>;
    })}</div>
    {!products.length ? <p className={styles.empty}>{first.state === "unavailable" ? "신상품 조회가 지연되고 있습니다. 목록에서 다시 확인해 주세요." : "아직 이 주차에 수집된 상품이 없습니다."}</p> : <p className={styles.productNote}>일본 엔화 기준 · 판매 지역·매장에 따라 다를 수 있습니다.</p>}
  </section>;
}

export async function HomeConvenience() {
  try { return await HomeConvenienceContent(); }
  catch {
    return <section className={styles.section} data-home-convenience aria-labelledby="home-convenience-title"><div className={styles.sectionHeader}><h2 id="home-convenience-title">주간 신상품</h2><Link href="/japan-convenience" prefetch={false} className={styles.more}>신상품 둘러보기 <ArrowUpRight size={14} aria-hidden="true" /></Link></div><p className={styles.empty}>신상품 조회가 지연되고 있습니다. 목록에서 다시 확인해 주세요.</p></section>;
  }
}
