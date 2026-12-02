export function TossDiagnostic() {
  return <div className="mt-3 border-t border-[var(--line)] pt-3 text-xs leading-6 text-[var(--muted)]">
    <p>제공기관에서 API 이용 권한을 회수하여 상품 연동과 점검을 중단했습니다. 환경변수 등록 여부와 관계없이 토스 API를 호출하지 않습니다.</p>
    <p className="mt-2">위 시각과 오류는 중단 전 마지막 기록입니다. 권한이 복구되기 전까지 재조회하지 않습니다.</p>
  </div>;
}
