import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Une erreur inattendue est survenue.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Erreur attrapée par ErrorBoundary:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F6F7F8] p-6">
          <div className="w-full max-w-md rounded-2xl border border-[#E6E8EC] bg-white p-6 text-center shadow-sm">
            <h1 className="font-display text-xl font-bold text-[#14181F]">
              Un problème est survenu
            </h1>
            <p className="mt-2 text-sm text-[#5A6270]">
              L’application a rencontré une interruption temporaire. Rechargez la page pour continuer.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#FF7A00] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#E06800]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Recharger
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
