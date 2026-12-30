import common from "@/components/discovery/Discovery.module.css";

export default function JapanDrugstoreLoading() {
  return <main className={common.page}><header className={common.hero}><p className={common.eyebrow}>JAPAN DRUGSTORE · ONLINE PRICES</p><h1>일본 드럭스토어 가격</h1></header><p className={common.empty} role="status">상품과 온라인 가격을 확인하고 있습니다…</p></main>;
}
