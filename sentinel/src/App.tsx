import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { House, ScanSearch, ShieldCheck, LifeBuoy, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import HomeScreen from "./screens/HomeScreen";
import CheckScreen, { type CheckType } from "./screens/CheckScreen";
import PayScreen from "./screens/PayScreen";
import HelpScreen from "./screens/HelpScreen";
import FamilyScreen from "./screens/FamilyScreen";
import SettingsSheet from "./screens/SettingsSheet";
import HistorySheet from "./screens/HistorySheet";
import { useHealth } from "./lib/useHealth";
import { useOnline } from "./lib/useOnline";
import OfflineBanner from "./components/OfflineBanner";
import { loadActivity, newActivity, saveActivity, type Activity } from "./lib/history";

// The QR reader is large; load it only when someone opens the scanner.
const QrSheet = lazy(() => import("./screens/QrSheet"));

type Tab = "home" | "check" | "pay" | "help" | "family";
const TABS: { id: Tab; label: string; icon: typeof House }[] = [
  { id: "home", label: "Home", icon: House },
  { id: "check", label: "Check", icon: ScanSearch },
  { id: "pay", label: "Pay safe", icon: ShieldCheck },
  { id: "help", label: "Help", icon: LifeBuoy },
  { id: "family", label: "Family", icon: Users },
];

const tabFromHash = (): Tab => {
  const t = location.hash.replace(/^#\/?/, "") as Tab;
  return TABS.some((x) => x.id === t) ? t : "home";
};

interface InstallEvent extends Event { prompt: () => Promise<void>; }

export default function App() {
  const [tab, setTab] = useState<Tab>(tabFromHash);
  const [checkType, setCheckType] = useState<CheckType>("message");
  const [qrPreset, setQrPreset] = useState<string | undefined>();
  const [sheet, setSheet] = useState<null | "settings" | "history" | "qr">(null);
  const [apiVersion, setApiVersion] = useState(0);
  const [activity, setActivity] = useState<Activity[]>(() => loadActivity());
  const [installPrompt, setInstallPrompt] = useState<InstallEvent | null>(null);
  const { state: health, recheck } = useHealth(apiVersion);
  const online = useOnline();

  // Tabs live in the URL hash, so the phone's back button moves between them.
  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const go = useCallback((t: Tab) => {
    if (tabFromHash() !== t) location.hash = t === "home" ? "" : `/${t}`;
    setTab(t);
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setInstallPrompt(e as InstallEvent); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  const record = useCallback((a: Omit<Activity, "id" | "at">) => {
    setActivity((prev) => {
      const next = [newActivity(a), ...prev].slice(0, 30);
      saveActivity(next);
      return next;
    });
  }, []);

  // The phone's back button should close an open sheet rather than leave the screen
  // behind it. Opening one pushes an entry; every way of closing pops that same entry,
  // so back, the X, Escape and a tap outside all take exactly one step.
  const openSheet = useCallback((s: "settings" | "history" | "qr") => {
    history.pushState({ sentinelSheet: true }, "");
    setSheet(s);
  }, []);

  const closeSheet = useCallback(() => {
    if (window.history.state?.sentinelSheet) history.back();
    else setSheet(null);
  }, []);

  useEffect(() => {
    const onPop = () => setSheet(null);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const openCheck = (t: CheckType) => { setCheckType(t); setQrPreset(undefined); go("check"); };
  const openSettings = () => openSheet("settings");

  return (
    <div className="min-h-dvh bg-ground text-ink">
      <main className="max-w-md mx-auto px-5 safe-top pb-[calc(96px+env(safe-area-inset-bottom))]">
        {!online && <OfflineBanner />}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            {tab === "home" && (
              <HomeScreen
                health={health}
                recheck={recheck}
                activity={activity}
                onCheck={openCheck}
                onScan={() => openSheet("qr")}
                onPay={() => go("pay")}
                onHelp={() => go("help")}
                onHistory={() => openSheet("history")}
                onSettings={openSettings}
              />
            )}
            {tab === "check" && (
              <CheckScreen key={qrPreset ?? "check"} type={checkType} onType={setCheckType} preset={qrPreset} onRecord={record} onScan={() => openSheet("qr")} onSettings={openSettings} />
            )}
            {tab === "pay" && <PayScreen onRecord={record} onSettings={openSettings} />}
            {tab === "help" && <HelpScreen onRecord={record} onSettings={openSettings} />}
            {tab === "family" && <FamilyScreen onRecord={record} onSettings={openSettings} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-40 bg-ground/92 backdrop-blur-xl border-t border-line safe-bottom" aria-label="Sections">
        <div className="max-w-md mx-auto grid grid-cols-5">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                onClick={() => go(id)}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center gap-1 pt-3 pb-2 tap ${active ? "text-ink" : "text-faint hover:text-ink transition-colors"}`}
              >
                {active && <motion.span layoutId="tab-bar" className="absolute top-0 h-[2px] w-8 bg-ink rounded-full" transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }} />}
                <Icon size={21} strokeWidth={active ? 2.2 : 1.8} />
                <span className="text-[11px] font-medium">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {sheet === "settings" && <SettingsSheet onClose={closeSheet} onApiChanged={() => setApiVersion((v) => v + 1)} installPrompt={installPrompt} />}
      {sheet === "history" && <HistorySheet items={activity} onClose={closeSheet} onClear={() => { setActivity([]); saveActivity([]); }} />}
      {sheet === "qr" && (
        <Suspense fallback={null}>
        <QrSheet
          onClose={closeSheet}
          onUpiId={(id) => { closeSheet(); setCheckType("upi"); setQrPreset(id); go("check"); }}
        />
        </Suspense>
      )}
    </div>
  );
}
