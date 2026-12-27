import { Component, type ErrorInfo, type ReactNode } from 'react';
import { captureError } from '../services/telemetry.ts';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error.',
    };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    captureError(error, { boundary: 'root' });
    console.error('[Loftin ErrorBoundary]', error, info.componentStack);
  }

  override render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#1C2029] p-6 text-center text-[#F3EFE6]">
        <div className="max-w-sm space-y-3 rounded-3xl border border-white/10 bg-[#252A36] p-6 shadow-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D96B43]">
            Loftin Recovery
          </p>
          <h1 className="text-lg font-semibold">Something hiccuped</h1>
          <p className="text-xs text-[#B8B4AE]">
            Your study logs, coins, and room layout are safely stored locally.
          </p>
          {this.state.message && (
            <p className="rounded-xl bg-black/25 px-3 py-2 font-mono text-[10px] text-[#B8B4AE]">
              {this.state.message}
            </p>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="h-9 cursor-pointer rounded-full bg-[#D96B43] px-5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
          >
            Reload Loftin
          </button>
        </div>
      </div>
    );
  }
}
