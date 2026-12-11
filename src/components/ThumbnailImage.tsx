"use client";
import Image from "next/image";
import { useState } from "react";
type ThumbnailTone = "movie" | "anime" | "game" | "drama" | "watchlist";

interface ThumbnailImageProps {
  src?: string | null;
  alt: string;
  title: string;
  label: string;
  tone?: ThumbnailTone;
  loading?: "eager" | "lazy";
  fetchPriority?: "high" | "low" | "auto";
  blurredBackdrop?: boolean;
  sizes?: string;
  className?: string;
  fallbackClassName?: string;
}

const fallbackToneClasses: Record<ThumbnailTone, string> = {
  movie: "from-[#fbe8e5] via-[#f8f1ed] to-[#ead3cf] text-[#9b3d3b]",
  anime: "from-[#e9ecff] via-[#f6f4ff] to-[#dfe4ff] text-[#4657b8]",
  game: "from-[#e5f4ed] via-[#f4fbf7] to-[#d5efe3] text-[#247053]",
  drama: "from-[#fff0d9] via-[#fff8ec] to-[#f4dfbf] text-[#9a5a13]",
  watchlist: "from-[#e4f4f2] via-[#f4fbfa] to-[#d2ebe8] text-[#2f7f7a]",
};


function isGoogleImageSource(src: string) {
  try {
    const hostname = new URL(src).hostname;

    return (
      hostname === "maps.googleapis.com" ||
      hostname === "places.googleapis.com" ||
      hostname.endsWith(".googleusercontent.com")
    );
  } catch {
    return false;
  }
}


export function ThumbnailImage({
  src, alt, title, label, tone = "watchlist", loading = "lazy", fetchPriority = "auto",
  blurredBackdrop = false,
  sizes = "(max-width: 767px) calc(100vw - 34px), (max-width: 1150px) calc(100vw - 237px), 896px",
  className = "aspect-video h-auto w-full object-cover", fallbackClassName = "aspect-video w-full",
}: ThumbnailImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imageSrc = src?.trim();
  const effectiveSrc = imageSrc && imageSrc !== "/thumbnails/default-food.svg" && !isGoogleImageSource(imageSrc) ? imageSrc : undefined;
  if (!effectiveSrc || failedSrc === effectiveSrc) return <div className={`flex items-center justify-center overflow-hidden bg-gradient-to-br ${fallbackClassName} ${fallbackToneClasses[tone]}`} role="img" aria-label={alt}>
    <div className="px-6 text-center"><p className="text-xs font-black uppercase tracking-[0.18em] opacity-70">{label}</p><p className="mt-3 line-clamp-2 text-xl font-black leading-snug">{title}</p></div>
  </div>;
  if (blurredBackdrop) return <div className={`relative isolate overflow-hidden ${className}`}>
    <Image src={effectiveSrc} alt="" aria-hidden="true" width={960} height={540} sizes={sizes} className="absolute inset-0 h-full w-full scale-110 object-cover opacity-55 blur-md" loading={loading}/>
    <Image src={effectiveSrc} alt={alt} width={960} height={540} sizes={sizes} className="relative z-10 h-full w-full object-contain" loading={loading} fetchPriority={fetchPriority} onError={()=>setFailedSrc(effectiveSrc)}/>
  </div>;
  return <Image src={effectiveSrc} alt={alt} width={960} height={540} sizes={sizes} className={className} loading={loading} fetchPriority={fetchPriority} onError={()=>setFailedSrc(effectiveSrc)}/>;
}
