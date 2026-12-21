"use client";

import type { OptionalCoordinates } from "@/lib/coordinates";

import { uploadFormThumbnail } from "@/lib/thumbnailUpload";
import { DraftForm } from "@/components/DraftForm";
import { SubmitButton } from "@/components/SubmitButton";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ThumbnailImage } from "@/components/ThumbnailImage";
import { storedRestaurantPhoto } from "@/lib/restaurantPhotos";
import type { RestaurantsReview } from "@/data/restaurants";
import { PlaceSearch, type SelectedPlaceData } from "@/components/PlaceSearch";

type OverseasRestaurantsReviewFormProps = {
  action: (formData: FormData) => unknown | Promise<unknown>;
  draftOwnerId: string;
  submitLabel: string;
  restaurantsReview?: RestaurantsReview;
  scope?: RestaurantsReview["scope"];
  showSlugField?: boolean;
};

const maxThumbnailWidth = 1200;
const maxThumbnailHeight = 1200;
const thumbnailQuality = 0.82;
const compressibleImageTypes = ["image/jpeg", "image/png", "image/webp"];

function getCompressedFileName(fileName: string) {
  const baseName = fileName.replace(/\.[^.]+$/, "");

  return `${baseName || "thumbnail"}.webp`;
}

function loadImage(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("이미지를 불러오지 못했습니다."));
    };
    image.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/webp", thumbnailQuality);
  });
}

async function compressThumbnail(file: File) {
  if (!compressibleImageTypes.includes(file.type)) {
    return file;
  }

  const image = await loadImage(file);
  const ratio = Math.min(
    1,
    maxThumbnailWidth / image.naturalWidth,
    maxThumbnailHeight / image.naturalHeight,
  );
  const width = Math.max(1, Math.round(image.naturalWidth * ratio));
  const height = Math.max(1, Math.round(image.naturalHeight * ratio));
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    return file;
  }

  canvas.width = width;
  canvas.height = height;
  context.drawImage(image, 0, 0, width, height);

  const blob = await canvasToBlob(canvas);

  if (!blob || blob.size >= file.size) {
    return file;
  }

  return new File([blob], getCompressedFileName(file.name), {
    type: "image/webp",
    lastModified: Date.now(),
  });
}

function FieldLabel({
  children,
  required = false,
}: {
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1">
      {children}
      {required ? (
        <span className="text-[#e57632]" aria-label="필수 입력">
          *
        </span>
      ) : (
        <span className="rounded bg-[#eee5dc] px-1.5 py-0.5 text-[11px] font-bold text-[#7a6f63]">
          선택
        </span>
      )}
    </span>
  );
}

export function OverseasRestaurantsReviewForm({
  action,
  draftOwnerId,
  submitLabel,
  restaurantsReview,
  scope,
  showSlugField = false,
}: OverseasRestaurantsReviewFormProps) {
  const reviewScope = scope ?? restaurantsReview?.scope ?? "domestic";
  const primaryButtonClass = "bg-[#0284c7] hover:bg-[#0369a1]";
  const secondaryButtonClass = "hover:border-[#0284c7] hover:text-[#0284c7]";
  const focusInputClass = "focus:border-[#0284c7]";
  const [isCompressing, setIsCompressing] = useState(false);
  const currentPhoto = storedRestaurantPhoto(restaurantsReview?.thumbnail) ?? "";
  const [previewUrl, setPreviewUrl] = useState("");
  const [photoError, setPhotoError] = useState("");
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  const [placeData, setPlaceData] = useState<(Omit<SelectedPlaceData, "latitude" | "longitude"> & OptionalCoordinates) | null>(
    restaurantsReview
      ? {
        storeName: restaurantsReview.storeName,
          address: restaurantsReview.address ?? "",
          latitude: restaurantsReview.latitude ?? null,
          longitude: restaurantsReview.longitude ?? null,
          placeId: restaurantsReview.placeId ?? "",
          mapUrl: restaurantsReview.mapUrl ?? "",
      }
      : null,
  )

  async function submitCompressedForm(formData: FormData) {
    try {
      const thumbnail = formData.get("thumbnail_file");

      if (thumbnail instanceof File && thumbnail.size > 0) {
        setIsCompressing(true);
        const compressedThumbnail = await compressThumbnail(thumbnail);
        formData.set("thumbnail_file", compressedThumbnail);
      }

      setIsCompressing(false);
      return await action(await uploadFormThumbnail(formData));
    } finally { setIsCompressing(false); }
  }

  return (
    <DraftForm draftKey={`content:v1:${draftOwnerId}:restaurants-overseas:${restaurantsReview?.id ?? "new"}`} revision={restaurantsReview?.updatedAt} action={submitCompressedForm} extra={{ placeData }} onRestoreExtra={(saved) => { setPlaceData(saved.placeData); }} className="grid gap-5">
      <input type="hidden" name="scope" value={reviewScope} />
      <input type="hidden" name="visitedAt" value={restaurantsReview?.visitedAt ?? ""} />

      {showSlugField ? (
        <label className="grid gap-2 text-sm font-bold">
          <FieldLabel>URL ID</FieldLabel>
          <input
            name="id"
            defaultValue={restaurantsReview?.id}
          placeholder="예: my-favorite-restaurant"
          className={`rounded-md border border-[#d8cfc2] bg-[#fbfaf7] px-4 py-3 text-base font-normal outline-none transition focus:bg-white ${focusInputClass}`}
          />
        </label>
      ) : null}

      <input type="hidden" name="thumbnail" value={currentPhoto} />
      <PlaceSearch
        onSelectPlace={(data) => setPlaceData(data)}
        label={"일본 맛집 장소 검색"}
        description={
          "일본어 상호명으로 검색해도 됩니다. 장소를 선택하면 상호명, 주소, 위도/경도가 자동으로 입력됩니다."
        }
        placeholder={
          "例: 天麩羅処ひらお, 一蘭 新宿, 鳥貴族 渋谷"
        }
        language={ "ja" }
        region={ "jp" }
        includedRegionCodes={ ["jp"] }
        tone={"overseas"}
      />

      {placeData && (
        <>
          <input type="hidden" name="address" value={placeData.address} />
          <input type="hidden" name="latitude" value={placeData.latitude ?? ""} />
          <input type="hidden" name="longitude" value={placeData.longitude ?? ""} />
          <input type="hidden" name="placeId" value={placeData.placeId} />
          <input type="hidden" name="mapUrl" value={placeData.mapUrl} />
        </>
      )}

      <input
        type="hidden"
        name="title"
        value={placeData?.storeName ?? restaurantsReview?.title ?? ""}
      />

      <label className="grid gap-2 text-sm font-bold">
        <FieldLabel required>식당명</FieldLabel>
        <input
          name="storeName"
          value={placeData?.storeName ?? ""}
          onChange={(e) =>
            setPlaceData((prev) =>
              prev
                ? { ...prev, storeName: e.target.value }
                : {
                    storeName: e.target.value,
                    address: "",
                    latitude: null,
                    longitude: null,
                    placeId: "",
                    mapUrl: "",
                  },
            )
          }
          required
          placeholder="위에 있는 구글 지도 검색을 이용하면 자동 입력됩니다."
          className={`rounded-md border border-[#d8cfc2] bg-[#fbfaf7] px-4 py-3 text-base font-normal outline-none transition focus:bg-white ${focusInputClass}`}
        />
      </label>
        
      <section className="grid gap-3 rounded-lg border border-[var(--line)] p-4">
        <h2 className="text-sm font-bold">대표 사진 <span className="font-normal text-[var(--muted)]">선택</span></h2>
        {previewUrl || currentPhoto ? <ThumbnailImage src={previewUrl || currentPhoto} alt="맛집 대표 사진 미리보기" title={placeData?.storeName ?? "해외 맛집"} label="대표 사진" className="max-h-64 w-full rounded-md object-contain" /> : null}
        <label className="grid gap-2 text-sm font-bold">사진 선택
          <input name="thumbnail_file" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file && file.size > 10 * 1024 * 1024) {
              event.currentTarget.value = "";
              setPhotoError("원본 사진은 10MB 이하로 선택해 주세요.");
              event.currentTarget.setCustomValidity("원본 사진은 10MB 이하로 선택해 주세요.");
              event.currentTarget.reportValidity();
              event.currentTarget.setCustomValidity("");
              setPreviewUrl("");
              return;
            }
            event.currentTarget.setCustomValidity("");
            setPhotoError("");
            setPreviewUrl(file ? URL.createObjectURL(file) : "");
          }} className="min-h-11 w-full min-w-0 rounded-md border border-[var(--line)] bg-[var(--surface)] p-2 font-normal file:mr-3 file:rounded file:border-0 file:bg-[var(--accent)] file:px-3 file:py-2 file:text-[var(--on-accent)]" />
        </label>
        {photoError ? <p role="alert" className="text-sm text-red-600">{photoError}</p> : null}
        <p className="text-xs leading-6 text-[var(--muted)]">직접 촬영했거나 사용 가능한 사진을 올려 주세요. JPG·PNG·WebP·GIF, 원본 최대 10MB. 저장 시 5MB 이하이며 JPG·PNG·WebP는 자동 압축합니다.</p>
        <p className="text-xs leading-6 text-[var(--muted)]">사진을 선택하지 않으면 기존 사진을 유지합니다. 사진이 없으면 상호명 카드로 표시합니다.</p>
      </section>
      <input type="hidden" name="category" value="other" />
      <input type="hidden" name="companion" value="other" />
      <input type="hidden" name="hasParking" value="false" />
      <input type="hidden" name="willRevisit" value="false" />
      <label className="grid gap-2 text-sm font-bold">
        <FieldLabel required>별점</FieldLabel>
        <input
          name="rating"
          type="number"
          min="0"
          max="5"
          step="0.1"
          defaultValue={restaurantsReview?.rating ?? 4}
          required
          className={`rounded-md border border-[#d8cfc2] bg-[#fbfaf7] px-4 py-3 text-base font-normal outline-none transition focus:bg-white ${focusInputClass}`}
        />
      </label>

      <label className="grid gap-2 text-sm font-bold">
        <FieldLabel required>요약</FieldLabel>
        <textarea
          name="summary"
          defaultValue={restaurantsReview?.summary}
          required
          rows={3}
          className={`resize-y rounded-md border border-[#d8cfc2] bg-[#fbfaf7] px-4 py-3 text-base font-normal leading-7 outline-none transition focus:bg-white ${focusInputClass}`}
        />
      </label>

      <label className="grid gap-2 text-sm font-bold">
        <FieldLabel required>맛집평</FieldLabel>
        <textarea
          name="review"
          defaultValue={restaurantsReview?.review}
          required
          rows={8}
          className={`resize-y rounded-md border border-[#d8cfc2] bg-[#fbfaf7] px-4 py-3 text-base font-normal leading-7 outline-none transition focus:bg-white ${focusInputClass}`}
        />
      </label>

      <div className="flex flex-wrap gap-3">
        <SubmitButton pendingLabel={isCompressing ? "이미지 압축 중…" : "저장 중…"}
          disabled={isCompressing}
          className={`rounded-md px-5 py-3 text-sm font-bold text-white shadow-sm transition ${primaryButtonClass}`}
        >
          {isCompressing ? "이미지 압축 중..." : submitLabel}
        </SubmitButton>
        <Link
          href={restaurantsReview ? `/restaurants/${restaurantsReview.id}` : "/restaurants/map"}
          className={`rounded-md border border-[#d8cfc2] bg-white px-5 py-3 text-sm font-bold text-[#52616b] shadow-sm transition ${secondaryButtonClass}`}
        >
          취소
        </Link>
      </div>
    </DraftForm>
  );
}
