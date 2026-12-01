
import PaymentModal from "./components/PaymentModal";
import QRScanner from "./components/QRScanner";
import { useState } from "react";
import {
  ShieldCheck, ShieldAlert, ScanLine,
  Send, Wallet, Users, Siren, History,
  Bell, ArrowUpRight, Lock, Home,
  ChevronRight, LoaderCircle
} from "lucide-react";
import { motion } from "motion/react";

const API = "http://127.0.0.1:3001";

export default function App() {
  const [showPayment, setShowPayment] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [balance, setBalance] = useState(25000);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function analyzeMessage() {
    if (!message.trim()) return;

    setLoading(true);
    setResult(null);
    setError("");

    try {
      const response = await fetch(
        `${API}/api/tools/analyze_message`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ message })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error("Analysis failed");
      }

      const output = JSON.parse(
        data.result.content[0].text
      );

      if (output.error) {
        throw new Error(output.error);
      }

      setResult(output);
    } catch {
      setError(
        "Unable to analyze. Check the ScamShield API server."
      );
    } finally {
      setLoading(false);
    }
  }

  const score = result?.riskScore ?? 0;
  const injection =
    result?.security?.promptInjectionDetected;

  const riskColor =
    injection || score >= 60
      ? "#ff5252"
      : score >= 30
      ? "#fbbf24"
      : "#00e59b";

  const actions = [
    { icon: Send, label: "Send Money" },
    { icon: ScanLine, label: "Scan QR" },
    { icon: Wallet, label: "UPI ID" },
    { icon: History, label: "History" }
  ];

  return (
    <main className="min-h-screen bg-[#080b10] text-white">
      <div className="max-w-md mx-auto px-5 pt-7 pb-28">

        {/* Header */}
        <header className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-400/10 p-3 rounded-2xl">
              <ShieldCheck className="text-emerald-400" />
            </div>
            <div>
              <h1 className="font-bold text-xl">
                ScamShield<span className="text-emerald-400"> Pay</span>
              </h1>
              <p className="text-xs text-slate-500">
                Think before you pay.
              </p>
            </div>
          </div>
          <Bell className="text-slate-400" size={21} />
        </header>

        {/* Wallet card */}
        <motion.section
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl
          bg-gradient-to-br from-[#123c30] to-[#101a20]
          border border-emerald-400/20 p-6"
        >
          <div className="absolute -right-10 -top-10
          w-48 h-48 bg-emerald-400/10 rounded-full blur-3xl" />

          <div className="flex justify-between items-center">
            <p className="text-sm text-emerald-200">
              Demo wallet balance
            </p>
            <Lock size={16} className="text-emerald-400" />
          </div>

          <h2 className="text-4xl font-bold mt-3">
           ₹{balance.toLocaleString("en-IN", {
           minimumFractionDigits: 2,
          maximumFractionDigits: 2
          })}
          </h2>

          <div className="flex justify-between mt-8 text-xs">
            <span className="text-slate-400">
              SIMULATED WALLET
            </span>
            <span className="text-emerald-400 flex gap-1">
              <ShieldCheck size={14} /> Protection enabled
            </span>
          </div>
        </motion.section>

        {/* Quick actions */}
        <section className="grid grid-cols-4 gap-3 my-7">
          {actions.map(({ icon: Icon, label }) => (
            <div
  key={label}
  className="text-center cursor-pointer"
  onClick={() => {
                  if (label === "Send Money") setShowPayment(true);
                  if (label === "Scan QR") setShowScanner(true);
                }}
>
              <div className="bg-[#131820] border border-white/5
              rounded-2xl h-16 flex items-center justify-center">
                <Icon size={23} className="text-emerald-400" />
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                {label}
              </p>
            </div>
          ))}
        </section>

        {/* Fraud analysis */}
        <section className="bg-[#11161e] rounded-3xl
        border border-white/10 p-5">

          <div className="flex items-center gap-3 mb-4">
            <ShieldAlert className="text-emerald-400" />
            <div>
              <h2 className="font-semibold">
                Before You Pay
              </h2>
              <p className="text-xs text-slate-500">
                Hybrid AI fraud assessment
              </p>
            </div>
          </div>

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Paste a suspicious message here..."
            className="w-full bg-[#080b10] border border-white/10
            rounded-xl p-4 text-sm min-h-28 outline-none
            focus:border-emerald-400 resize-none"
          />

          <button
            onClick={analyzeMessage}
            disabled={loading || !message.trim()}
            className="w-full bg-emerald-400 text-black
            font-bold rounded-xl py-3 mt-3 flex items-center
            justify-center gap-2 disabled:opacity-40"
          >
            {loading ? (
              <>
                <LoaderCircle className="animate-spin" size={18} />
                Analyzing...
              </>
            ) : (
              <>
                <ShieldCheck size={18} />
                Analyze Risk
              </>
            )}
          </button>

          {error && (
            <p className="text-red-400 text-sm mt-3">
              {error}
            </p>
          )}

          {result && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 border-t border-white/10 pt-5"
            >
              <div
                className="w-32 h-32 rounded-full border-[6px]
                mx-auto flex flex-col items-center justify-center"
                style={{ borderColor: riskColor }}
              >
                <span
                  className="text-4xl font-bold"
                  style={{ color: riskColor }}
                >
                  {score}
                </span>
                <span className="text-xs text-slate-400">
                  OUT OF 100
                </span>
              </div>

              <h3
                className="text-center font-bold mt-3"
                style={{ color: riskColor }}
              >
                {injection
                  ? "SECURITY THREAT"
                  : result.verdict}
              </h3>

              {injection && (
                <p className="text-red-400 text-sm mt-3">
                  Prompt injection detected. AI analysis restricted.
                </p>
              )}

              <div className="grid grid-cols-2 gap-3 mt-5">
                <div className="bg-black/30 rounded-xl p-3">
                  <p className="text-xs text-slate-400">
                    Rule score
                  </p>
                  <p className="text-xl font-bold">
                    {result.hybridAssessment?.ruleScore ?? score}
                  </p>
                </div>

                <div className="bg-black/30 rounded-xl p-3">
                  <p className="text-xs text-slate-400">
                    Gemini score
                  </p>
                  <p className="text-xl font-bold">
                    {result.hybridAssessment?.aiScore ?? "N/A"}
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-300 mt-4">
                {result.hybridAssessment?.explanation
                  ?? result.explanation}
              </p>

              <div className="bg-emerald-400/5 rounded-xl p-3 mt-4">
                <p className="text-xs text-emerald-400 font-bold">
                  RECOMMENDATION
                </p>
                <p className="text-sm mt-1">
                  {result.hybridAssessment?.recommendation
                    ?? result.recommendation}
                </p>
              </div>

              {!result.hybridAssessment?.aiAvailable && (
                <p className="text-amber-400 text-xs mt-3">
                  Limited analysis: rule-based fallback active.
                </p>
              )}

              <p className="text-xs text-slate-500 mt-3">
                Preliminary assessment. A low score does not
                guarantee safety.
              </p>
            </motion.div>
          )}
        </section>

        {/* Recovery */}
        <section className="mt-7">
          <h2 className="font-semibold mb-4">
            Protection Centre
          </h2>

          <div className="bg-red-500/5 border border-red-500/20
          rounded-2xl p-4 flex items-center gap-4">
            <Siren className="text-red-400" size={28} />
            <div className="flex-1">
              <h3 className="font-semibold">Golden Hour</h3>
              <p className="text-xs text-slate-400">
                Emergency fraud recovery
              </p>
            </div>
            <ArrowUpRight className="text-red-400" />
          </div>

          <div className="bg-[#11161e] border border-white/10
          rounded-2xl p-4 flex items-center gap-4 mt-3">
            <Users className="text-emerald-400" size={28} />
            <div className="flex-1">
              <h3 className="font-semibold">Family Guard</h3>
              <p className="text-xs text-slate-400">
                Protect your loved ones
              </p>
            </div>
            <ChevronRight className="text-slate-500" />
          </div>
        </section>

        <p className="text-center text-[10px] text-slate-600 mt-7">
          POWERED BY MCP · HYBRID AI · SCAMSHIELD
        </p>

        {/* Bottom navigation */}
        <nav className="fixed bottom-0 left-0 right-0
        bg-[#0d1117]/95 backdrop-blur-xl border-t border-white/10">
          <div className="max-w-md mx-auto flex
          justify-around py-4">
            {[
              { icon: Home, name: "Home" },
              { icon: ShieldCheck, name: "Protect" },
              { icon: ScanLine, name: "Scan" },
              { icon: Users, name: "Family" }
            ].map(({ icon: Icon, name }) => (
              <div key={name}
                onClick={() => { if (name === "Scan") setShowScanner(true); }}
                className={`flex flex-col items-center gap-1
                ${name === "Home"
                  ? "text-emerald-400"
                  : "text-slate-500"}`}
              >
                <Icon size={21} />
                <span className="text-[10px]">{name}</span>
              </div>
            ))}
          </div>
        </nav>
      </div>
      {showPayment && (
        <PaymentModal
          balance={balance}
          onClose={() => setShowPayment(false)}
          onPayment={(amount) => {
            setBalance((previous) => previous - amount);
          }}
        />
      )}
      {showScanner && (
        <QRScanner onClose={() => setShowScanner(false)} />
      )}
    </main>
  );
}