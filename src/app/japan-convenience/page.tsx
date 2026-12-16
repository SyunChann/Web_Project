import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import Pagination from "@/components/Pagination";
import { ConvenienceBrand } from "@/components/discovery/ConvenienceBrand";
import { ConvenienceArtwork } from "@/components/discovery/ConvenienceArtwork";
import { getJapanConvenienceItems } from "@/data/japanConvenience";
import { convenienceChains, convenienceCollectedTime, convenienceDate, convenienceHref, conveniencePageSize, convenienceQuery, convenienceUrl, convenienceWeekLabel } from "@/lib/japanConvenience";
import common from "@/components/discovery/Discovery.module.css";
import styles from "@/components/discovery/JapanConvenience.module.css";

export const metadata: Metadata = {
  title: "일본 편의점 신상품 | 취향 보관소",
  description: "세븐일레븐·패밀리마트·로손의 신상품을 살펴보고 엔화 가격과 출시일을 확인하세요.",
  alternates: { canonical: "/japan-convenience" },
};
export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function JapanConveniencePage({ searchParams }: Props) {
  const query = convenienceQuery(await searchParams);
  const result = await getJapanConvenienceItems(query);
  const yen = new Intl.NumberFormat("ko-KR");
  const selected = { ...query, week: result.week || query.week };
  const listedWeeks = result.weeks.some(week => week.key === selected.week) ? result.weeks : [{ key: selected.week, count: 0, collectedAt: null }, ...result.weeks];
  return <main className={common.page}>
    <header className={common.hero}>
      <p className={common.eyebrow}>JAPAN CONVENIENCE STORES</p>
      <h1>일본 편의점 신상품</h1>
      <p className={common.description}>이번 주에 만나는 일본 편의점 신상품을 사진으로 둘러보세요. 출시 주차와 편의점을 선택해 관심 있는 상품을 찾아보세요.</p>
    </header>
    <nav className={styles.chains} aria-label="편의점 선택">
      <Link href={convenienceHref({ ...query, chain: "", week: "" })} prefetch={false} aria-current={!query.chain ? "page" : undefined}>전체</Link>
      {convenienceChains.map(chain => <Link key={chain.key} href={convenienceHref({ ...query, chain: chain.key, week: "" })} prefetch={false} aria-current={query.chain === chain.key ? "page" : undefined}><ConvenienceBrand chain={chain.key} logoOnly /></Link>)}
    </nav>
    <form method="get" action="/japan-convenience" className={styles.filters} role="search" aria-label="편의점 상품 검색">
      {query.chain ? <input type="hidden" name="chain" value={query.chain} /> : null}
      <label>출시 주차<select name="week" defaultValue={selected.week} aria-label="출시 주차">
        {listedWeeks.map(week => <option key={week.key} value={week.key}>{convenienceWeekLabel(week.key)} · {yen.format(week.count)}개</option>)}
      </select></label>
      <label>상품명 검색<input type="search" name="q" defaultValue={query.q} maxLength={80} placeholder="일본어 상품명으로 검색" /></label>
      <label>정렬<select name="sort" defaultValue={query.sort}><option value="featured">사진 있는 상품 먼저</option><option value="release">출시일 최신순</option><option value="price-low">가격 낮은순</option><option value="price-high">가격 높은순</option></select></label>
      <button className={styles.submit} type="submit">조회</button>
      <Link href="/japan-convenience" prefetch={false} className={styles.reset}>조건 초기화</Link>
    </form>
    <p className={common.notice}>가격은 <strong>일본 엔화(JPY)</strong> 기준입니다. 판매 지역·매장에 따라 취급 상품과 가격이 다를 수 있으니 구매 전 공식 상품 페이지를 확인해 주세요.</p>
    {result.state === "unavailable" ? <div className={common.empty} role="status"><h2>신상품 정보를 불러오지 못했습니다</h2><p>조회가 지연되고 있습니다. 잠시 후 다시 확인해 주세요.</p></div> : <>
      <div className={styles.weekHeading}><div><p>WEEKLY NEW ARRIVALS</p><h2>{convenienceWeekLabel(selected.week)}</h2></div><span>총 {yen.format(result.count)}개 · 한 번에 {conveniencePageSize}개</span></div>
      <p className={common.meta} aria-live="polite"><span>조회 결과 {yen.format(result.count)}개</span><span>최근 수집 {convenienceCollectedTime(result.collectedAt)} · 일본 시간</span></p>
      {result.items.length ? <ul id="convenience-results" className={styles.results} data-week={selected.week}>
        {result.items.map(item => {
          const chain = convenienceChains.find(value => value.key === item.chain);
          const productUrl = convenienceUrl(item.product_url, item.chain);
          const imageUrl = convenienceUrl(item.image_url, item.chain);
          const release = convenienceDate(item.release_date);
          const price = typeof item.price_jpy === "number" && Number.isFinite(item.price_jpy) && item.price_jpy >= 0 ? item.price_jpy : null;
          return <li key={String(item.id)} className={styles.card} data-chain={item.chain}>
            <ConvenienceArtwork src={imageUrl} name={item.product_name} />
            <article className={styles.body}>
              <p className={styles.brand}>{chain ? <ConvenienceBrand chain={chain.key} /> : "편의점"}</p>
              <h2 className={styles.name} lang="ja">{productUrl ? <a href={productUrl} target="_blank" rel="noopener noreferrer">{item.product_name}</a> : item.product_name}</h2>
              {item.category ? <p className={styles.category} lang="ja">{item.category}</p> : null}
              <p className={styles.price}>{price === null ? "가격 미확인" : <>¥{yen.format(price)}<small>JPY</small></>}</p>
              <p className={styles.date}>{release ? <>출시 <time dateTime={item.release_date!}>{release}</time></> : "출시일 미확인"}</p>
              {productUrl ? <a className={styles.link} href={productUrl} target="_blank" rel="noopener noreferrer">공식 상품 보기<ExternalLink size={14} aria-hidden="true" /></a> : null}
            </article>
          </li>;
        })}
      </ul> : <div className={common.empty} role="status"><h2>조건에 맞는 상품이 없습니다</h2><p>다른 출시 주차나 편의점, 상품명을 선택해 주세요.</p></div>}
      <div className={styles.pagination}><Pagination currentPage={result.page} totalPages={Math.max(1, Math.ceil(result.count / conveniencePageSize))} getHref={page => convenienceHref(selected, page)} theme="green" /></div>
    </>}
    <footer className={common.source}>출처 <a href="https://www.sej.co.jp/products/" target="_blank" rel="noopener noreferrer"><ConvenienceBrand chain="seven_eleven" /></a> · <a href="https://www.family.co.jp/goods.html" target="_blank" rel="noopener noreferrer"><ConvenienceBrand chain="familymart" /></a> · <a href="https://www.lawson.co.jp/recommend/new/" target="_blank" rel="noopener noreferrer"><ConvenienceBrand chain="lawson" /></a><br />출시 주차는 월요일~일요일 기준입니다. 출시일이 없는 상품은 ‘출시일 미확인’에 모아 표시하며 수집일을 출시일로 대신 사용하지 않습니다. 상품명은 일본어 원문이며 변경 내용은 최대 5분 후 반영됩니다.</footer>
  </main>;
}
