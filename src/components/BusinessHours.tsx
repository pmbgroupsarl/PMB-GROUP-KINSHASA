import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Globe, XCircle } from 'lucide-react';
import { usePmbStore } from '../lib/pmbStore';

interface Holiday {
  month: number; // 1 à 12
  day: number; // 1 à 31
  label: string;
}

// Jours fériés officiels en République Démocratique du Congo
const DRC_PUBLIC_HOLIDAYS: Holiday[] = [
  { month: 1, day: 1, label: 'Nouvel An (1er Janvier)' },
  { month: 1, day: 4, label: 'Journée des Martyrs' },
  { month: 1, day: 16, label: 'Anniversaire de la mort de Laurent-Désiré Kabila' },
  { month: 1, day: 17, label: 'Anniversaire de la mort de Patrice Émery Lumumba' },
  { month: 5, day: 1, label: 'Fête du Travail' },
  { month: 5, day: 17, label: 'Journée de la Révolution et des FARDC' },
  { month: 6, day: 30, label: "Fête de l'Indépendance" },
  { month: 8, day: 1, label: 'Fête des Parents' },
  { month: 12, day: 25, label: 'Noël (25 Décembre)' },
];

export interface KinshasaOfficeStatus {
  isOpen: boolean;
  badge: string;
  detail: string;
  fullDateTimeLabel: string;
  shortTimeLabel: string;
  holidayLabel: string | null;
}

function getKinshasaParts(date: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Kinshasa',
    weekday: 'short',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false,
  }).formatToParts(date);

  const getPart = (type: string) => parts.find((p) => p.type === type)?.value ?? '';

  return {
    weekday: getPart('weekday'),
    year: Number(getPart('year')),
    month: Number(getPart('month')),
    day: Number(getPart('day')),
    hour: Number(getPart('hour')) % 24,
    minute: Number(getPart('minute')),
    second: Number(getPart('second')),
  };
}

function capitalizeFirst(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatNextOpeningDetail(now: Date, startOffsetDays: number): string {
  for (let offset = startOffsetDays; offset <= 10; offset += 1) {
    const candidate = new Date(now.getTime() + offset * 24 * 60 * 60 * 1000);
    const parts = getKinshasaParts(candidate);
    const isHoliday = DRC_PUBLIC_HOLIDAYS.some(
      (h) => h.month === parts.month && h.day === parts.day
    );
    if (parts.weekday === 'Sun' || isHoliday) {
      continue;
    }

    if (offset === 0) {
      return "Prochaine ouverture : aujourd'hui à 08h45.";
    }
    if (offset === 1) {
      return 'Prochaine ouverture : demain à 08h45.';
    }

    const weekdayFr = new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Africa/Kinshasa',
      weekday: 'long',
    }).format(candidate);

    if (offset <= 3 && parts.weekday === 'Mon') {
      return 'Prochaine ouverture : lundi à 08h45.';
    }

    const dayMonthFr = new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Africa/Kinshasa',
      day: 'numeric',
      month: 'long',
    }).format(candidate);

    return `Prochaine ouverture : ${weekdayFr} ${dayMonthFr} à 08h45.`;
  }

  return 'Prochaine ouverture : prochain jour ouvrable à 08h45.';
}

export function computeKinshasaOfficeStatus(timestampMs: number): KinshasaOfficeStatus {
  const now = new Date(timestampMs);
  const { weekday, month, day, hour, minute, second } = getKinshasaParts(now);

  const rawDateFr = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Africa/Kinshasa',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  const pad2 = (n: number) => String(n).padStart(2, '0');
  const hhmm = `${pad2(hour)}:${pad2(minute)}`;
  const hhmmss = `${hhmm}:${pad2(second)}`;
  const fullDateTimeLabel = `${capitalizeFirst(rawDateFr)} — ${hhmmss} (Kinshasa)`;

  const holiday = DRC_PUBLIC_HOLIDAYS.find((h) => h.month === month && h.day === day) || null;
  const currentMinutes = hour * 60 + minute;
  const openMinutes = 8 * 60 + 45; // 08h45
  const closeMinutes = 18 * 60; // 18h00

  if (holiday) {
    return {
      isOpen: false,
      badge: 'Bureau fermé actuellement',
      detail: `Jour férié (${holiday.label}) · ${formatNextOpeningDetail(now, 1)}`,
      fullDateTimeLabel,
      shortTimeLabel: `${capitalizeFirst(rawDateFr)} · ${hhmm}`,
      holidayLabel: holiday.label,
    };
  }

  if (weekday === 'Sun') {
    return {
      isOpen: false,
      badge: 'Bureau fermé actuellement',
      detail: `Dimanche · ${formatNextOpeningDetail(now, 1)}`,
      fullDateTimeLabel,
      shortTimeLabel: `${capitalizeFirst(rawDateFr)} · ${hhmm}`,
      holidayLabel: null,
    };
  }

  if (currentMinutes >= openMinutes && currentMinutes < closeMinutes) {
    return {
      isOpen: true,
      badge: 'Bureau ouvert actuellement',
      detail: "Fermeture aujourd'hui à 18h00.",
      fullDateTimeLabel,
      shortTimeLabel: `${capitalizeFirst(rawDateFr)} · ${hhmm}`,
      holidayLabel: null,
    };
  }

  return {
    isOpen: false,
    badge: 'Bureau fermé actuellement',
    detail: formatNextOpeningDetail(now, currentMinutes < openMinutes ? 0 : 1),
    fullDateTimeLabel,
    shortTimeLabel: `${capitalizeFirst(rawDateFr)} · ${hhmm}`,
    holidayLabel: null,
  };
}

interface BusinessHoursProps {
  variant?: 'full' | 'compact' | 'footer';
}

export const BusinessHours: React.FC<BusinessHoursProps> = ({ variant = 'full' }) => {
  const { theme } = usePmbStore();
  const isLight = theme === 'light';
  const isEco = theme === 'eco';
  const isFestive = theme === 'festive';
  const [tick, setTick] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTick(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const status = useMemo(() => computeKinshasaOfficeStatus(tick), [tick]);

  const cardSurface = isLight
    ? 'bg-white border-zinc-200 text-zinc-900 shadow-sm'
    : isEco
      ? 'bg-[#13221b] border-emerald-500/25 text-emerald-50'
      : isFestive
        ? 'bg-[#1c1c1e] festive-gold-border text-white'
        : 'bg-[#1c1c1e] border-white/10 text-white';

  const subSurface = isLight
    ? 'bg-slate-50 border-zinc-200/80 text-zinc-800'
    : isEco
      ? 'bg-[#0d1712] border-emerald-500/20 text-emerald-50'
      : 'bg-[#121212] border-white/[0.08] text-zinc-200';

  const dividerClass = isLight ? 'divide-zinc-200' : 'divide-white/[0.08]';
  const labelTextClass = isLight ? 'text-zinc-600' : 'text-zinc-300';
  const subTextClass = isLight ? 'text-zinc-600' : 'text-zinc-400';

  const officeBadgeClass = status.isOpen
    ? isLight
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
    : isLight
      ? 'bg-rose-50 text-rose-800 border-rose-200'
      : 'bg-rose-500/15 text-rose-300 border-rose-500/35';

  const web247BadgeClass = isLight
    ? 'bg-sky-50 text-sky-800 border-sky-200'
    : 'bg-[#229ED9]/15 text-[#7fd1f7] border-[#229ED9]/35';

  if (variant === 'footer') {
    return (
      <div className={`rounded-lg border p-3 space-y-2 text-xs ${subSurface}`}>
        <div className="flex items-center gap-1.5 font-medium font-mono-tabular">
          <Clock className="w-3.5 h-3.5 text-[#229ED9] shrink-0" aria-hidden="true" />
          <span className="truncate">{status.fullDateTimeLabel}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${officeBadgeClass}`}
          >
            {status.isOpen ? (
              <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
            ) : (
              <XCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
            )}
            <span>{status.badge}</span>
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${web247BadgeClass}`}
          >
            <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Site web 24h/24 &amp; 7j/7</span>
          </span>
        </div>

        <p className={`text-[11px] leading-snug ${subTextClass}`}>{status.detail}</p>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div className={`rounded-xl border p-4 space-y-3 ${subSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold font-mono-tabular">
            <Clock className="w-4 h-4 text-[#229ED9] shrink-0" aria-hidden="true" />
            <span>{status.fullDateTimeLabel}</span>
          </div>
          <span className={`text-[11px] font-mono-tabular ${subTextClass}`}>
            Lun – Sam : 08h45 – 18h00
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${officeBadgeClass}`}
          >
            {status.isOpen ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{status.badge}</span>
          </span>

          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${web247BadgeClass}`}
          >
            <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Site web &amp; services en ligne disponibles 24h/24 et 7j/7</span>
          </span>
        </div>

        <p className={`text-xs leading-relaxed ${subTextClass}`}>{status.detail}</p>
      </div>
    );
  }

  return (
    <div className={`rounded-xl border p-5 space-y-4 ${cardSurface}`}>
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#229ED9] shrink-0" aria-hidden="true" />
          <h3 className="text-sm sm:text-base font-bold tracking-tight">
            Horaires des bureaux &amp; Accès en ligne — PMB GROUP SARL
          </h3>
        </div>

        <p
          aria-live="off"
          className={`text-xs sm:text-sm font-semibold font-mono-tabular ${
            isLight ? 'text-zinc-800' : 'text-[#F6E2A5]'
          }`}
        >
          {status.fullDateTimeLabel}
        </p>
      </div>

      {/* Statut Bureau Physique + Disponibilité Site Web 24/7 */}
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${officeBadgeClass}`}
        >
          {status.isOpen ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{status.badge}</span>
        </span>

        <span
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${web247BadgeClass}`}
        >
          <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Site web &amp; services en ligne disponibles 24h/24 et 7j/7</span>
        </span>
      </div>

      <p className={`text-xs leading-relaxed ${subTextClass}`}>{status.detail}</p>

      <div className={`divide-y text-xs sm:text-sm ${dividerClass}`}>
        <div className="flex items-center justify-between gap-3 py-2.5">
          <span className={`font-medium ${labelTextClass}`}>Bureaux physiques (Lun – Sam)</span>
          <span
            className={`font-semibold font-mono-tabular ${
              isLight ? 'text-zinc-900' : 'text-white'
            }`}
          >
            08h45 – 18h00
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 py-2.5">
          <span className={`font-medium ${labelTextClass}`}>Dimanche</span>
          <span className={`font-semibold ${isLight ? 'text-rose-600' : 'text-rose-400'}`}>
            Bureau fermé
          </span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 py-2.5">
          <span className={`font-medium ${labelTextClass}`}>Jours fériés (RDC)</span>
          <span className={`font-semibold ${isLight ? 'text-rose-600' : 'text-rose-400'}`}>
            Bureau fermé (incl. 25 Décembre &amp; 1er Janvier)
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 py-2.5">
          <span className={`font-medium ${labelTextClass}`}>Portail Web, Devis &amp; Espaces</span>
          <span
            className={`font-semibold font-mono-tabular ${
              isLight ? 'text-sky-700' : 'text-[#7fd1f7]'
            }`}
          >
            Ouvert 24h/24 · 7j/7
          </span>
        </div>
      </div>

      <p className={`text-[11px] leading-relaxed ${subTextClass}`}>
        Heure locale de référence : Kinshasa (Africa/Kinshasa, WAT UTC+1). Les formulaires de devis,
        inscriptions et consultations des 6 branches restent accessibles en continu même lorsque nos
        bureaux physiques sont fermés.
      </p>
    </div>
  );
};
