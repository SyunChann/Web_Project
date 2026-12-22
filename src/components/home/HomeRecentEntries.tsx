"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { ArrowUpRight, BookOpen, Library, MapPinned, Plane, Star, Wine } from "lucide-react";
import { exploreHomeEntries, featuredHomeEntry, homeGroups, recentHomeEntries } from "@/lib/homeMagazine";
import type { HomeEntry, HomeGroup } from "@/data/homeFeed";
import styles from "./HomeMagazine.module.css";

const icons = { content: Library, restaurants: MapPinned, travel: Plane, drinks: Wine, recipes: BookOpen };
const filters = [{ value: "all" as const, label: "전체", href: "#home-browse" }, ...homeGroups];
function EntryArtwork({ entry, hero = false }: { entry: HomeEntry; hero?: boolean }) {
  const [failed, setFailed] = useState<string | null>(null);
  const Icon = icons[entry.group];
  const contain = entry.group === "content" || entry.group === "drinks";
  return <span className={styles.artwork} data-fit={contain ? "contain" : "cover"} data-home-artwork={entry.group}>
    {entry.image && failed !== entry.image
      ? <Image src={entry.image} alt="" fill sizes={hero ? "(max-width: 767px) 100vw, (max-width: 1100px) 55vw, 700px" : "(max-width: 540px) 46vw, (max-width: 900px) 38vw, 240px"} preload={hero} className={styles.photo} unoptimized={/\.gif(?:\?|$)/i.test(entry.image)} onError={() => setFailed(entry.image)} />
      : <span className={styles.artworkFallback}><Icon size={30} strokeWidth={1.3} aria-hidden="true" /><span>{entry.preview ? entry.preview.split(/\r?\n/).filter(line => line && !line.startsWith("[")).slice(0, 3).join(" · ") : entry.label}</span></span>}
  </span>;
}
function EntryMeta({ entry }: { entry: HomeEntry }) {
  return <div className={styles.meta}>{entry.rating !== null ? <span><Star size={12} fill="currentColor" aria-hidden="true" /><span className="sr-only">평점 </span>{entry.rating.toFixed(1)}</span> : null}<time dateTime={entry.createdAt}>{new Intl.DateTimeFormat("ko-KR", { month: "numeric", day: "numeric", timeZone: "Asia/Seoul" }).format(new Date(entry.createdAt))}</time></div>;
}
export function HomeRecentEntries({ entries, featured: pinned = null, partial = false, discoveries, discoveryEntries = [], randomSeed = 0 }: { entries: HomeEntry[]; featured?: HomeEntry | null; partial?: boolean; discoveries?: ReactNode; discoveryEntries?: HomeEntry[]; randomSeed?: number }) {
  const [selected, setSelected] = useState<HomeGroup | "all">("all");
  const id = useId();
  const pool = discoveryEntries.length ? discoveryEntries : entries;
  const featured = featuredHomeEntry(pool, pinned, randomSeed) ?? featuredHomeEntry(entries, null, randomSeed);
  const visible = recentHomeEntries(entries, featured?.id, selected);
  const explore = exploreHomeEntries(pool, [featured?.id ?? "", ...visible.map(entry => entry.id)], randomSeed);
  const recipes = entries.filter(entry => entry.group === "recipes").slice(0, 2);
  const current = filters.find(filter => filter.value === selected)!;
  return <div className={styles.magazine}>
    {featured ? <section className={styles.featured} aria-labelledby={id + "-featured"} data-home-featured>
      <Link href={featured.href} prefetch={false} className={styles.featuredImage} aria-label={featured.title + " 기록 읽기"}><EntryArtwork entry={featured} hero /></Link>
      <div className={styles.featuredBody}><p className={styles.eyebrow}>ARCHIVE SELECTION · {featured.label}</p><h2 id={id + "-featured"}><Link href={featured.href} prefetch={false}>{featured.title}</Link></h2>
        <p className={styles.description}>{homeGroups.find(group => group.value === featured.group)?.description}. 기록 속 이야기를 둘러보세요.</p><EntryMeta entry={featured} /><Link href={featured.href} prefetch={false} className={styles.readLink}>기록 읽기 <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
    </section> : null}
    <section className={styles.section} aria-labelledby={id + "-recent"}>
      <div className={styles.sectionHeader}><h2 id={id + "-recent"}>최근 남긴 기록</h2><Link href={current.href} prefetch={false} className={styles.more}>{selected === "all" ? "분야별 둘러보기" : "목록 보기"} <ArrowUpRight size={14} aria-hidden="true" /></Link></div>
      <div className={styles.tabs} role="tablist" aria-label="기록 종류">{filters.map((filter, index) => <button key={filter.value} id={id + "-" + filter.value} type="button" role="tab" aria-selected={selected === filter.value} aria-controls={id + "-entries"} tabIndex={selected === filter.value ? 0 : -1} onClick={() => setSelected(filter.value)} onKeyDown={event => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === "Home" ? 0 : event.key === "End" ? filters.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + filters.length) % filters.length;
        setSelected(filters[next].value); document.getElementById(id + "-" + filters[next].value)?.focus();
      }}>{filter.label}</button>)}</div>
      <div id={id + "-entries"} role="tabpanel" aria-labelledby={id + "-" + selected} aria-live="polite" className={styles.cards}>
        {visible.map(entry => <article key={entry.id} className={styles.recordCard} data-home-record><Link href={entry.href} prefetch={false}><EntryArtwork entry={entry} /><p className={styles.label}>{entry.label}{entry.detail ? " · " + entry.detail : ""}</p><h3>{entry.title}</h3><EntryMeta entry={entry} /></Link></article>)}
      </div>
      {!visible.length ? <p className={styles.empty}>{partial ? "기록 조회가 지연되고 있습니다. 각 목록에서 다시 확인해 주세요." : "아직 이 분야에 등록된 기록이 없습니다."}</p> : null}
      {partial && visible.length ? <p className={styles.empty}>일부 기록을 불러오지 못했습니다. 각 목록에서 확인해 주세요.</p> : null}
    </section>
    <section id="home-browse" className={styles.section} aria-labelledby={id + "-browse"}><div className={styles.sectionHeader}><h2 id={id + "-browse"}>다른 취향 둘러보기</h2><p>한 분야씩, 조금 더 깊이.</p></div>
      <div className={styles.browse}>{explore.map(group => { const Icon = icons[group.value]; return <Link key={group.value} href={group.entry?.href ?? group.href} prefetch={false} className={styles.browseCard}><span className={styles.browseHeading}><Icon size={17} aria-hidden="true" />{group.label}<ArrowUpRight size={14} aria-hidden="true" /></span><h3>{group.entry?.title ?? group.description}</h3><span className={styles.label}>{group.entry ? "기록 읽기" : "목록 둘러보기"}</span></Link>; })}</div>
    </section>
    <div className={styles.notesGrid}>{discoveries}<section className={styles.section} aria-labelledby={id + "-recipes"} data-home-recipes><div className={styles.sectionHeader}><div><p className={styles.eyebrow}>RECIPE NOTE</p><h2 id={id + "-recipes"}>요리 노트</h2></div><Link href="/recipes" prefetch={false} className={styles.more}>레시피 모아보기 <ArrowUpRight size={14} aria-hidden="true" /></Link></div>
      <div className={styles.recipeNotes}>{recipes.map(entry => <Link key={entry.id} href={entry.href} prefetch={false} className={styles.recipeNote}><span><BookOpen size={18} aria-hidden="true" /><strong>{entry.title}</strong></span><p>{entry.preview?.split(/\r?\n/).filter(line => line && !line.startsWith("[")).slice(0, 5).join(" · ") || "재료와 양념, 조리 순서를 확인하세요."}</p><ArrowUpRight size={15} aria-hidden="true" /></Link>)}</div>
      {!recipes.length ? <p className={styles.empty}>{partial ? "레시피 목록에서 기록을 확인해 주세요." : "다시 만들어 보고 싶은 요리를 남겨 보세요."}</p> : null}
    </section></div>
  </div>;
}
