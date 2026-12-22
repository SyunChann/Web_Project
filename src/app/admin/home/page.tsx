import Link from "next/link";
import { requireAdminSession } from "@/lib/adminSession";
import { getHomeFeatured } from "@/data/homeFeatured";
import { AdminSectionNav } from "@/components/admin/AdminSectionNav";
import { HomeFeaturedForm } from "@/components/admin/HomeFeaturedForm";

export default async function HomeSettingsPage() {
  await requireAdminSession("/admin/home");
  const featured = await getHomeFeatured();
  return <main className="mx-auto grid w-full max-w-4xl gap-8 px-5 py-8 pb-28">
    <header className="grid gap-4"><h1 className="text-3xl font-bold tracking-tight">메인 대표 기록</h1><AdminSectionNav active="home" /></header>
    <section className="grid gap-6 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-6">
      <h2 className="text-xl font-semibold">첫 화면에 보여 줄 기록</h2>
      <p className="text-sm leading-7 text-[var(--muted)]">{featured ? <>현재 고정 기록: <Link href={featured.href} className="underline underline-offset-4">{featured.title}</Link></> : "현재 자동 선택 중입니다. 사진이 있는 공개 기록을 무작위로 메인에 표시합니다."}</p>
      <HomeFeaturedForm currentHref={featured?.href} />
      <Link href="/" className="text-sm text-[var(--accent)] underline underline-offset-4">메인으로 이동</Link>
    </section>
  </main>;
}
