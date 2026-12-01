/**
 * Copy text to the clipboard, and say whether it worked.
 *
 * navigator.clipboard only exists in a secure context, so it is missing on a phone
 * opening Sentinel over a plain http:// address on the local network - exactly the
 * route `npm run dev:phone` sets up. The older selection route still works there,
 * and a caller that gets `false` can tell the user instead of appearing to do nothing.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* blocked or unavailable: try the selection route below */
  }

  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    const copied = document.execCommand("copy");
    document.body.removeChild(area);
    return copied;
  } catch {
    return false;
  }
}

/** True where the browser allows the camera, the clipboard and installing: HTTPS, or localhost. */
export function isSecure(): boolean {
  return typeof window !== "undefined" && window.isSecureContext;
}
