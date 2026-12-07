import "server-only";
import data from "@/data/lckDraftGames.json";
import names from "@/data/lckChampionNamesKo.json";
import { summarizeDraft } from "@/lib/lckOverview";
export function LckDraftOverview() {
  const summary = summarizeDraft(data.games);
  const labels = names.names as Record<string, string>;
  return <>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[
      ["집계 경기", `${summary.gameCount}게임`], ["패치", `${summary.patchCount}개`],
      ["참가 팀", `${summary.teamCount}팀`], ["최다 승리 팀", summary.topTeam],
    ].map(([label,value]) => <div key={label} className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4"><p className="text-xs text-[var(--muted)]">{label}</p><p className="mt-2 text-xl font-bold">{value}</p></div>)}</div>
    <section className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5">
      <h2 className="font-bold">전체 경기 밴픽 존재감 TOP 5</h2>
      <p className="mt-2 text-xs leading-5 text-[var(--muted)]">존재감 = (픽 + 밴) ÷ 집계 경기 수 · 전체 표본 기준</p>
      <ol className="mt-3 divide-y divide-[var(--line)]">{summary.champions.map((row,index) => <li key={row.name} className="flex items-center justify-between gap-3 py-3 text-sm"><span>{index+1}. {labels[row.name] ?? row.name}</span><span className="text-right text-[var(--muted)]">픽 {row.picks} · 밴 {row.bans}<strong className="ml-3 text-[var(--foreground)]">{summary.gameCount ? ((row.picks+row.bans)*100/summary.gameCount).toFixed(1) : "0.0"}%</strong></span></li>)}</ol>
    </section>
    <p className="text-xs leading-5 text-[var(--muted)]">데이터: <a href={data.sourceUrl} target="_blank" rel="noreferrer" className="underline">{data.source}</a> · 갱신: {new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeZone: "Asia/Seoul" }).format(new Date(data.updatedAt))}</p>
  </>;
}
