import { useState } from 'react';
import { Check, Copy, Download, Share2, Smartphone, X } from 'lucide-react';
import { PMB_COMPANY } from '../data/pmbData';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { MediaImage } from './MediaImage';

export function PWAInstallBanner() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('pmb_pwa_banner_dismissed') === '1';
    } catch {
      return false;
    }
  });
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(PMB_COMPANY.officialUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  if (isInstalled || dismissed) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem('pmb_pwa_banner_dismissed', '1');
    } catch {
      // Ignore storage error in restricted mode
    }
  };

  const handleAction = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <div className="no-print border-b border-[#C5B358]/25 bg-[#18181b]/95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg overflow-hidden border border-[#C5B358]/70 ring-1 ring-[#229ED9]/40 bg-[#121212] shrink-0">
              <MediaImage
                src="/logo-pmb.jpeg"
                alt="Logo PMB GROUP SARL"
                fallbackTitle="PMB"
                compact
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-white truncate">
                Application Web PMB GROUP SARL
              </p>
              <p className="text-[11px] sm:text-xs text-zinc-400 truncate">
                Accès rapide sur Android, iOS, Chrome et Edge en mode autonome.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleAction()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#229ED9] hover:bg-[#1c89be] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{isIOS ? 'Installer sur iOS' : 'Installer l’application'}</span>
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Masquer la bannière d’installation"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#262626] hover:bg-[#323232] text-zinc-400 hover:text-white border border-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {showGuideModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#C5B358]/50 bg-[#18181b] p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg overflow-hidden border border-[#C5B358]/70 ring-1 ring-[#229ED9]/40 bg-[#121212] shrink-0">
                  <MediaImage
                    src="/logo-pmb.jpeg"
                    alt="Logo PMB GROUP SARL"
                    fallbackTitle="PMB"
                    compact
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <h3 id="pwa-guide-title" className="text-base font-bold text-white truncate">
                  Installer PMB GROUP SARL
                </h3>
              </div>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-[#121212] border border-white/10 p-4 space-y-2.5 text-xs sm:text-sm text-zinc-300 leading-relaxed">
              {isIOS ? (
                <ol className="list-decimal list-inside space-y-1.5">
                  <li>
                    Appuyez sur <strong>Partager</strong> dans la barre Safari.
                  </li>
                  <li>
                    Choisissez <strong>Sur l’écran d’accueil</strong>.
                  </li>
                  <li>
                    Validez sur <strong>Ajouter</strong>.
                  </li>
                </ol>
              ) : (
                <div className="space-y-2">
                  <p className="flex items-center gap-2 font-semibold text-white">
                    <Smartphone className="w-4 h-4 text-[#229ED9] shrink-0" aria-hidden="true" />
                    <span>Chrome, Edge & Android</span>
                  </p>
                  <p>
                    Cliquez sur l’icône d’installation dans la barre d’adresse de votre navigateur ou
                    ouvrez le menu <strong>⋮ → Installer PMB GROUP SARL</strong>.
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-xl bg-[#121212] border border-white/10 p-3.5 space-y-2">
              <p className="text-[11px] font-medium text-zinc-400">
                Lien officiel de l’application PWA :
              </p>
              <p className="text-xs font-mono-tabular text-[#229ED9] break-all">
                {PMB_COMPANY.officialUrl}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Installez l’application officielle PMB GROUP SARL : ${PMB_COMPANY.officialUrl}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-xs font-semibold text-emerald-300 transition-colors whitespace-nowrap"
                >
                  <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Partager sur WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1c1c1e] hover:bg-[#262626] border border-white/10 text-xs font-medium text-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                      <span>Copié</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Copier le lien</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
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
