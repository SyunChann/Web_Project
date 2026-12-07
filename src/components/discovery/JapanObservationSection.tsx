import { getJapanObservation } from "@/data/japanObservation";
import { ObservationTemperatures } from "./ObservationTemperatures";
import styles from "./Discovery.module.css";
export async function JapanObservationSection({ slug }: { slug: string }) {
  return <ObservationTemperatures observation={await getJapanObservation(slug)} />;
}
export function JapanObservationLoading() {
  return <div className={styles.observation} aria-busy="true"><p className={styles.observationLabel}>오늘 현재까지 관측</p><p className={styles.small} role="status">관측 기온 확인 중…</p></div>;
}
