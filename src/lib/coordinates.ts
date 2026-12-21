export type OptionalCoordinates = { latitude: number | null; longitude: number | null };

// 미선택은 null로 보존하고 실제로 입력된 0도 좌표는 정상 좌표로 처리합니다.
export function readCoordinates(latitude: unknown, longitude: unknown): OptionalCoordinates {
  const empty = (value: unknown) => value == null || typeof value === "string" && value.trim() === "";
  if (empty(latitude) && empty(longitude)) return { latitude: null, longitude: null };
  if (empty(latitude) || empty(longitude)
    || !["string", "number"].includes(typeof latitude) || !["string", "number"].includes(typeof longitude)) {
    throw Error("장소 좌표를 확인해 주세요.");
  }
  const lat = Number(latitude), lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    throw Error("장소 좌표를 확인해 주세요.");
  }
  return { latitude: lat, longitude: lng };
}
