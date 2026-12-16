import Image from "next/image";
import { convenienceChains, type ConvenienceChain } from "@/lib/japanConvenience";
import styles from "./JapanConvenience.module.css";
const logos = {
  seven_eleven: { src: "/brands/seven-eleven.png", width: 240, height: 32 },
  lawson: { src: "/brands/lawson.png", width: 140, height: 21 },
  familymart: { src: "/brands/familymart.svg", width: 842, height: 595 },
} as const;
export function ConvenienceBrand({ chain }: { chain: ConvenienceChain }) {
  const brand = convenienceChains.find(item => item.key === chain)!;
  const logo = logos[chain];
  const logoOnly = chain === "familymart";
  return <span className={styles.brandIdentity} data-convenience-brand={chain}>
    <span className={`${styles.logoSurface} ${chain === "seven_eleven" ? styles.sevenLogoSurface : chain === "familymart" ? styles.familyLogoSurface : ""}`}>
      <Image src={logo.src} width={logo.width} height={logo.height} alt={logoOnly ? brand.label : ""} aria-hidden={!logoOnly || undefined} unoptimized className={styles.brandLogo} />
    </span>
    {!logoOnly ? <span>{brand.label}</span> : null}
  </span>;
}
