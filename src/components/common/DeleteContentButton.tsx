"use client";

import { Trash2 } from "lucide-react";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";

type DeleteContentVariant = "reviews" | "watchlist" | "restaurants" | "travel" | "merchandise";

type DeleteContentButtonProps = {
  title: string;
  contentLabel: string;
  variant: DeleteContentVariant;
  isOverseas?: boolean;
};

const variantClasses: Record<DeleteContentVariant, string> = {
  reviews:
    "inline-flex items-center gap-2 rounded-md bg-[#be4b49] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#a83f3d]",
  watchlist:
    "inline-flex items-center gap-2 rounded-md bg-[#2f7f7a] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#276965]",
  restaurants:
    "inline-flex items-center gap-2 rounded-md bg-[#e57632] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#c86124]",
  travel:
    "inline-flex items-center gap-2 rounded-md bg-[#65a30d] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#4d7c0f]",
  merchandise:
    "inline-flex items-center gap-2 rounded-md bg-[#9249be] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#a749be]",
};

const OVERSEAS_RESTAURANT_CLASS =
  "inline-flex items-center gap-2 rounded-md bg-[#0284c7] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#0369a1]";

export function DeleteContentButton({
  title,
  contentLabel,
  variant,
  isOverseas = false,
}: DeleteContentButtonProps) {

  const triggerClassName =
    variant === "restaurants" && isOverseas
      ? OVERSEAS_RESTAURANT_CLASS
      : variantClasses[variant];

    const displayLabel =
    variant === "restaurants" && isOverseas ? "해외 맛집 리뷰" : contentLabel;
  return (
    <ConfirmSubmitButton
      triggerLabel="삭제"
      title={`${contentLabel}을 삭제할까요?`}
      description={`"${title}" ${displayLabel}을 삭제합니다. ${variant === "travel" ? "같은 여행의 모든 장소가 함께 삭제됩니다. " : ""}삭제한 항목은 되돌릴 수 없습니다.`}
      confirmLabel="삭제"
      icon={<Trash2 size={16} />}
      triggerClassName={triggerClassName}
    />
  );
}
