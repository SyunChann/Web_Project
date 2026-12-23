import type { ReactNode } from "react";
import { ImageCredit } from "@/components/ImageCredit";
import Link from "next/link";
import { ThumbnailImage } from "@/components/ThumbnailImage";
import type { MerchandiseAffiliateLink } from "@/lib/affiliateLinks";
export function ReferenceContentPage({ title, summary, body, thumbnail, backHref, backLabel, updatedAt, address, mapUrl, affiliateLink, management }: {
 management?: ReactNode; title: string; summary: string; body: string; thumbnail: string; backHref: string; backLabel: string; updatedAt: string; address?: string; mapUrl?: string; affiliateLink?: MerchandiseAffiliateLink;
}) {
 const date=new Intl.DateTimeFormat("ko-KR",{timeZone:"Asia/Seoul",year:"numeric",month:"long",day:"numeric"}).format(new Date(updatedAt));
 return <main className="min-h-screen"><article className="mx-auto max-w-3xl">
 <Link href={backHref} className="inline-flex min-h-11 items-center text-sm font-bold text-[var(--accent)]">← {backLabel}</Link>
 {management ? <div className="mt-3">{management}</div> : null}
 <header className="mt-5"><p className="text-xs font-bold text-[var(--muted)]">콘텐츠 라이브러리 · 공식 정보</p><h1 className="mt-3 text-3xl font-bold leading-relaxed">{title}</h1>
 {affiliateLink ? <p className="mt-3 w-fit rounded-md border border-[#ddd6cc] bg-[#f8f4ee] px-3 py-2 text-sm font-semibold leading-6 text-[#40362f]">이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p> : null}
 <p className="mt-3 text-sm text-[var(--muted)]">자료 정리 {date} · 취향보관소</p><p className="mt-5 whitespace-pre-wrap leading-8">{summary}</p></header>
 {thumbnail ? <div className="mt-6 overflow-hidden rounded-lg border border-[var(--line)] bg-white"><ThumbnailImage src={thumbnail} alt={title} title={title} label="콘텐츠 라이브러리" sizes="(max-width: 767px) calc(100vw - 34px), 768px" className="max-h-96 w-full object-contain" loading="eager" /></div> : null}
 <ImageCredit src={thumbnail} />
 {address ? <p className="mt-5 text-sm leading-7 text-[var(--muted)]">{address}</p> : null}
 {mapUrl ? <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-[var(--accent)]">지도에서 위치 보기 ↗</a> : null}
 <section className="mt-7 space-y-5 border-t border-[var(--line)] pt-6">{body.split(/\n\n+/).map((paragraph,index)=><p key={index} className="whitespace-pre-wrap break-words text-sm leading-8">{paragraph.split(/(https?:\/\/[^\s]+)/g).map((part,i)=>/^https?:\/\//.test(part)?<a key={i} href={part} target="_blank" rel="noopener noreferrer" className="break-all text-[var(--accent)] underline underline-offset-4">{part}</a>:part)}</p>)}</section>
 {affiliateLink ? <section className="mt-8 rounded-lg border border-[var(--line)] bg-white p-6 shadow-sm">
   <h2 className="text-xl font-bold">{affiliateLink.label}</h2>
   {affiliateLink.iframe ? <iframe src={affiliateLink.iframe.src} width={affiliateLink.iframe.width} height={affiliateLink.iframe.height} frameBorder="0" scrolling="no" referrerPolicy="unsafe-url" title={affiliateLink.label} className="mt-4" /> : null}
   <div className="mt-4"><a href={affiliateLink.url} target="_blank" rel="noopener noreferrer sponsored" className="inline-flex min-h-11 items-center rounded-md bg-[#be4b49] px-5 py-3 font-bold text-white shadow-sm transition hover:bg-[#a33f3c]">쿠팡에서 보기 ↗</a></div>
 </section> : null}
 </article></main>;
}
