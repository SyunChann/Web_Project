"use client";
import Image from "next/image";
import { useState } from "react";
import styles from "./JapanConvenience.module.css";
export function ConvenienceArtwork({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || src === failed) return null;
  return <Image src={src} alt={name} width={480} height={320} unoptimized loading="lazy" referrerPolicy="no-referrer" className={styles.artwork} onError={() => setFailed(src)} />;
}
