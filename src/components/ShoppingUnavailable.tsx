import Link from "next/link";

export function ShoppingUnavailable() {
  return <main className="mx-auto max-w-2xl py-8 sm:py-12">
    <p className="text-xs font-bold tracking-widest text-[var(--muted)]">쇼핑 안내</p>
    <h1 className="mt-3 text-2xl font-bold sm:text-3xl">쇼핑 추천을 중단했습니다</h1>
    <p className="mt-5 text-sm leading-7 text-[var(--muted)]">상품 제공 서비스의 API 이용 권한이 종료되어 전체 베스트와 패션 인기 상품을 제공하지 않습니다.</p>
    <p className="mt-2 text-sm leading-7 text-[var(--muted)]">다시 제공할 수 있게 되면 안내하겠습니다. 직접 남긴 상품 리뷰와 다른 기록은 계속 볼 수 있습니다.</p>
    <nav aria-label="다른 기록 둘러보기" className="mt-7 flex flex-wrap gap-3">
      {[["/merchandise", "상품 리뷰 보기"], ["/", "모아보기"]].map(([href, label]) => <Link key={href} href={href} className="inline-flex min-h-11 items-center rounded-md border border-[var(--line)] bg-[var(--surface-muted)] px-4 text-sm font-bold">{label}</Link>)}
    </nav>
  </main>;
}
