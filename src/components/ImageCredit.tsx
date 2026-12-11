import sources from "../../data/library-image-sources.json";
export function ImageCredit({ src }: { src: string | null }) {
  const source=sources.find(item=>item.local===src);
  if(!source)return null;
  return <p className="mt-3 text-xs leading-6 text-[var(--muted)]">사진 출처: <a href={source.source} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{new URL(source.source).hostname.replace(/^www\./,"")}</a></p>;
}
