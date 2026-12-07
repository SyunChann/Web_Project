import { ArrowUpRight, ShoppingBag } from "lucide-react";
import styles from "./Home.module.css";

export function HomeGoldbox() {
  return <section className={`${styles.utilitySection} ${styles.goldboxCard}`} aria-labelledby="home-goldbox-title">
    <div className={styles.goldboxHeader}>
      <h2 id="home-goldbox-title"><ShoppingBag size={16} aria-hidden="true" />오늘의 골드박스</h2>
      <span className={styles.goldboxBadge}>광고</span>
    </div>
    <p className={styles.goldboxDescription}>쿠팡에서 오늘 진행 중인 할인 상품을 확인해 보세요.</p>
    <a href="https://link.coupang.com/a/jhyc9FZoBg" target="_blank" rel="sponsored noopener noreferrer" className={styles.goldboxLink} aria-label="쿠팡 골드박스 보기 (새 창)">
      <span>골드박스 보기</span><ArrowUpRight size={16} aria-hidden="true" />
    </a>
    <p className={styles.goldboxDisclosure}>이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>
  </section>;
}
