// Reading a UPI payment QR code.
//
// A UPI QR holds a URI, not a UPI ID. Both of these are in the wild:
//   upi://pay?pa=name@bank&pn=Shop
//   upi:pay?pa=name@bank
// Anything else - a website, a plain string, a wallet's own scheme - is not a payment QR,
// and is rejected rather than guessed at, because the payee ID is what gets checked next.

export type UpiQr = { ok: true; upiId: string } | { ok: false; error: string };

const UPI_ID = /^[\w.-]+@[\w.-]+$/;

export function parseUpiQr(text: string): UpiQr {
  let url: URL;
  try {
    url = new URL(text.trim());
  } catch {
    return { ok: false, error: "This QR code is not a UPI payment link." };
  }

  if (url.protocol !== "upi:") {
    return { ok: false, error: "This QR code is not a UPI payment link." };
  }

  // "upi://pay?.." puts pay in hostname; "upi:pay?.." puts it in pathname.
  const action = (url.hostname || url.pathname).replace(/^\/+/, "").toLowerCase();
  if (action !== "pay") {
    return { ok: false, error: "This is not a UPI payment QR code." };
  }

  const id = url.searchParams.get("pa");
  if (!id || !UPI_ID.test(id)) {
    return { ok: false, error: "The QR code has no valid UPI ID." };
  }

  return { ok: true, upiId: id };
}
