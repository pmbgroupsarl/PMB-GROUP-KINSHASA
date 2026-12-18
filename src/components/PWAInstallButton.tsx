import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#C5B358]/50 bg-[#1c1c1e] hover:bg-[#262629] text-[#F4F4F5] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5B358] ${
          compact ? 'px-3 py-2 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm'
        }`}
      >
        <Download className="w-3.5 h-3.5 text-[#C5B358] shrink-0" aria-hidden="true" />
        <span>Installer l’app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#1c1c1e] hover:bg-[#262629] text-zinc-200 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#229ED9] ${
            compact ? 'px-3 py-2 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm'
          }`}
        >
          <Share className="w-3.5 h-3.5 text-[#229ED9] shrink-0" aria-hidden="true" />
          <span>Installer sur iOS</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-pwa-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          >
            <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#18181b] p-6 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <h3 id="ios-pwa-title" className="text-base font-bold text-white">
                  Installer PMB GROUP sur iPhone / iPad
                </h3>
                <button
                  type="button"
                  aria-label="Fermer"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-zinc-300 leading-relaxed list-decimal list-inside">
                <li>
                  Appuyez sur le bouton <strong>Partager</strong> dans la barre Safari.
                </li>
                <li>
                  Faites défiler et sélectionnez <strong>Sur l’écran d’accueil</strong>.
                </li>
                <li>
                  Confirmez avec <strong>Ajouter</strong> pour lancer le portail en mode autonome.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-lg bg-[#229ED9] hover:bg-[#1c89be] py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                Compris
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
