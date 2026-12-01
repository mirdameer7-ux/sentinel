import { App } from "@modelcontextprotocol/ext-apps";
import {
  CHECK_TOOL,
  McpHostAdapter,
  NoHostAdapter,
  sampleOutcome,
  type UpiCheckAdapter,
} from "./adapter";
import { BANDS, bandOf, type Band, type CheckOutcome, type CheckUpiResult } from "./check-upi";
import "./styles.css";

// ---------------------------------------------------------------- state

type Screen = "pay" | "review" | "done";
type Connection = "connecting" | "live" | "none";

interface CheckState {
  upiId: string;
  status: "loading" | "done";
  outcome?: CheckOutcome;
}

const state = {
  screen: "pay" as Screen,
  upiId: "",
  amount: "",
  connection: "connecting" as Connection,
  check: null as CheckState | null,
  /** The person chose to review without a completed live check. */
  unchecked: false,
};

let adapter: UpiCheckAdapter = new NoHostAdapter("Still connecting to the MCP host.");
let app: App | null = null;
let checkSeq = 0;
let connecting: Promise<void> | null = null;
let handshakeDone = false;

const SAMPLE_IDS = [
  { id: "asha.rao@okdemo", note: "plain name" },
  { id: "refund.claim@unknown", note: "lure words" },
  { id: "r@demo", note: "badly formed" },
];

// The limits ScamShield documents for check_upi (README "Current limitations",
// scamshield_security_audit). Shown as the tool's known blind spots.
const NOT_CHECKED = [
  "Who owns this UPI ID, or the name a bank has for it",
  "Whether the account exists or is active",
  "Whether anyone has reported it: no fraud report database is connected",
];

// ---------------------------------------------------------------- helpers

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel);

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function sentenceCase(s: string): string {
  const lower = s.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function rupees(amount: string): string | null {
  if (!amount) return null;
  const n = Number(amount.replace(/,/g, ""));
  if (!Number.isFinite(n)) return null;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);
}

function initials(upiId: string): string {
  const name = upiId.split("@")[0] ?? "";
  const parts = name.split(/[._-]+/).filter(Boolean);
  const letters = (parts.length > 1 ? parts[0]![0]! + parts[1]![0]! : name.slice(0, 2)) || "?";
  return letters.toUpperCase();
}

const ICONS: Record<Band, string> = {
  low: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M8 14.5h8"/></svg>`,
  medium: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 7v6.2M12 16.6v.4"/></svg>`,
  high: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 22 20.5H2L12 3.2Z"/><path d="M12 9.5v5M12 17.4v.4"/></svg>`,
  critical: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.2 2.8h7.6l5.4 5.4v7.6l-5.4 5.4H8.2l-5.4-5.4V8.2z"/><path d="m9 9 6 6M15 9l-6 6"/></svg>`,
  unknown: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4M12 16.6v.4"/></svg>`,
};

const SHIELD = `<svg viewBox="0 0 32 32" aria-hidden="true"><path class="s" d="M16 3.5 6 7.4v7.4c0 6 4.2 10.6 10 12.4 5.8-1.8 10-6.4 10-12.4V7.4L16 3.5Z"/><path class="r" d="M12 11h8M12 14.5h8M13.5 11c3.6 0 3.6 7 0 7l5.5 5"/></svg>`;

// ---------------------------------------------------------------- shell

function renderShell() {
  // Render into #root, never over <body>: some hosts place the whole view
  // document (styles and font links included) inside their own body.
  let root = document.getElementById("root");
  if (!root) {
    root = document.createElement("div");
    root.id = "root";
    document.body.appendChild(root);
  }
  root.innerHTML = `
    <div class="app">
      <header class="bar">
        <div class="brand">${SHIELD}<span>ScamShield Pay</span><span class="demo-pill">Demo</span></div>
        <p class="conn" id="conn" role="status"></p>
      </header>
      <main id="screen"></main>
    </div>`;
  renderConnection();
}

function renderConnection() {
  const el = $("#conn");
  if (!el) return;
  const text =
    state.connection === "live" ? "Live check" : state.connection === "none" ? "Not connected" : "Connecting";
  el.className = `conn conn--${state.connection}`;
  el.innerHTML = `<span class="conn__dot" aria-hidden="true"></span>${text}`;
}

function go(screen: Screen, moveFocus = true) {
  state.screen = screen;
  if (screen === "pay") renderPay();
  else if (screen === "review") renderReview();
  else renderDone();
  // Not on first load: an embedded view must not pull focus from the host.
  if (moveFocus) {
    $("#screen h1")?.focus();
    window.scrollTo(0, 0);
  }
}

// ---------------------------------------------------------------- pay screen

function renderPay() {
  $("#screen")!.innerHTML = `
    <section class="screen" aria-labelledby="pay-title">
      <h1 id="pay-title" tabindex="-1">Pay to a UPI ID</h1>
      <p class="sim-note">Simulation. No money moves and no bank is contacted.</p>

      <form id="pay-form" class="form" novalidate>
        <div class="field">
          <label for="upi">UPI ID</label>
          <input id="upi" name="upi" type="text" inputmode="email" autocomplete="off" autocapitalize="none"
            spellcheck="false" placeholder="name@bank" maxlength="300" aria-describedby="upi-hint" value="${esc(state.upiId)}" />
          <p class="field__error" id="upi-err" hidden></p>
          <p class="hint" id="upi-hint">ScamShield reads the ID’s format and wording.</p>
        </div>

        <div class="field">
          <label for="amount">Amount <span class="muted">· optional</span></label>
          <div class="amount">
            <span aria-hidden="true">₹</span>
            <input id="amount" name="amount" type="text" inputmode="decimal" autocomplete="off"
              placeholder="0" maxlength="12" aria-describedby="amount-hint" value="${esc(state.amount)}" />
          </div>
          <p class="field__error" id="amount-err" hidden></p>
          <p class="hint" id="amount-hint">Shown on the simulated review only. It is not sent to ScamShield.</p>
        </div>

        <div class="samples" role="group" aria-labelledby="samples-label">
          <p id="samples-label" class="samples__label">Fictional IDs to try</p>
          <div class="samples__row">
            ${SAMPLE_IDS.map(
              (s) => `<button type="button" class="chip" data-sample="${esc(s.id)}">
                <span class="mono">${esc(s.id)}</span><span class="chip__note">${esc(s.note)}</span></button>`
            ).join("")}
          </div>
        </div>

        <button type="button" class="btn btn--primary btn--block" id="check-btn">
          <span class="btn__spin" aria-hidden="true"></span><span class="btn__label">Check with ScamShield</span>
        </button>
        <p class="form__status" id="status" role="status" aria-live="polite"></p>
      </form>

      <div id="result" class="result-slot"></div>
    </section>`;

  const form = $<HTMLFormElement>("#pay-form")!;
  const upi = $<HTMLInputElement>("#upi")!;
  const amount = $<HTMLInputElement>("#amount")!;

  // Hosts may sandbox the view without allow-forms, which blocks form
  // submission entirely, so the check is wired to the button and to Enter.
  form.addEventListener("submit", (e) => e.preventDefault());
  $<HTMLButtonElement>("#check-btn")!.addEventListener("click", () => void runCheck());
  for (const input of [upi, amount]) {
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        void runCheck();
      }
    });
  }
  upi.addEventListener("input", () => {
    state.upiId = upi.value;
    clearError("upi");
    if (state.check && state.check.upiId !== upi.value.trim()) {
      state.check = null;
      state.unchecked = false;
      renderResult();
      setStatus("The UPI ID changed. Check it again before you pay.");
    }
  });
  amount.addEventListener("input", () => {
    state.amount = amount.value;
    clearError("amount");
  });
  form.querySelectorAll<HTMLButtonElement>("[data-sample]").forEach((b) =>
    b.addEventListener("click", () => {
      upi.value = b.dataset.sample!;
      upi.dispatchEvent(new Event("input"));
      upi.focus();
    })
  );

  renderResult();
}

function setStatus(text: string) {
  const el = $("#status");
  if (el) el.textContent = text;
}

function showError(field: "upi" | "amount", message: string) {
  const input = $<HTMLInputElement>(`#${field}`)!;
  const err = $(`#${field}-err`)!;
  err.textContent = message;
  err.hidden = false;
  input.setAttribute("aria-invalid", "true");
  input.setAttribute("aria-describedby", `${field}-err ${field}-hint`);
}

function clearError(field: "upi" | "amount") {
  const input = $<HTMLInputElement>(`#${field}`);
  const err = $(`#${field}-err`);
  if (!input || !err || err.hidden) return;
  err.hidden = true;
  input.removeAttribute("aria-invalid");
  input.setAttribute("aria-describedby", `${field}-hint`);
}

function validate(): { upiId: string } | null {
  const upiId = state.upiId.trim();
  const amount = state.amount.trim().replace(/,/g, "");
  const errors: ["upi" | "amount", string][] = [];

  if (!upiId) errors.push(["upi", "Enter the UPI ID, like name@bank."]);
  else if (/\s/.test(upiId)) errors.push(["upi", "Remove the spaces from the UPI ID."]);
  else if (!upiId.includes("@")) errors.push(["upi", "A UPI ID has an @ in it, like name@bank."]);

  if (amount && (!/^\d{1,7}(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0)) {
    errors.push(["amount", "Enter the amount in rupees, like 250 or 250.50."]);
  }

  clearError("upi");
  clearError("amount");
  for (const [field, message] of errors) showError(field, message);
  if (errors.length) {
    $<HTMLInputElement>(`#${errors[0]![0]}`)!.focus();
    setStatus(errors.length === 1 ? "One field needs a fix." : `${errors.length} fields need a fix.`);
    return null;
  }
  return { upiId };
}

async function runCheck() {
  const valid = validate();
  if (!valid) return;
  const seq = ++checkSeq;
  state.unchecked = false;
  state.check = { upiId: valid.upiId, status: "loading" };
  setBusy(true);
  setStatus(`Checking ${valid.upiId} with ScamShield.`);
  renderResult();

  // A press during the host handshake waits for it; a press after a failed
  // handshake tries once more before reporting that ScamShield is unreachable.
  if (connecting) await connecting;
  else if (!adapter.live) await startConnect();
  const outcome = await adapter.check(valid.upiId);
  if (seq !== checkSeq || state.screen !== "pay") return;
  state.check = { upiId: valid.upiId, status: "done", outcome };
  setBusy(false);
  setStatus(statusFor(outcome));
  renderResult();
  $<HTMLElement>("#result-title")?.focus();
}

function statusFor(o: CheckOutcome): string {
  switch (o.kind) {
    case "result":
      return `Check finished: ${sentenceCase(o.data.verdict)}, ${o.data.riskScore} out of 100.`;
    case "no-result":
      return "ScamShield answered without a result.";
    case "tool-error":
      return "The check did not finish.";
    case "unavailable":
      return "ScamShield is not connected. No check ran.";
  }
}

function setBusy(busy: boolean) {
  const btn = $<HTMLButtonElement>("#check-btn");
  if (!btn) return;
  btn.classList.toggle("is-busy", busy);
  btn.setAttribute("aria-disabled", String(busy));
  btn.disabled = busy;
  btn.querySelector(".btn__label")!.textContent = busy ? "Checking" : checkLabel();
  $("#result")?.setAttribute("aria-busy", String(busy));
}

// ---------------------------------------------------------------- result

/** One filled button per view: once a score is on screen, its action leads. */
function hasScore(): boolean {
  const o = state.check?.status === "done" ? state.check.outcome : undefined;
  return o?.kind === "result" && o.source === "live";
}

function checkLabel(): string {
  return hasScore() ? "Check again" : "Check with ScamShield";
}

function syncCheckButton() {
  const btn = $<HTMLButtonElement>("#check-btn");
  if (!btn || btn.disabled) return;
  btn.classList.toggle("btn--primary", !hasScore());
  btn.classList.toggle("btn--secondary", hasScore());
  btn.querySelector(".btn__label")!.textContent = checkLabel();
}

function renderResult() {
  const slot = $("#result");
  if (!slot) return;
  const c = state.check;
  syncCheckButton();

  if (!c) {
    slot.innerHTML = "";
    return;
  }
  if (c.status === "loading") {
    slot.innerHTML = `
      <div class="panel panel--loading">
        <p class="panel__lead">Asking ScamShield about <span class="mono">${esc(c.upiId)}</span></p>
        <div class="skel"><span></span><span></span><span></span></div>
      </div>`;
    return;
  }

  const o = c.outcome!;
  if (o.kind === "result") slot.innerHTML = verdictCard(o.data, o.source, o.ms, o.raw, c.upiId);
  else if (o.kind === "unavailable") slot.innerHTML = unavailablePanel(o.message);
  else slot.innerHTML = problemPanel(o.kind, o.message, o.raw);

  bindResultActions();
}

function meter(score: number, band: Band): string {
  const label = `Score ${score} on a 0 to 100 scale. ${BANDS.map((b) => `${b.label} ${b.from} to ${b.to}`).join(", ")}.`;
  return `
    <div class="meter" role="img" aria-label="${esc(label)}">
      <div class="meter__track">
        ${BANDS.map(
          (b) =>
            `<span class="meter__seg seg--${b.band}${b.band === band ? " is-on" : ""}" style="flex:${b.to - b.from + 1}"></span>`
        ).join("")}
        <span class="meter__mark" style="--at:${Math.min(100, Math.max(0, score))}%"></span>
      </div>
      <div class="meter__legend" aria-hidden="true">
        ${BANDS.map((b) => `<span style="flex:${b.to - b.from + 1}">${b.label}<em class="mono">${b.from}</em></span>`).join("")}
      </div>
    </div>`;
}

function verdictCard(d: CheckUpiResult, source: "live" | "sample", ms: number, raw: unknown, asked: string): string {
  const band = bandOf(d.verdict);
  const sample = source === "sample";

  const format =
    d.formatValid === true
      ? `<p><strong>Valid UPI ID format.</strong> A valid format does not prove who owns this ID or that it is safe to pay.</p>`
      : d.formatValid === false
      ? `<p><strong>Not a valid UPI ID format.</strong> A payment app would not accept this ID as written. The risk level above is ScamShield’s score for the text, not a sign it is safe.</p>`
      : `<p>check_upi did not say whether the format is valid.</p>`;

  const evidence = d.evidence.length
    ? `<ul class="evidence">${d.evidence.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>`
    : `<p>No warning signs matched ScamShield’s UPI rules. That does not make the ID safe.</p>`;

  const actions = sample
    ? `<button type="button" class="btn btn--secondary btn--block" data-act="back-to-form">Back to the form</button>`
    : d.formatValid === false
    ? `<button type="button" class="btn btn--primary btn--block" data-act="edit">Edit the UPI ID</button>`
    : band === "high" || band === "critical"
    ? `<button type="button" class="btn btn--primary btn--block" data-act="cancel">Cancel payment</button>
       <button type="button" class="btn btn--secondary btn--block" data-act="review">Review anyway</button>`
    : `<button type="button" class="btn btn--primary btn--block" data-act="review">Review payment</button>
       <button type="button" class="btn btn--secondary btn--block" data-act="another">Check another ID</button>`;

  return `
    <article class="verdict band--${band}" aria-labelledby="result-title">
      ${
        sample
          ? `<div class="sample-flag" role="note"><strong>Sample response.</strong>
             It was captured earlier for the fictional ID <span class="mono">${esc(d.upiId)}</span>.
             It is a stored example, so it does not describe <span class="mono">${esc(asked)}</span>.</div>`
          : ""
      }
      <header class="verdict__head">
        <span class="verdict__icon">${ICONS[band]}</span>
        <div class="verdict__title">
          <p class="eyebrow">${sample ? "Sample" : "ScamShield"} risk level</p>
          <h2 id="result-title" tabindex="-1">${esc(sentenceCase(d.verdict))}</h2>
        </div>
        <p class="score"><span class="score__num">${d.riskScore}</span><span class="score__of">/100</span></p>
      </header>
      <p class="payee-line">For <span class="mono">${esc(d.upiId || asked)}</span></p>
      ${
        d.formatValid === false
          ? `<p class="format-alert" role="note"><strong>Not a valid UPI ID format.</strong> Read the risk level with that in mind.</p>`
          : ""
      }
      ${meter(d.riskScore, band)}
      <p class="advisory">An advisory score from ScamShield’s rules. It estimates nothing about the chance that this ID is a scam.</p>

      <section class="block">
        <h3>What ScamShield found</h3>
        ${evidence}
      </section>
      <section class="block">
        <h3>Format</h3>
        ${format}
      </section>
      <section class="block">
        <h3>Not checked</h3>
        <ul class="unknowns">${NOT_CHECKED.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>
        ${d.disclaimer ? `<p class="from">ScamShield says: “${esc(d.disclaimer)}”</p>` : ""}
      </section>

      <p class="source">${
        sample
          ? "Sample captured from check_upi · not live"
          : `Live result · ${CHECK_TOOL} via your MCP host · ${ms} ms`
      }</p>
      <details class="raw">
        <summary>Response from ${CHECK_TOOL}</summary>
        <pre>${esc(JSON.stringify(raw, null, 2))}</pre>
      </details>
    </article>
    <div class="actions">${actions}</div>`;
}

function unavailablePanel(message: string): string {
  return `
    <div class="panel panel--off" role="alert">
      <h2 id="result-title" tabindex="-1">ScamShield is not connected</h2>
      <p>${esc(message)}</p>
      <p><strong>No check has run</strong> for this UPI ID, so there is no score to show. Press Check with ScamShield to try again.</p>
      <p class="hint">Open this view from an MCP Apps host (for example MCP Inspector) by calling <span class="mono">open_upi_payment_demo</span>.</p>
    </div>
    <div class="actions">
      ${adapter.live ? "" : `<button type="button" class="btn btn--secondary btn--block" data-act="sample">Show a sample response</button>`}
      <button type="button" class="link" data-act="skip">Review without a check</button>
    </div>`;
}

function problemPanel(kind: "no-result" | "tool-error", message: string, raw: unknown): string {
  const title = kind === "tool-error" ? "The check did not finish" : "ScamShield sent no result";
  return `
    <div class="panel panel--off" role="alert">
      <h2 id="result-title" tabindex="-1">${title}</h2>
      <p>${esc(message)}</p>
      <p><strong>No score is shown</strong> because none came back. Press Check with ScamShield to try again.</p>
      ${raw ? `<details class="raw"><summary>Response from ${CHECK_TOOL}</summary><pre>${esc(JSON.stringify(raw, null, 2))}</pre></details>` : ""}
    </div>
    <div class="actions">
      <button type="button" class="link" data-act="skip">Review without a check</button>
    </div>`;
}

function bindResultActions() {
  document.querySelectorAll<HTMLButtonElement>("#result [data-act]").forEach((b) =>
    b.addEventListener("click", () => {
      const act = b.dataset.act;
      const upi = $<HTMLInputElement>("#upi")!;
      if (act === "review") go("review");
      else if (act === "skip") {
        state.unchecked = true;
        go("review");
      } else if (act === "sample") showSample();
      else if (act === "edit" || act === "back-to-form") {
        if (act === "back-to-form") {
          state.check = null;
          renderResult();
        }
        upi.focus();
        upi.select();
      } else if (act === "another") {
        resetForm(false);
      } else if (act === "cancel") {
        resetForm(true);
        setStatus("Payment cancelled. Nothing was sent.");
      }
    })
  );
}

function resetForm(clearAmount: boolean) {
  state.upiId = "";
  if (clearAmount) state.amount = "";
  state.check = null;
  state.unchecked = false;
  const upi = $<HTMLInputElement>("#upi")!;
  upi.value = "";
  if (clearAmount) $<HTMLInputElement>("#amount")!.value = "";
  renderResult();
  upi.focus();
}

function showSample() {
  const id = state.check?.upiId ?? state.upiId.trim();
  state.check = { upiId: id, status: "done", outcome: sampleOutcome() };
  setStatus("Showing a sample response. This is not a live check.");
  renderResult();
  $<HTMLElement>("#result-title")?.focus();
}

function startConnect(): Promise<void> {
  connecting = connect().finally(() => {
    connecting = null;
  });
  return connecting;
}

// ---------------------------------------------------------------- review and done

function checkSummary(): { html: string; band: Band | "none" } {
  const o = state.check?.outcome;
  if (state.unchecked || !o || o.kind !== "result" || o.source !== "live") {
    return { html: `<span class="tag tag--none">Not checked</span>`, band: "none" };
  }
  const band = bandOf(o.data.verdict);
  return {
    html: `<span class="tag band--${band}"><span class="tag__icon">${ICONS[band]}</span>${esc(sentenceCase(o.data.verdict))} · ${o.data.riskScore}/100</span>`,
    band,
  };
}

function rows(includeTo = true): string {
  const amount = rupees(state.amount.trim());
  const check = checkSummary();
  return `
    <dl class="rows">
      ${includeTo ? `<div><dt>To</dt><dd class="mono">${esc(state.check?.upiId ?? state.upiId.trim())}</dd></div>` : ""}
      <div><dt>Amount</dt><dd>${amount ? esc(amount) : `<span class="muted">Not entered</span>`}</dd></div>
      <div><dt>ScamShield check</dt><dd>${check.html}</dd></div>
      <div><dt>From</dt><dd>Demo account <span class="muted">· not a real account</span></dd></div>
    </dl>`;
}

function simBanner(text: string): string {
  return `<div class="sim-banner" role="note">
    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h4"/><path d="m4 4 16 16"/></svg>
    <p>${text}</p></div>`;
}

function renderReview() {
  const upiId = state.check?.upiId ?? state.upiId.trim();
  const check = checkSummary();
  const o = state.check?.outcome;
  const warn =
    check.band === "high" || check.band === "critical"
      ? `<div class="warn" role="alert">ScamShield rated this ID <strong>${esc(sentenceCase((o as Extract<CheckOutcome, { kind: "result" }>).data.verdict))}</strong>. Verify the person through a channel you already trust before paying.</div>`
      : check.band === "none"
      ? `<div class="warn warn--quiet" role="note">ScamShield did not check this ID. Nothing on this screen says it is safe.</div>`
      : "";

  $("#screen")!.innerHTML = `
    <section class="screen" aria-labelledby="review-title">
      ${simBanner("<strong>Simulated payment.</strong> No money will move.")}
      <h1 id="review-title" tabindex="-1">Review payment</h1>
      <div class="payee">
        <span class="avatar" aria-hidden="true">${esc(initials(upiId))}</span>
        <div><p class="payee__label">Paying</p><p class="mono payee__id">${esc(upiId)}</p></div>
      </div>
      ${rows(false)}
      ${warn}
      <p class="pin-note">A real UPI app asks for your UPI PIN at this step. This demo never asks for a PIN, an OTP or a password.</p>
      <div class="actions">
        <button type="button" class="btn btn--primary btn--block" id="simulate">Simulate payment</button>
        <button type="button" class="btn btn--secondary btn--block" id="back">Back</button>
      </div>
    </section>`;

  $("#simulate")!.addEventListener("click", () => go("done"));
  $("#back")!.addEventListener("click", () => {
    go("pay");
  });
}

function renderDone() {
  $("#screen")!.innerHTML = `
    <section class="screen screen--done" aria-labelledby="done-title">
      ${simBanner("<strong>Simulation only.</strong> No money moved.")}
      <div class="done-mark" aria-hidden="true">
        <svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21"/><path d="m15 24.5 6 6 12-13"/></svg>
      </div>
      <h1 id="done-title" tabindex="-1">Simulated payment complete</h1>
      <p class="done-lead">Nothing was sent to a bank, a payment app or the recipient.</p>
      ${rows()}
      <div class="actions">
        <button type="button" class="btn btn--primary btn--block" id="again">Start a new demo</button>
      </div>
    </section>`;
  $("#again")!.addEventListener("click", () => {
    state.upiId = "";
    state.amount = "";
    state.check = null;
    state.unchecked = false;
    go("pay");
  });
}

// ---------------------------------------------------------------- host connection

function applyHostContext(ctx: ReturnType<App["getHostContext"]>) {
  if (!ctx) return;
  if (ctx.theme) document.documentElement.dataset.theme = ctx.theme;
  if (ctx.safeAreaInsets) {
    const { top, right, bottom, left } = ctx.safeAreaInsets;
    document.body.style.padding = `${top}px ${right}px ${bottom}px ${left}px`;
  }
}

function prefill(args: Record<string, unknown> | undefined) {
  if (!args || state.screen !== "pay") return;
  const upiId = typeof args.upiId === "string" ? args.upiId.trim() : "";
  const amount = typeof args.amount === "string" ? args.amount.trim() : "";
  const upi = $<HTMLInputElement>("#upi");
  const amt = $<HTMLInputElement>("#amount");
  // Prefill only empty fields, and never start a check on the person's behalf.
  if (upiId && upi && !upi.value) {
    upi.value = upiId;
    state.upiId = upiId;
  }
  if (amount && amt && !amt.value) {
    amt.value = amount;
    state.amount = amount;
  }
}

async function connect() {
  state.connection = "connecting";
  renderConnection();

  if (window.parent === window) {
    adapter = new NoHostAdapter("This view is open on its own, outside an MCP Apps host, so it cannot reach ScamShield.");
    state.connection = "none";
    renderConnection();
    return;
  }

  if (!app) {
    app = new App({ name: "ScamShield UPI payment demo", version: "1.0.0" }, {}, { autoResize: true });
    app.ontoolinput = (p) => prefill(p.arguments as Record<string, unknown> | undefined);
    app.ontoolresult = (p) => {
      const sc = p.structuredContent as { prefill?: Record<string, unknown> } | undefined;
      prefill(sc?.prefill);
    };
    app.onhostcontextchanged = (ctx) => applyHostContext(ctx);
    app.onteardown = async () => ({});
  }

  try {
    if (!handshakeDone) {
      await Promise.race([
        app.connect(),
        new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 6000)),
      ]);
      handshakeDone = true;
    }
    applyHostContext(app.getHostContext());
    adapter = new McpHostAdapter(app);
    state.connection = app.getHostCapabilities()?.serverTools ? "live" : "none";
    if (state.connection === "none") {
      adapter = new NoHostAdapter("This host shows the view but does not let it call server tools, so check_upi cannot run here.");
    }
  } catch {
    adapter = new NoHostAdapter("The MCP host did not answer, so this view cannot reach ScamShield.");
    state.connection = "none";
  }
  renderConnection();
}

renderShell();
go("pay", false);
void startConnect();
