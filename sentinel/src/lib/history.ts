// Activity from this device only: checks the user ran and simulated payments.
// Kept in localStorage so it survives a reload; nothing is sent anywhere.

export type ActivityKind = "message" | "link" | "upi" | "phone" | "qr" | "pay-check" | "family" | "complaint" | "tracker";

export interface Activity {
  id: string;
  kind: ActivityKind;
  title: string;
  detail?: string;
  score?: number;
  verdict?: string;
  at: number;
}

const KEY = "sentinel-activity";
const MAX = 30;

/** Storage is shared with whatever an older build wrote, so each entry is checked before it is trusted. */
function isActivity(value: unknown): value is Activity {
  if (typeof value !== "object" || value === null) return false;
  const a = value as Partial<Activity>;
  return typeof a.id === "string" && typeof a.kind === "string" && typeof a.title === "string" && typeof a.at === "number" && Number.isFinite(a.at);
}

export function loadActivity(): Activity[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    return list.filter(isActivity).slice(0, MAX);
  } catch {
    return [];
  }
}

export function saveActivity(list: Activity[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    /* storage can be unavailable (private mode); history then lasts for the session */
  }
}

export function newActivity(a: Omit<Activity, "id" | "at">): Activity {
  return { ...a, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: Date.now() };
}

export function timeAgo(at: number, now = Date.now()) {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(at).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
