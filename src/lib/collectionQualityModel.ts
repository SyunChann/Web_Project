export type ChickenQualityRow = {
  collected_at: string;
  image_url: string | null;
  shipping_krw: number | null;
  category: string | null;
};

export type ConvenienceQualityRow = {
  collected_at: string;
  image_url: string | null;
  price_jpy: number | null;
  release_date: string | null;
  chain: string | null;
};

export type CollectionQualitySummary = {
  total: number;
  batches: number;
  lastCollectedAt: string | null;
  imageFilled: number;
  imageRate: number | null;
  missingRate: number | null;
  groups: { label: string; count: number }[];
  latestBatch: { collectedAt: string; total: number; imageRate: number | null } | null;
};

function rate(part: number, total: number) {
  return total ? Math.round((part / total) * 1000) / 10 : null;
}

function base<T extends { collected_at: string; image_url: string | null }>(rows: T[]) {
  const valid = rows.filter((row) => Number.isFinite(Date.parse(row.collected_at)));
  const batches = new Set(valid.map((row) => row.collected_at));
  const lastCollectedAt = [...batches].sort().at(-1) ?? null;
  const latest = lastCollectedAt ? valid.filter((row) => row.collected_at === lastCollectedAt) : [];
  const imageFilled = valid.filter((row) => !!row.image_url?.trim()).length;
  return {
    total: valid.length,
    batches: batches.size,
    lastCollectedAt,
    imageFilled,
    imageRate: rate(imageFilled, valid.length),
    latestBatch: lastCollectedAt
      ? { collectedAt: lastCollectedAt, total: latest.length, imageRate: rate(latest.filter((row) => !!row.image_url?.trim()).length, latest.length) }
      : null,
  };
}

function groups(values: (string | null)[], labels: Record<string, string>) {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value ?? "unknown", (counts.get(value ?? "unknown") ?? 0) + 1);
  return [...counts.entries()]
    .map(([key, count]) => ({ label: labels[key] ?? key, count }))
    .sort((a, b) => b.count - a.count);
}

export function summarizeChickenQuality(rows: ChickenQualityRow[]): CollectionQualitySummary {
  const summary = base(rows);
  const missingShipping = rows.filter((row) => row.shipping_krw === null).length;
  return {
    ...summary,
    missingRate: rate(missingShipping, summary.total),
    groups: groups(rows.map((row) => row.category), { raw_frozen: "냉동 생", cooked: "조리", other: "기타", unknown: "미분류" }),
  };
}

export function summarizeConvenienceQuality(rows: ConvenienceQualityRow[]): CollectionQualitySummary {
  const summary = base(rows);
  const missingPrice = rows.filter((row) => row.price_jpy === null).length;
  return {
    ...summary,
    missingRate: rate(missingPrice, summary.total),
    groups: groups(rows.map((row) => row.chain), { seven_eleven: "세븐일레븐", familymart: "패밀리마트", lawson: "로손", unknown: "미분류" }),
  };
}
