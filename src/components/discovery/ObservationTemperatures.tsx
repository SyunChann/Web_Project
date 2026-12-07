import type { JapanObservation } from "@/lib/japanObservation";
import { temperature } from "@/lib/japanWeather";
import { checkedTime } from "./DiscoveryCommon";
import styles from "./Discovery.module.css";

export function ObservationTemperatures({ observation }: { observation: JapanObservation | null }) {
  return <div className={styles.observation}>
    <p className={styles.observationLabel}>오늘 현재까지 관측</p>
    <div className={styles.temperatures}><span>{observation?.low == null ? "최저 자료 없음" : `최저 ${temperature(observation.low)}`}</span><span>{observation?.high == null ? "최고 자료 없음" : `최고 ${temperature(observation.high)}`}</span></div>
    <p className={styles.small}>{observation ? `${observation.stationName} 관측소 · ${checkedTime(observation.observedAt)} 기준` : "관측 자료를 확인하지 못했습니다."}</p>
  </div>;
}
