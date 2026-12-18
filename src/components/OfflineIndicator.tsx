import { useEffect, useState } from 'react';
import { CheckCircle2, CloudOff, RefreshCw, WifiOff } from 'lucide-react';
import { usePmbStore } from '../lib/pmbStore';
import {
  flushSyncQueue,
  getPwaSyncState,
  PwaSyncStatus,
  subscribePwaSyncState,
} from '../lib/pwaSyncQueue';

export function OfflineIndicator() {
  const { theme } = usePmbStore();
  const isLight = theme === 'light';
  const [syncState, setSyncState] = useState<PwaSyncStatus>(getPwaSyncState);

  useEffect(() => {
    return subscribePwaSyncState(setSyncState);
  }, []);

  const { isOnline, isUnstable, isSyncing, pendingCount, pendingLabels, justSyncedCount } =
    syncState;

  const shouldDisplay =
    !isOnline || isUnstable || isSyncing || pendingCount > 0 || justSyncedCount > 0;

  if (!shouldDisplay) {
    return null;
  }

  const isSuccessFlash =
    isOnline && !isUnstable && !isSyncing && pendingCount === 0 && justSyncedCount > 0;

  const containerStyle = isSuccessFlash
    ? isLight
      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
      : 'border-emerald-500/40 bg-[#13221b]/95 text-emerald-200'
    : !isOnline
      ? isLight
        ? 'border-amber-300 bg-amber-50 text-amber-950'
        : 'border-amber-400/45 bg-[#18181b]/95 text-amber-100'
      : isLight
        ? 'border-sky-300 bg-white text-zinc-900'
        : 'border-[#229ED9]/45 bg-[#18181b]/95 text-zinc-100';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`no-print fixed bottom-4 left-4 z-50 max-w-[calc(100vw-2rem)] sm:max-w-sm rounded-xl border px-3.5 py-2.5 text-xs shadow-xl backdrop-blur-md transition-colors ${containerStyle}`}
    >
      <div className="flex items-start gap-2.5">
        {isSuccessFlash ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
        ) : !isOnline ? (
          <WifiOff className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
        ) : isSyncing ? (
          <RefreshCw
            className="w-4 h-4 text-[#229ED9] animate-spin shrink-0 mt-0.5"
            aria-hidden="true"
          />
        ) : (
          <CloudOff className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
        )}

        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-semibold leading-snug">
            {isSuccessFlash
              ? `Synchronisation réussie (${justSyncedCount} élément${justSyncedCount > 1 ? 's' : ''})`
              : !isOnline
                ? 'Hors ligne — Cache PMB actif'
                : isSyncing
                  ? 'Synchronisation en arrière-plan…'
                  : 'Connexion instable — Synchronisation prête'}
          </p>

          {!isSuccessFlash && (
            <p className={`text-[11px] leading-snug ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
              {pendingCount > 0
                ? `${pendingCount} action(s) en attente (${pendingLabels[0] || 'Données PMB'}).`
                : !isOnline
                  ? 'Vos demandes seront envoyées dès le retour du réseau à Kinshasa.'
                  : 'Réseau lent détecté : la mise en cache et la reprise automatique sont actives.'}
            </p>
          )}

          {!isSuccessFlash && (!isOnline || pendingCount > 0) && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {pendingCount > 0 && isOnline && !isSyncing && (
                <button
                  type="button"
                  onClick={() => void flushSyncQueue()}
                  className="inline-flex items-center gap-1 rounded-md bg-[#229ED9] hover:bg-[#1b86b9] px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>Synchroniser</span>
                </button>
              )}

              {!isOnline && (
                <a
                  href="/offline.html"
                  className={`inline-flex items-center rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    isLight
                      ? 'border-amber-400 bg-white text-amber-900 hover:bg-amber-100'
                      : 'border-amber-400/40 bg-[#262626] text-amber-200 hover:bg-[#303034]'
                  }`}
                >
                  Page hors ligne
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
