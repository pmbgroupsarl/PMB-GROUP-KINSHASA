import { useEffect, useMemo, useState } from 'react';
import { Clock, Globe2 } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { usePmbStore } from '../lib/pmbStore';

export type ClockTimezoneMode = 'kinshasa' | 'local';

interface DigitalClockWidgetProps {
  compact?: boolean;
}

const KINSHASA_TZ = 'Africa/Kinshasa';

export function DigitalClockWidget({ compact = false }: DigitalClockWidgetProps) {
  const { language, t } = useI18n();
  const { theme } = usePmbStore();
  const isLight = theme === 'light';

  const [now, setNow] = useState<Date>(() => new Date());
  const [tzMode, setTzMode] = useState<ClockTimezoneMode>('kinshasa');

  const visitorTimeZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const activeTimeZone = tzMode === 'kinshasa' ? KINSHASA_TZ : visitorTimeZone;

  const formattedTime = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-GB', {
        timeZone: activeTimeZone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(now);
    } catch {
      return now.toTimeString().slice(0, 8);
    }
  }, [activeTimeZone, now]);

  const formattedDate = useMemo(() => {
    const locale = language === 'ln' || language === 'kg' || language === 'lua' ? 'fr-CD' : language;
    try {
      return new Intl.DateTimeFormat(locale, {
        timeZone: activeTimeZone,
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(now);
    } catch {
      return new Intl.DateTimeFormat('fr-FR', {
        timeZone: activeTimeZone,
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(now);
    }
  }, [activeTimeZone, language, now]);

  const visitorTzShort = visitorTimeZone.split('/').pop()?.replace(/_/g, ' ') || visitorTimeZone;

  return (
    <div
      className={`rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 ${
        compact ? 'text-xs' : 'text-xs sm:text-sm'
      } ${
        isLight
          ? 'bg-zinc-100 border-zinc-300 text-zinc-900'
          : theme === 'eco'
            ? 'bg-[#0e1913]/95 border-emerald-400/30 text-emerald-50'
            : 'bg-[#121214]/95 border-[#C5B358]/35 text-white'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Clock className="w-4 h-4 text-[#229ED9] shrink-0" aria-hidden="true" />
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <span
            aria-live="off"
            className={`font-mono-tabular font-extrabold tracking-wider ${
              compact ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'
            } ${isLight ? 'text-zinc-950' : 'text-[#F6E2A5]'}`}
          >
            {formattedTime}
          </span>
          <span className={`text-[11px] sm:text-xs ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
            {formattedDate}
          </span>
          <span className="text-[11px] font-mono-tabular text-[#229ED9] truncate">
            {tzMode === 'kinshasa' ? t.clock.kinshasaOption : `${t.clock.localOption} · ${visitorTimeZone}`}
          </span>
        </div>
      </div>

      {/* Sélecteur de fuseau horaire : Kinshasa (défaut) / Heure locale du visiteur */}
      <div
        role="group"
        aria-label={t.clock.liveClockLabel}
        className={`inline-flex items-center gap-1 p-0.5 rounded-lg border shrink-0 ${
          isLight ? 'bg-white border-zinc-300' : 'bg-[#1c1c1e] border-white/10'
        }`}
      >
        <button
          type="button"
          onClick={() => setTzMode('kinshasa')}
          aria-pressed={tzMode === 'kinshasa'}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            tzMode === 'kinshasa'
              ? 'bg-[#229ED9] text-white'
              : isLight
                ? 'text-zinc-600 hover:text-zinc-900'
                : 'text-zinc-400 hover:text-white'
          }`}
        >
          <span>{t.clock.kinshasaShort}</span>
        </button>
        <button
          type="button"
          onClick={() => setTzMode('local')}
          aria-pressed={tzMode === 'local'}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            tzMode === 'local'
              ? 'bg-[#C5B358] text-[#121212]'
              : isLight
                ? 'text-zinc-600 hover:text-zinc-900'
                : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Globe2 className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span className="max-w-[110px] truncate">
            {t.clock.localShort} ({visitorTzShort})
          </span>
        </button>
      </div>
    </div>
  );
}
