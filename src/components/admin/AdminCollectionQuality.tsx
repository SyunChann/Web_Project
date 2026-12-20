import type { CollectionQualityResult } from "@/lib/collectionQuality";
import type { CollectionQualitySummary } from "@/lib/collectionQualityModel";

function time(value: string | null) {
  return value
    ? new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value))
    : "—";
}
function percent(value: number | null) {
  return value === null ? "—" : `${value.toFixed(1)}%`;
}

function Card({ title, missingLabel, data }: { title: string; missingLabel: string; data: CollectionQualitySummary }) {
  return <article className="min-w-0 rounded-lg border border-[#d8cfc2] bg-white p-4 shadow-sm">
    <h3 className="font-bold text-[#17202a]">{title}</h3>
    <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
      <dt className="text-[#64748b]">최근 7일 수집</dt><dd className="text-right font-semibold">{data.total.toLocaleString("ko-KR")}건 · {data.batches.toLocaleString("ko-KR")}배치</dd>
      <dt className="text-[#64748b]">마지막 수집</dt><dd className="text-right font-semibold">{time(data.lastCollectedAt)}</dd>
      <dt className="text-[#64748b]">이미지 채움률</dt><dd className="text-right font-semibold">{percent(data.imageRate)} ({data.imageFilled.toLocaleString("ko-KR")}/{data.total.toLocaleString("ko-KR")})</dd>
      <dt className="text-[#64748b]">{missingLabel}</dt><dd className="text-right font-semibold">{percent(data.missingRate)}</dd>
      {data.latestBatch ? <><dt className="text-[#64748b]">최신 배치</dt><dd className="text-right font-semibold">{time(data.latestBatch.collectedAt)} · {data.latestBatch.total.toLocaleString("ko-KR")}건 · 이미지 {percent(data.latestBatch.imageRate)}</dd></> : null}
    </dl>
    {data.groups.length ? <p className="mt-3 rounded-md bg-[#f7f8fa] p-2 text-xs leading-6 text-[#64748b]">{data.groups.map((group) => `${group.label} ${group.count.toLocaleString("ko-KR")}건`).join(" · ")}</p> : null}
  </article>;
}

export function AdminCollectionQuality({ result }: { result: CollectionQualityResult }) {
  if (result.state === "forbidden") return null;
  return <section aria-labelledby="collection-quality-title" className="grid gap-3">
    <div>
      <h2 id="collection-quality-title" className="text-2xl font-black">수집 품질 지표</h2>
      <p className="mt-2 text-sm leading-6 text-[#64748b]">최근 7일 수집 데이터의 채움 상태를 확인합니다. 배송비·가격 미확인은 0으로 채우지 않고 비워 둔 비율입니다.</p>
    </div>
    {result.state === "unavailable" ? <p role="status" className="rounded-lg border border-[#f0ddbd] bg-[#fff8ec] p-4 text-sm text-[#905512]">수집 품질 지표를 불러오지 못했습니다. 수집 테이블 조회 설정을 확인해 주세요.</p> : <div className="grid gap-3 md:grid-cols-2">
      <Card title="닭가슴살 가격" missingLabel="배송비 미확인 비율" data={result.chicken} />
      <Card title="일본 편의점 신상품" missingLabel="가격 미확인 비율" data={result.convenience} />
    </div>}
  </section>;
}
