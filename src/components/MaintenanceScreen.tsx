import { Lock, Mail, MapPin, MessageCircle, Wrench } from 'lucide-react';
import { PMB_COMPANY } from '../data/pmbData';
import { useI18n } from '../lib/i18n';
import { DEFAULT_MAINTENANCE_MESSAGE, usePmbStore } from '../lib/pmbStore';
import { LanguageSelector } from './LanguageSelector';
import { MediaImage } from './MediaImage';

interface MaintenanceScreenProps {
  onOpenAdmin: () => void;
}

export function MaintenanceScreen({ onOpenAdmin }: MaintenanceScreenProps) {
  const { maintenance, theme } = usePmbStore();
  const { t } = useI18n();
  const isLight = theme === 'light';

  const displayMessage =
    !maintenance.message || maintenance.message === DEFAULT_MAINTENANCE_MESSAGE
      ? t.maintenance.defaultMessage
      : maintenance.message;

  return (
    <div
      className={`min-h-screen flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden ${
        isLight ? 'bg-[#f4f6f9] text-zinc-900' : 'bg-[#121212] text-[#F4F4F5]'
      }`}
    >
      <div className="absolute top-4 right-4 z-20">
        <LanguageSelector />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          background:
            'radial-gradient(ellipse 60% 50% at 50% 25%, rgba(34, 158, 217, 0.28), transparent 70%)',
        }}
      />

      <main className="relative z-10 w-full max-w-2xl">
        <div
          className={`rounded-2xl border p-7 sm:p-10 text-center shadow-2xl space-y-6 ${
            isLight
              ? 'bg-white border-zinc-200'
              : 'bg-[#262626] border-[#C5B358]/45'
          }`}
        >
          {/* Logo officiel 3D métallique PMB GROUP SARL */}
          <div className="flex flex-col items-center gap-3">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 border-[#C5B358]/80 ring-2 ring-[#229ED9]/45 bg-[#121212] shadow-xl">
              <MediaImage
                src={PMB_COMPANY.groupLogo}
                alt="Logo officiel PMB GROUP SARL"
                fallbackTitle={PMB_COMPANY.legalName}
                className="w-full h-full object-cover object-center"
              />
            </div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#229ED9]">
              {PMB_COMPANY.legalName}
            </p>
          </div>

          {/* Titre exact */}
          <div className="space-y-3">
            <div className="inline-flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C5B358]">
              <Wrench className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.maintenance.badge}</span>
            </div>

            <h1
              className={`text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight ${
                isLight ? 'text-zinc-900' : 'text-white'
              }`}
            >
              {t.maintenance.title}
            </h1>

            <p
              className={`max-w-xl mx-auto text-sm sm:text-base leading-relaxed ${
                isLight ? 'text-zinc-600' : 'text-zinc-200'
              }`}
            >
              {displayMessage}
            </p>
          </div>

          {/* Coordonnées officielles PMB GROUP SARL */}
          <div
            className={`rounded-xl border p-4 sm:p-5 text-left space-y-3 ${
              isLight
                ? 'bg-zinc-50 border-zinc-200 text-zinc-700'
                : 'bg-[#141416] border-white/10 text-zinc-300'
            }`}
          >
            <div className="flex items-start gap-2.5 text-xs sm:text-sm">
              <MapPin className="w-4 h-4 text-[#229ED9] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">{PMB_COMPANY.city}, RDC</p>
                <p className="text-xs opacity-80 mt-0.5">
                  {PMB_COMPANY.fullHeadquartersAddress}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
              <a
                href={PMB_COMPANY.phones[0].whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono-tabular font-semibold text-emerald-500 hover:underline"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {t.maintenance.whatsappLabel} : {PMB_COMPANY.phones[0].display}
                </span>
              </a>

              <a
                href={`mailto:${PMB_COMPANY.email}`}
                className="inline-flex items-center gap-1.5 text-[#229ED9] hover:underline"
              >
                <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{PMB_COMPANY.email}</span>
              </a>
            </div>
          </div>

          <p className="text-[11px] font-mono-tabular text-zinc-400">
            {PMB_COMPANY.rccm} • {PMB_COMPANY.idNat}
          </p>

          {/* Accès réservé à l'administrateur pour désactiver la maintenance */}
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={onOpenAdmin}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                isLight
                  ? 'border-zinc-300 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
                  : 'border-white/10 text-zinc-400 hover:text-white hover:bg-[#1c1c1e]'
              }`}
            >
              <Lock className="w-3.5 h-3.5 text-[#C5B358]" aria-hidden="true" />
              <span>{t.maintenance.adminBtn}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
