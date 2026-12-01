import { Component, type ErrorInfo, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";

interface Props { children: ReactNode }
interface State { message: string }

/**
 * Installed on a home screen there is no address bar to reload from, so an
 * unhandled render error would leave a blank screen and no way out.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { message: "" };

  static getDerivedStateFromError(error: unknown): State {
    return { message: error instanceof Error ? error.message : "Something went wrong." };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Sentinel stopped:", error, info.componentStack);
  }

  render() {
    if (!this.state.message) return this.props.children;

    return (
      <div className="min-h-dvh bg-ground text-ink grid place-items-center p-6">
        <div className="card p-6 max-w-sm w-full text-center">
          <div className="icon-tile bg-surface mx-auto"><TriangleAlert size={20} className="text-risk-crit" /></div>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em] mt-4">Sentinel stopped</h1>
          <p className="text-[14px] text-muted mt-2 leading-snug">
            Something went wrong on this screen. Your checks are not affected, and nothing was sent anywhere.
          </p>
          <p className="text-[12px] text-faint font-mono mt-3 break-words">{this.state.message}</p>
          <button onClick={() => { location.hash = ""; location.reload(); }} className="btn btn-primary mt-5">
            Restart Sentinel
          </button>
        </div>
      </div>
    );
  }
}
