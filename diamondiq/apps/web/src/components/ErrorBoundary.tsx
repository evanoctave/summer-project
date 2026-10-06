import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/** Catches render-time crashes so one bad component doesn't blank the app. */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Basevolytics] render error', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="max-w-xl mx-auto px-5 py-24 text-center animate-rise">
        <div className="w-14 h-14 rounded-full bg-cold-bg border border-cold-DEFAULT/20 flex items-center justify-center mx-auto mb-5">
          <AlertTriangle size={22} className="text-cold-DEFAULT" strokeWidth={2} />
        </div>
        <h1 className="font-display text-3xl font-extrabold uppercase text-ink mb-2">Something broke</h1>
        <p className="text-sm text-ink-secondary mb-6">{this.state.error.message}</p>
        <button onClick={() => window.location.reload()} className="btn-primary">
          <RefreshCw size={14} strokeWidth={2.2} />
          Reload
        </button>
      </div>
    );
  }
}
