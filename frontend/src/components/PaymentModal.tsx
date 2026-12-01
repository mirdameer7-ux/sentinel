
import { useState } from "react";
import { X, ShieldCheck, ShieldAlert, Send, LoaderCircle } from "lucide-react";
import { callMCPTool } from "../services/api";

interface Props {
  balance: number;
  onClose: () => void;
  onPayment: (amount: number) => void;
}

export default function PaymentModal({
  balance,
  onClose,
  onPayment
}: Props) {
  const [upiId, setUpiId] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [paid, setPaid] = useState(false);

  function reset() {
    setResult(null);
    setError("");
  }

  async function checkPayment() {
    const value = Number(amount);

    if (!/^[\w.-]+@[\w.-]+$/.test(upiId.trim())) {
      setError("Enter a valid UPI ID.");
      return;
    }

    if (!Number.isFinite(value) || value <= 0 || value > balance) {
      setError("Invalid amount or insufficient balance.");
      return;
    }

    setLoading(true);
    setResult(null);
    setError("");

    try {
      const output = await callMCPTool("before_you_pay", {
        upiId: upiId.trim(),
        ...(message.trim() ? { message } : {})
      });

      setResult(output);
    } catch {
      setError("Risk assessment unavailable. Payment restricted.");
    } finally {
      setLoading(false);
    }
  }

  const score = result?.overallRiskScore;

  const injection =
    result?.checks?.message?.security?.promptInjectionDetected === true;

  const limited =
    !!message.trim() &&
    result?.checks?.message?.hybridAssessment?.aiAvailable !== true;

  const allowed =
    result !== null &&
    typeof score === "number" &&
    score >= 0 &&
    score < 30 &&
    !injection &&
    !limited;

  function confirmPayment() {
    const value = Number(amount);

    if (!allowed || paid || loading ||
        !Number.isFinite(value) ||
        value <= 0 || value > balance) return;

    setPaid(true);
    onPayment(value);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#11161e] border border-white/10 rounded-3xl p-6 max-h-[90vh] overflow-y-auto">

        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <Send className="text-emerald-400" />
            <h2 className="text-xl font-bold">Send Money</h2>
          </div>
          <button onClick={onClose}>
            <X className="text-slate-400" />
          </button>
        </div>

        {paid ? (
          <div className="text-center py-8">
            <ShieldCheck size={64} className="text-emerald-400 mx-auto" />
            <h2 className="text-2xl font-bold mt-4">
              Payment Simulated
            </h2>
            <p className="text-slate-400 mt-2">
              ₹{amount} to {upiId}
            </p>
            <p className="text-xs text-slate-500 mt-3">
              No real money was transferred.
            </p>
            <button
              onClick={onClose}
              className="w-full bg-emerald-400 text-black font-bold rounded-xl py-3 mt-6"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <p className="text-xs text-slate-400 mb-2">
              RECIPIENT UPI ID
            </p>

            <input
              value={upiId}
              disabled={loading}
              onChange={(e) => {
                setUpiId(e.target.value);
                reset();
              }}
              placeholder="example@upi"
              className="w-full bg-[#080b10] rounded-xl border border-white/10 p-4 outline-none focus:border-emerald-400"
            />

            <p className="text-xs text-slate-400 mt-5 mb-2">
              AMOUNT (₹)
            </p>

            <input
              type="number"
              min="1"
              step="0.01"
              value={amount}
              disabled={loading}
              onChange={(e) => {
                setAmount(e.target.value);
                reset();
              }}
              placeholder="0.00"
              className="w-full bg-[#080b10] rounded-xl border border-white/10 p-4 text-2xl outline-none"
            />

            <p className="text-xs text-slate-400 mt-5 mb-2">
              RELATED MESSAGE (OPTIONAL)
            </p>

            <textarea
              value={message}
              disabled={loading}
              onChange={(e) => {
                setMessage(e.target.value);
                reset();
              }}
              placeholder="Paste any message requesting payment..."
              className="w-full bg-[#080b10] rounded-xl border border-white/10 p-4 min-h-24 outline-none"
            />

            <button
              onClick={checkPayment}
              disabled={loading}
              className="w-full bg-emerald-400 text-black font-bold rounded-xl py-3 mt-4 flex justify-center items-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <LoaderCircle className="animate-spin" size={18} />
                  Checking Risk...
                </>
              ) : (
                <>
                  <ShieldCheck size={18} />
                  Check Before Paying
                </>
              )}
            </button>

            {error && (
              <p className="text-red-400 text-sm mt-3">
                {error}
              </p>
            )}

            {result && (
              <div className={`rounded-2xl p-5 mt-5 border ${
                allowed
                  ? "bg-emerald-500/10 border-emerald-500/30"
                  : "bg-red-500/10 border-red-500/30"
              }`}>
                <div className="flex items-center gap-3">
                  {allowed ? (
                    <ShieldCheck className="text-emerald-400" />
                  ) : (
                    <ShieldAlert className="text-red-400" />
                  )}

                  <h3 className="font-bold">
                    {injection
                      ? "Security Threat Detected"
                      : result.overallVerdict}
                  </h3>
                </div>

                <p className="text-4xl font-bold mt-4">
                  {score ?? "N/A"}
                  <span className="text-sm text-slate-400">/100</span>
                </p>

                <p className="text-sm mt-3">
                  {allowed
                    ? "Low preliminary risk. Verify recipient independently."
                    : "Payment restricted. Verify recipient before proceeding."}
                </p>

                {limited && (
                  <p className="text-amber-400 text-xs mt-2">
                    AI analysis unavailable.
                  </p>
                )}

                <button
                  disabled={!allowed}
                  onClick={confirmPayment}
                  className={`w-full rounded-xl py-3 mt-4 font-bold ${
                    allowed
                      ? "bg-emerald-400 text-black"
                      : "bg-red-500/20 text-red-400 cursor-not-allowed"
                  }`}
                >
                  {allowed
                    ? "Confirm Simulated Payment"
                    : "Payment Restricted"}
                </button>
              </div>
            )}

            <p className="text-center text-xs text-slate-500 mt-5">
              DEMO ONLY - NO REAL TRANSACTIONS
            </p>
          </>
        )}
      </div>
    </div>
  );
}
