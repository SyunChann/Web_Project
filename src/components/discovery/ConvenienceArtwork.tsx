"use client";
import Image from "next/image";
import { ImageOff } from "lucide-react";
import { useState } from "react";
import styles from "./JapanConvenience.module.css";
export function ConvenienceArtwork({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  return <div className={styles.artworkFrame}>
    {src && src !== failed
      ? <Image src={src} alt={name} width={480} height={360} unoptimized loading="lazy" referrerPolicy="no-referrer" className={styles.artwork} onError={() => setFailed(src)} />
      : <div className={styles.artworkFallback}><ImageOff size={28} strokeWidth={1.3} aria-hidden="true" /><span>상품 이미지 준비 중</span></div>}
  </div>;
}
