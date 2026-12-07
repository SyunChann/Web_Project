"use client";
import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
const DetailedAnalysis = dynamic(() => import("./LckDraftInteractive").then(module => module.LckDraftDashboard), {
  ssr: false,
  loading: () => <p role="status" className="py-8 text-sm text-[var(--muted)]">경기 데이터와 상세 분석을 불러오는 중…</p>,
});
export function LckDraftDashboard({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  if (open) return <DetailedAnalysis />;
  return <section className="space-y-6">{children}
    <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5">
      <p className="mb-3 text-sm leading-6 text-[var(--muted)]">패치·팀별 필터, 챔피언 순위, 조합과 피어리스 분석은 상세 분석에서 확인할 수 있습니다.</p>
      <button type="button" onClick={() => setOpen(true)} className="rounded-md bg-[var(--accent)] px-5 py-3 text-sm font-bold text-[var(--on-accent)] focus-visible:outline-2 focus-visible:outline-offset-4">상세 분석 열기</button>
    </div>
  </section>;
}
