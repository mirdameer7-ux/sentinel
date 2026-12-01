import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { motion } from "motion/react";

interface Props {
  title: string;
  icon: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: string;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Bottom sheet on phones, centred dialog on wider screens. Escape or the phone's back button closes it. */
export default function Sheet({ title, icon, onClose, children, footer }: Props) {
  const panel = useRef<HTMLDivElement>(null);

  // onClose is rebuilt on each render of the owner, so it is read through a ref:
  // the effect below must run once per sheet, not once per render.
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  // Hold the page still behind the sheet, and keep the keyboard inside it.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    panel.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { close.current(); return; }
      if (e.key !== "Tab" || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  const id = `sheet-${title.toLowerCase().replace(/\W+/g, "-")}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/35 backdrop-blur-[3px] flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md bg-ground border border-line rounded-t-2xl sm:rounded-xl p-6 pb-[max(24px,env(safe-area-inset-bottom))] max-h-[92dvh] overflow-y-auto overscroll-contain shadow-[0_-12px_48px_rgba(20,33,61,.18)]"
      >
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-surface-2 sm:hidden" />
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div className="icon-tile bg-surface">{icon}</div>
            <h2 id={id} className="text-[19px] font-semibold tracking-[-0.02em]">{title}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="lift w-10 h-10 grid place-items-center rounded-lg border border-line"
          >
            <X size={18} />
          </button>
        </div>
        {children}
        {footer && <p className="text-center eyebrow !text-faint mt-6">{footer}</p>}
      </motion.div>
    </div>
  );
}
