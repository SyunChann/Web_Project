"use client";
import { useActionState } from "react";
import { saveHomeFeatured } from "@/app/admin/home/actions";

export function HomeFeaturedForm({ currentHref = "" }: { currentHref?: string }) {
  const [state, action, pending] = useActionState(saveHomeFeatured, {});
  return <form action={action} className="grid gap-4">
    <label className="grid gap-2 text-sm font-semibold">대표로 보여 줄 글 주소
      <input name="record" type="text" maxLength={500} defaultValue={currentHref} placeholder="https://syun-archive.vercel.app/travel/..." className="min-h-11 w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-[var(--foreground)]" />
    </label>
    <p className="text-sm leading-7 text-[var(--muted)]">사진이 있는 공개 글을 선택합니다. 글이 삭제되거나 사진이 없어지면 사진이 있는 다른 공개 기록을 무작위로 표시합니다. 요리는 별도의 요리 노트에 표시합니다.</p>
    <div className="flex flex-wrap gap-3">
      <button name="mode" value="pin" type="submit" disabled={pending} className="min-h-11 rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-60">{pending ? "저장 중…" : "대표 기록 저장"}</button>
      <button name="mode" value="auto" type="submit" disabled={pending} className="min-h-11 rounded-md border border-[var(--line)] px-4 py-2 text-sm disabled:opacity-60">사진 기록 무작위 선택</button>
    </div>
    {state.error ? <p role="alert" className="text-sm text-[var(--foreground)]">{state.error}</p> : state.saved ? <p role="status" className="text-sm text-[var(--accent)]">대표 기록 설정을 저장했습니다.</p> : null}
  </form>;
}
