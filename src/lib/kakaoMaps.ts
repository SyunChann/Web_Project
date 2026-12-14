const KAKAO_MAPS_SCRIPT_ID = "kakao-maps-script";
let loadPromise: Promise<void> | null = null;

export function loadKakaoMapsScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("카카오맵은 브라우저에서 사용할 수 있습니다."));
  const ready = () => typeof window.kakao?.maps?.Map === "function" && typeof window.kakao?.maps?.services?.Places === "function";
  if (ready()) return Promise.resolve();
  if (loadPromise) return loadPromise;
  const appKey = process.env.NEXT_PUBLIC_KAKAO_JS_KEY?.trim();
  if (!appKey) return Promise.reject(new Error("카카오 장소 검색 설정이 없습니다. NEXT_PUBLIC_KAKAO_JS_KEY 등록 후 재배포가 필요합니다."));
  const operation = new Promise<void>((resolve, reject) => {
    let finished = false, initializing = false;
    const existing = document.getElementById(KAKAO_MAPS_SCRIPT_ID) as HTMLScriptElement | null;
    const script = existing ?? document.createElement("script");
    const finish = (error?: Error) => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timeout);
      script.removeEventListener("load", initialize);
      script.removeEventListener("error", failed);
      if (error) { script.remove(); reject(error); } else resolve();
    };
    const initialize = () => {
      if (initializing || finished) return;
      if (typeof window.kakao?.maps?.load !== "function") return finish(new Error("카카오 SDK를 사용할 수 없습니다. JavaScript 키와 웹 플랫폼 도메인을 확인해 주세요."));
      initializing = true;
      try { window.kakao.maps.load(() => {
        if (ready()) finish();
        else finish(new Error("카카오 장소 검색 라이브러리를 초기화하지 못했습니다."));
      }); } catch { finish(new Error("카카오 장소 검색 초기화에 실패했습니다. 다시 검색해 주세요.")); }
    };
    const failed = () => finish(new Error("카카오맵 연결에 실패했습니다. 네트워크와 등록 도메인을 확인한 뒤 다시 검색해 주세요."));
    const timeout = window.setTimeout(() => finish(new Error("카카오맵 연결 시간이 초과됐습니다. 다시 검색해 주세요.")), 12000);
    script.addEventListener("load", initialize);
    script.addEventListener("error", failed);
    if (typeof window.kakao?.maps?.load === "function") initialize();
    else if (!existing) {
      script.id = KAKAO_MAPS_SCRIPT_ID;
      script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(appKey)}&autoload=false&libraries=services`;
      script.async = true;
      document.head.appendChild(script);
    }
  });
  loadPromise = operation;
  void operation.catch(() => { if (loadPromise === operation) loadPromise = null; });
  return operation;
}
