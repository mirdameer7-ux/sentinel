// Where Sentinel finds the ScamShield API bridge.
// Order: a URL saved in Settings on this device, then VITE_SCAMSHIELD_API_URL at build time,
// then the same origin ("" -> /api, proxied to the bridge by the Vite dev/preview server).

const KEY = "sentinel-api-url";

export function buildTimeApiUrl(): string {
  return (import.meta.env.VITE_SCAMSHIELD_API_URL ?? "").trim().replace(/\/+$/, "");
}

export function savedApiUrl(): string {
  try {
    return (localStorage.getItem(KEY) ?? "").trim();
  } catch {
    return "";
  }
}

export function apiBaseUrl(): string {
  return savedApiUrl() || buildTimeApiUrl();
}

/** Save an override; an empty string returns to the build-time setting. */
export function saveApiUrl(url: string) {
  const clean = url.trim().replace(/\/+$/, "");
  try {
    if (clean) localStorage.setItem(KEY, clean);
    else localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable: the override lasts for this session only */
  }
}

export function describeApiBase(base = apiBaseUrl()): string {
  return base || `${location.origin} (proxied /api)`;
}

export function isValidApiUrl(url: string): boolean {
  if (!url.trim()) return true;
  try {
    const u = new URL(url.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}
