import { useState, useEffect, useRef } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { X, Camera, Upload, ShieldCheck } from "lucide-react";
import { callMCPTool } from "../services/api";

interface Props {
  onClose: () => void;
}

export default function QRScanner({ onClose }: Props) {
  const scanner = useRef<Html5Qrcode | null>(null);
  const busy = useRef(false);
  const [upiId, setUpiId] = useState("");
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const instance = new Html5Qrcode("qr-reader");
    scanner.current = instance;

    return () => {
      async function cleanup() {
        try {
          if (instance.isScanning) await instance.stop();
          instance.clear();
        } catch {}
      }
      void cleanup();
    };
  }, []);

  async function processQR(text: string) {
    if (busy.current) return;
    busy.current = true;

    setError("");
    setResult(null);
    setUpiId("");
    setLoading(true);

    try {
      if (scanner.current?.isScanning) {
        await scanner.current.stop();
      }

      const url = new URL(text);

      if (url.protocol !== "upi:" || url.hostname !== "pay") {
        throw new Error("This is not a supported UPI payment QR.");
      }

      const id = url.searchParams.get("pa");

      if (!id || !/^[\w.-]+@[\w.-]+$/.test(id)) {
        throw new Error("Invalid UPI ID in QR code.");
      }

      setUpiId(id);

      const output = await callMCPTool("before_you_pay", {
        upiId: id
      });

      setResult(output);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "QR assessment failed."
      );
    } finally {
      setLoading(false);
      busy.current = false;
    }
  }

  async function startCamera() {
    setError("");

    try {
      if (!scanner.current || scanner.current.isScanning) return;

      await scanner.current.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: 220 },
        (text) => { void processQR(text); },
        () => {}
      );
    } catch {
      setError("Camera unavailable. Try uploading a QR image.");
    }
  }

  async function scanImage(file: File) {
    setError("");

    try {
      if (!scanner.current) return;

      if (scanner.current.isScanning) {
        await scanner.current.stop();
      }

      const text = await scanner.current.scanFile(file, true);
      await processQR(text);
    } catch {
      setError("Unable to read QR code from this image.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80
      backdrop-blur-sm flex items-center justify-center p-4">

      <div className="w-full max-w-md bg-[#11161e]
        rounded-3xl border border-white/10 p-6
        max-h-[90vh] overflow-y-auto">

        <div className="flex justify-between items-center mb-5">
          <h2 className="text-xl font-bold">Secure QR Scanner</h2>
          <button onClick={onClose}><X /></button>
        </div>

        <div id="qr-reader"
          className="rounded-xl overflow-hidden bg-black/30" />

        <button
          onClick={startCamera}
          disabled={loading}
          className="w-full bg-emerald-400 text-black
            font-bold rounded-xl py-3 mt-4 flex
            items-center justify-center gap-2">
          <Camera size={18} /> Open Camera
        </button>

        <label className="w-full border border-white/10
          rounded-xl py-3 mt-3 flex items-center
          justify-center gap-2 cursor-pointer">

          <Upload size={18} /> Upload QR Image

          <input
            type="file"
            accept="image/*"
            className="hidden"
            disabled={loading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void scanImage(file);
            }}
          />
        </label>

        {loading && (
          <p className="text-emerald-400 mt-4">
            Analyzing QR payment risk...
          </p>
        )}

        {error && (
          <p className="text-red-400 mt-4">{error}</p>
        )}

        {upiId && (
          <div className="bg-black/30 rounded-xl p-4 mt-4">
            <p className="text-xs text-slate-400">DETECTED UPI ID</p>
            <p className="font-bold break-all">{upiId}</p>
          </div>
        )}

        {result && (
          <div className={`rounded-xl p-4 mt-4 border ${
            result.overallRiskScore >= 30
              ? "border-red-500/30 bg-red-500/10"
              : "border-emerald-500/30 bg-emerald-500/10"
          }`}>
            <ShieldCheck size={24} />

            <p className="text-3xl font-bold mt-2">
              {result.overallRiskScore ?? "N/A"}/100
            </p>

            <p className="font-semibold">
              {result.overallVerdict}
            </p>

            <p className="text-sm text-slate-400 mt-2">
              {result.overallRiskScore >= 30
                ? "Elevated risk. Do not proceed without verification."
                : "Verify the recipient independently before paying."}
            </p>
          </div>
        )}

        <p className="text-xs text-slate-500 text-center mt-5">
          Preliminary UPI assessment. No real money transferred.
        </p>
      </div>
    </div>
  );
}