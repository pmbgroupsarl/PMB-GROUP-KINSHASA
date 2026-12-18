import { CalendarClock, PartyPopper } from 'lucide-react';
import { useHolidayClock } from '../lib/holidayPhase';
import { useI18n } from '../lib/i18n';
import { PmbTheme, usePmbStore } from '../lib/pmbStore';
import { DigitalClockWidget } from './DigitalClockWidget';

interface NewYear2027CountdownProps {
  variant?: 'hero' | 'compact';
}

function getCountdownThemeClasses(theme: PmbTheme) {
  switch (theme) {
    case 'light':
      return {
        shell:
          'bg-white border-[#C5B358]/60 shadow-[0_18px_45px_-22px_rgba(15,23,42,0.22)] text-zinc-900',
        title: 'text-zinc-900',
        subtitle: 'text-zinc-600',
        accentLabel: 'text-[#8C6D14]',
        tile: 'bg-[#262626] border-[#C5B358]/60 shadow-inner',
        digitGold: 'text-[#F6E2A5]',
        digitWhite: 'text-white',
        unitLabel: 'text-[#C5B358]',
        celebrationBox: 'bg-[#262626] text-white border-[#C5B358]',
      };
    case 'eco':
      return {
        shell:
          'bg-gradient-to-br from-[#13231b] via-[#192c22] to-[#0f1c15] border-emerald-400/35 shadow-xl text-emerald-50',
        title: 'text-emerald-50',
        subtitle: 'text-emerald-200/80',
        accentLabel: 'text-[#E3CF84]',
        tile: 'bg-[#0e1913] border-[#C5B358]/45',
        digitGold: 'text-[#F6E2A5]',
        digitWhite: 'text-emerald-50',
        unitLabel: 'text-[#C5B358]',
        celebrationBox: 'bg-[#102017] text-emerald-50 border-[#C5B358]/60',
      };
    case 'dark':
      return {
        shell:
          'bg-gradient-to-br from-[#1b1b1e] via-[#262626] to-[#161618] border-[#C5B358]/45 shadow-2xl text-white',
        title: 'text-white',
        subtitle: 'text-zinc-300',
        accentLabel: 'text-[#C5B358]',
        tile: 'bg-[#121214] border-[#C5B358]/45',
        digitGold: 'text-[#F6E2A5]',
        digitWhite: 'text-white',
        unitLabel: 'text-[#C5B358]',
        celebrationBox: 'bg-[#121214] text-white border-[#C5B358]/60',
      };
    case 'festive':
    default:
      return {
        shell:
          'bg-gradient-to-br from-[#262626] via-[#1e1e22] to-[#141416] border-[#C5B358]/65 shadow-[0_20px_50px_-24px_rgba(197,179,88,0.45)] text-white',
        title: 'text-white',
        subtitle: 'text-zinc-200',
        accentLabel: 'text-[#F6E2A5]',
        tile: 'bg-[#121214]/95 border-[#C5B358]/55',
        digitGold: 'text-[#F6E2A5]',
        digitWhite: 'text-white',
        unitLabel: 'text-[#C5B358]',
        celebrationBox: 'bg-[#1a1516] text-white border-[#C5B358]',
      };
  }
}

export function NewYear2027Countdown({ variant = 'hero' }: NewYear2027CountdownProps) {
  const { theme } = usePmbStore();
  const { phase, countdown } = useHolidayClock();
  const { t } = useI18n();

  const styles = getCountdownThemeClasses(theme);
  const pad2 = (value: number) => String(value).padStart(2, '0');

  const units = [
    { key: 'days', label: t.countdown.days, value: pad2(countdown.days), gold: true },
    { key: 'hours', label: t.countdown.hours, value: pad2(countdown.hours), gold: false },
    { key: 'minutes', label: t.countdown.minutes, value: pad2(countdown.minutes), gold: true },
    { key: 'seconds', label: t.countdown.seconds, value: pad2(countdown.seconds), gold: false },
  ];

  // Dans l'accueil (#accueil), conserve uniquement l'horloge numérique en direct (le compte à rebours reste affiché en bas de page)
  if (variant === 'hero') {
    return (
      <div className="mb-6">
        <DigitalClockWidget />
      </div>
    );
  }

  // À partir du 6 janvier 2027 à 00h00 : masque les décorations/compte à rebours festifs mais conserve l'horloge numérique en direct
  if (phase === 'ended') {
    return <DigitalClockWidget compact />;
  }

  return (
    <div
      aria-label={
        phase === 'celebration' ? t.countdown.celebrationTitle : t.countdown.title
      }
      className={`rounded-xl border p-4 space-y-3 ${styles.shell}`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {phase === 'countdown' ? (
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#229ED9]">
              <CalendarClock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.countdown.title}</span>
            </div>
            <div className="flex items-center gap-1.5 font-mono-tabular text-xs sm:text-sm">
              {units.map((unit) => (
                <span
                  key={unit.key}
                  className={`px-2 py-1 rounded border ${styles.tile} ${
                    unit.gold ? styles.digitGold : styles.digitWhite
                  }`}
                >
                  <strong>{unit.value}</strong> {unit.label}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#F6E2A5]">
            <PartyPopper className="w-4 h-4 text-[#229ED9] shrink-0" aria-hidden="true" />
            <span>{t.countdown.celebrationTitle}</span>
          </div>
        )}

        <DigitalClockWidget compact />
      </div>
    </div>
  );
}
