// Tests for the pure logic behind the screens: risk bands, QR parsing, stored
// activity and API addresses. Run with `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";

import { toneFor } from "./risk-tone.ts";
import { parseUpiQr } from "./upi.ts";
import { timeAgo } from "./history.ts";
import { isValidApiUrl } from "./config.ts";

test("risk bands match ScamShield's scoring", () => {
  assert.equal(toneFor(0), "low");
  assert.equal(toneFor(29), "low");
  assert.equal(toneFor(30), "mid");
  assert.equal(toneFor(59), "mid");
  assert.equal(toneFor(60), "high");
  assert.equal(toneFor(79), "high");
  assert.equal(toneFor(80), "crit");
  assert.equal(toneFor(100), "crit");
});

test("a detected prompt injection outranks the score", () => {
  assert.equal(toneFor(3, true), "crit");
  assert.equal(toneFor(undefined, true), "crit");
});

test("a missing score is never shown as safe", () => {
  assert.equal(toneFor(undefined), "mid");
  assert.equal(toneFor(null), "mid");
});

test("a UPI QR gives up the payee ID", () => {
  assert.deepEqual(parseUpiQr("upi://pay?pa=shop@okaxis&pn=Shop&am=250"), { ok: true, upiId: "shop@okaxis" });
  assert.deepEqual(parseUpiQr("upi:pay?pa=shop@okaxis"), { ok: true, upiId: "shop@okaxis" });
  assert.deepEqual(parseUpiQr("  upi://pay?pa=a.b-c@ok_bank  "), { ok: true, upiId: "a.b-c@ok_bank" });
});

test("anything that is not a UPI payment QR is refused, not guessed at", () => {
  for (const bad of [
    "https://example.com/pay?pa=shop@okaxis",  // a website dressed up as a payment
    "upi://collect?pa=shop@okaxis",            // a request for money, not a payment
    "upi://pay?pn=Shop",                       // no payee ID at all
    "upi://pay?pa=not-a-upi-id",               // missing the bank handle
    "upi://pay?pa=",
    "shop@okaxis",                             // a bare ID is not a QR payload
    "",
  ]) {
    assert.equal(parseUpiQr(bad).ok, false, `should refuse: ${bad}`);
  }
});

test("activity times read the way a person would say them", () => {
  const now = Date.UTC(2026, 0, 2, 12, 0, 0);
  assert.equal(timeAgo(now - 10_000, now), "just now");
  assert.equal(timeAgo(now - 5 * 60_000, now), "5 min ago");
  assert.equal(timeAgo(now - 3 * 3_600_000, now), "3 h ago");
  assert.match(timeAgo(now - 5 * 86_400_000, now), /Dec/);
  assert.equal(timeAgo(now + 60_000, now), "just now"); // a clock that moved backwards
});

test("only a real http(s) address is accepted for the API", () => {
  assert.equal(isValidApiUrl(""), true);           // empty means "same origin"
  assert.equal(isValidApiUrl("   "), true);
  assert.equal(isValidApiUrl("http://192.168.1.20:3001"), true);
  assert.equal(isValidApiUrl("https://api.example.com"), true);
  assert.equal(isValidApiUrl("javascript:alert(1)"), false);
  assert.equal(isValidApiUrl("file:///etc/passwd"), false);
  assert.equal(isValidApiUrl("not a url"), false);
});
