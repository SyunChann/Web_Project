import { serviceSuspended } from "@/lib/apiMonitoringModel";
import { loginHref } from "@/lib/returnTo";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CopyButton } from "@/components/CopyButton";
import { isAdminUser } from "@/lib/admin";
import { getSupabaseServerSession } from "@/lib/supabase/session";
import { getTossSharelinkContent, getTossFashionContent } from "@/lib/tossSharelink";
import { getTossThumbnailUrl, parseTossProductIds } from "@/lib/tossProductImages";

export const dynamic = "force-dynamic";

export default async function TossImagesAdminPage({ searchParams }: {
  searchParams?: Promise<{ source?: string; category?: string }>;
} = {}) {
  const { user } = await getSupabaseServerSession();
  if (!user) redirect(loginHref("/admin/toss-images"));
  if (!isAdminUser(user)) notFound();

  if (serviceSuspended("toss")) return <main className="mx-auto grid max-w-2xl gap-5 py-8"><h1 className="text-2xl font-bold">토스 상품 연동 중단</h1><p className="text-sm leading-7 text-[var(--muted)]">API 이용 권한 회수로 상품 조회와 이미지 관리를 중단했습니다. 상품 API를 호출하거나 이전 상품을 표시하지 않습니다.</p><Link href="/admin/api-status" className="inline-flex min-h-11 items-center text-sm font-bold">기존 운영 기록 보기 ↗</Link></main>;

  const params = await searchParams;
  const fashion = params?.source === "fashion";
  const fashionResult = fashion ? await getTossFashionContent(params?.category) : null;
  const result = fashionResult ?? await getTossSharelinkContent();
  const blocked = parseTossProductIds(process.env.TOSS_IMAGE_BLOCKED_IDS);
  return <main className="min-h-screen px-4 py-6 sm:px-10">
    <section className="mx-auto grid max-w-4xl gap-5">
      <Link href="/admin" className="text-sm font-bold text-[#be4b49]">← 관리자 화면</Link>
      <h1 className="text-2xl font-black">토스 상품 이미지 관리</h1>
      <nav aria-label="관리할 상품 분류" className="flex gap-3 text-sm font-bold">
        <Link href="/admin/toss-images" prefetch={false} aria-current={!fashion ? "page" : undefined} className={!fashion ? "underline" : ""}>전체 베스트</Link>
        <Link href="/admin/toss-images?source=fashion" prefetch={false} aria-current={fashion ? "page" : undefined} className={fashion ? "underline" : ""}>패션</Link>
      </nav>
      {fashionResult && fashionResult.categories.length > 1 ? <form action="/admin/toss-images" method="get" className="flex flex-wrap items-center gap-2 text-sm">
        <input type="hidden" name="source" value="fashion" />
        <label htmlFor="admin-fashion-category">패션 분류</label>
        <select id="admin-fashion-category" name="category" defaultValue={fashionResult.selectedCategory?.categoryId} className="min-h-11 max-w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--foreground)]">
          {fashionResult.categories.map((category) => <option value={category.categoryId} key={category.categoryId}>{category.label}</option>)}
        </select><button type="submit" className="min-h-11 rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--foreground)]">보기</button>
      </form> : null}
      <div className="rounded-xl border border-[#ddd6cc] bg-white p-5 text-sm leading-7 text-[#52616b]">
        <p>이미지가 있는 상품은 자동으로 표시됩니다. 사용 금지 표시나 셀러의 삭제 요청을 확인한 상품만 차단 목록에 등록해 주세요.</p>
        <p className="mt-2 break-all"><strong>TOSS_IMAGE_BLOCKED_IDS</strong>: 이미지를 표시하지 않을 상품 ID 목록</p>
        <p className="mt-2">여러 ID는 쉼표로 구분합니다. 설정 변경 후 재배포해야 반영됩니다. 이 화면은 현재 목록과 적용 상태를 확인하는 용도이며, 환경변수를 직접 저장하지 않습니다.</p>
      </div>
      {result.status !== "ready" ? <p role="status" className="rounded-xl bg-white p-5">{result.status === "not-configured" ? "토스 프록시 환경변수가 설정되지 않았습니다." : "상품 정보를 불러오지 못했습니다. 잠시 뒤 다시 확인해 주세요."}</p> : (
        <ul className="grid gap-3">
          {result.products.map((product) => {
            const visible = getTossThumbnailUrl(product, blocked);
            const state = blocked.has(product.tacaItemId) ? "노출 중단"
              : visible ? "이미지 자동 표시" : "유효한 이미지 URL 없음";
            return <li key={product.tacaItemId} className="grid gap-3 rounded-xl border border-[#ddd6cc] bg-white p-4">
              <p className="font-bold">{product.rank}. {product.displayName}</p>
              <p className="text-sm text-[#52616b]">상품 ID: {product.tacaItemId} · {state}</p>
              <div className="flex flex-wrap items-center gap-3">
                <CopyButton value={String(product.tacaItemId)} label="상품 ID 복사" />
                <a href={product.shareUrl} target="_blank" rel="sponsored noreferrer" className="inline-flex min-h-11 items-center text-sm font-bold text-[#be4b49]">토스에서 상품 확인 ↗</a>
              </div>
            </li>;
          })}
        </ul>
      )}
    </section>
  </main>;
}
