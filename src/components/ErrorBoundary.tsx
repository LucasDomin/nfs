import { Component, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

type Props = { children: ReactNode };
type State = { hasError: boolean; message?: string };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-screen flex items-center justify-center px-6"
          style={{ backgroundColor: 'var(--color-bg)' }}
        >
          <div
            className="max-w-md w-full p-8 rounded-2xl border text-center"
            style={{
              backgroundColor: 'var(--color-surface)',
              borderColor: 'var(--color-border)',
            }}
          >
            <div
              className="w-14 h-14 mx-auto mb-5 rounded-2xl flex items-center justify-center"
              style={{
                backgroundColor: 'rgba(245,158,11,0.1)',
                color: '#fbbf24',
              }}
            >
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-semibold mb-1.5">A aplicação encontrou um erro</h1>
            <p className="text-[13.5px] mb-6" style={{ color: 'var(--color-text-muted)' }}>
              {this.state.message || 'A interface foi protegida contra falha em branco.'}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-colors"
              style={{
                backgroundColor: 'var(--color-accent)',
                color: '#0a0d12',
              }}
            >
              <RefreshCw className="w-4 h-4" />
              Recarregar
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
