import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import { PMB_COMPANY } from '../data/pmbData';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Une erreur inattendue est survenue.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[PMB ErrorBoundary]', error, info.componentStack);
    try {
      void fetch('/api/qa/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'syntax',
          severity: 'critical',
          message: error?.message || 'Erreur de rendu React interceptée',
          context: info.componentStack?.slice(0, 240) || 'ErrorBoundary',
          autoHealedAction: 'Affichage du panneau de récupération PMB GROUP SARL',
        }),
      }).catch(() => {});
    } catch {
      // Ignorer en mode hors ligne
    }
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  private handleGoHome = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', '/');
      window.location.reload();
    }
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-[#121212] text-[#F4F4F5] flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-2xl bg-[#1c1c1e] border border-[#C5B358]/50 p-6 sm:p-8 shadow-2xl space-y-5">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-[#C5B358]" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#C5B358]">{PMB_COMPANY.legalName}</p>
              <h1 className="text-lg sm:text-xl font-bold text-white mt-0.5">
                Récupération automatique de l’affichage
              </h1>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Un incident technique temporaire a été intercepté sans perte de vos données enregistrées.
            Vous pouvez relancer l’affichage immédiatement.
          </p>

          {this.state.errorMessage && (
            <p className="rounded-lg bg-[#121212] border border-white/10 px-3 py-2 text-[11px] font-mono-tabular text-zinc-400 break-words">
              {this.state.errorMessage}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#229ED9] hover:bg-[#1b86b9] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Réessayer</span>
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#262626] hover:bg-zinc-700 border border-white/15 text-zinc-200 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Home className="w-4 h-4 text-[#C5B358]" aria-hidden="true" />
              <span>Recharger le portail</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
