import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { ScanLine, Camera, Upload } from "lucide-react";
import Sheet from "../components/Sheet";
import { isSecure } from "../lib/clipboard";
import { parseUpiQr } from "../lib/upi";

interface Props {
  onClose: () => void;
  /** Called with the payee UPI ID read from a upi://pay QR code. */
  onUpiId: (upiId: string) => void;
}

/** Reads a UPI payment QR (camera or image) and hands the payee's ID to the UPI check. */
export default function QrSheet({ onClose, onUpiId }: Props) {
  const scanner = useRef<Html5Qrcode | null>(null);
  const busy = useRef(false);
  const [error, setError] = useState("");
  const [scanning, setScanning] = useState(false);
  // The camera needs a secure context. Over a plain http:// address on the local
  // network the browser hides it entirely, so say that rather than fail on tap.
  const [cameraAllowed] = useState(() => isSecure());

  useEffect(() => {
    const instance = new Html5Qrcode("sentinel-qr");
    scanner.current = instance;
    return () => {
      void (async () => {
        try { if (instance.isScanning) await instance.stop(); instance.clear(); } catch { /* already stopped */ }
      })();
    };
  }, []);

  async function handle(text: string) {
    if (busy.current) return;
    busy.current = true;
    try {
      if (scanner.current?.isScanning) await scanner.current.stop();
      setScanning(false);
      const parsed = parseUpiQr(text);
      if (!parsed.ok) { setError(parsed.error); return; }
      onUpiId(parsed.upiId);
    } catch {
      setError("Could not read the QR code.");
    } finally {
      busy.current = false;
    }
  }

  async function startCamera() {
    setError("");
    if (!cameraAllowed) {
      setError("This browser only opens the camera over HTTPS. Upload a photo of the QR code instead.");
      return;
    }
    try {
      if (!scanner.current || scanner.current.isScanning) return;
      await scanner.current.start({ facingMode: "environment" }, { fps: 10, qrbox: 220 }, (t) => { void handle(t); }, () => {});
      setScanning(true);
    } catch {
      setError("The camera is not available. Upload a photo of the QR code instead.");
    }
  }

  async function scanFile(file: File) {
    setError("");
    try {
      if (!scanner.current) return;
      if (scanner.current.isScanning) await scanner.current.stop();
      setScanning(false);
      await handle(await scanner.current.scanFile(file, false));
    } catch {
      setError("No QR code found in that image.");
    }
  }

  return (
    <Sheet title="Scan a UPI QR" icon={<ScanLine size={18} className="text-ink" />} onClose={onClose} footer="Reads the payee's UPI ID, then checks it">
      <div className="relative tile overflow-hidden min-h-[240px]">
        <div id="sentinel-qr" className="w-full" />
        {!scanning && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <div className="w-44 h-44 rounded-lg border-2 border-dashed border-ink/25" />
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2.5 mt-4">
        <button onClick={() => void startCamera()} disabled={!cameraAllowed} className="btn btn-primary"><Camera size={18} /> Camera</button>
        <label className="btn btn-secondary cursor-pointer">
          <Upload size={18} /> Photo
          <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void scanFile(f); }} />
        </label>
      </div>
      {!cameraAllowed && !error && (
        <p className="text-[13px] text-muted mt-3 leading-relaxed">
          The camera needs an HTTPS address, so it is off here. Upload a photo of the QR code and Sentinel reads it the same way.
        </p>
      )}
      {error && <p role="alert" className="text-risk-crit text-[14px] mt-4">{error}</p>}
    </Sheet>
  );
}
