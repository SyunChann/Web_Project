// 업로드 전에 브라우저에서 비율을 유지해 줄이고 WebP로 압축합니다.
type PhotoOptions = { maxDimension?: number; quality?: number };
export async function prepareUploadPhoto(file: File, { maxDimension = 1920, quality = .82 }: PhotoOptions = {}): Promise<File> {
  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type) || file.size > 20 * 1024 * 1024) {
    throw Error("20MB 이하의 JPG/PNG/WebP/GIF 사진을 선택해 주세요.");
  }
  if (file.type === "image/gif") return file;
  if (file.type === "image/webp") {
    const head = new Uint8Array(await file.slice(0, 32).arrayBuffer());
    if (String.fromCharCode(...head.slice(12, 16)) === "VP8X" && (head[20] & 2) !== 0) return file;
  }
  if (!Number.isFinite(maxDimension) || maxDimension < 96 || maxDimension > 1920 || !Number.isFinite(quality) || quality < .5 || quality > 1) throw Error("사진 크기 설정을 확인해 주세요.");
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(Error("사진을 읽지 못했습니다. 다른 파일을 선택해 주세요."));
      img.src = url;
    });
    if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 40_000_000) throw Error("사진 해상도가 너무 큽니다. 더 작은 사진을 선택해 주세요.");
    const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
    // 이미 적절한 크기로 저장한 WebP를 반복 압축하지 않습니다.
    if (file.type === "image/webp" && scale === 1) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw Error("이 브라우저에서 사진을 처리할 수 없습니다.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", quality));
    if (!blob || blob.type !== "image/webp") return file;
    if (scale === 1 && blob.size >= file.size) return file;
    return new File([blob], (file.name.replace(/\.[^.]+$/, "") || "photo") + ".webp", { type: "image/webp", lastModified: file.lastModified });
  } finally { URL.revokeObjectURL(url); }
}
