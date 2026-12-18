import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Film,
  Mail,
  MapPin,
  Phone,
  Plane,
  Ship,
  Truck,
} from 'lucide-react';
import { BranchItem, PMB_BRANCHES, PMB_COMPANY, PMB_EVENT_VIDEOS } from '../data/pmbData';
import { BranchIdKey, useI18n } from '../lib/i18n';
import { usePmbStore } from '../lib/pmbStore';
import { normalizeBranchId } from '../services/cmsService';
import { BranchIsolatedFeedSection } from './BranchIsolatedFeedSection';
import { MediaImage } from './MediaImage';

interface BranchPageViewProps {
  branchId: string;
  onBackToHome: () => void;
  onSwitchBranch: (branchId: string) => void;
  onOpenFondationSpace: () => void;
  onRequestQuoteForBranch: (branchId: string) => void;
  onOpenEventVideos: () => void;
}

export function BranchPageView({
  branchId,
  onBackToHome,
  onSwitchBranch,
  onOpenFondationSpace,
  onRequestQuoteForBranch,
  onOpenEventVideos,
}: BranchPageViewProps) {
  const { cms } = usePmbStore();
  const { t } = useI18n();

  const strictId = normalizeBranchId(branchId);
  const branch: BranchItem =
    PMB_BRANCHES.find((b) => normalizeBranchId(b.id) === strictId) || PMB_BRANCHES[0];

  const branchDisplayName =
    strictId === 'pmb-immo'
      ? 'PMB Immo'
      : strictId === 'pmb-event'
        ? 'PMB Event'
        : t.branches[branch.id as BranchIdKey]?.name || branch.name;

  const isBranchLiveNow = (targetId: string) => {
    const normalized = normalizeBranchId(targetId);
    const hasSocialLive = (cms.liveStreams || []).some(
      (live) =>
        normalizeBranchId(live.branchId) === normalized &&
        live.enabled &&
        live.status === 'live'
    );
    const hasM3uLive =
      normalized === 'pmb-event' &&
      (cms.m3uStreams || []).some(
        (s) => s.branchId === 'pmb-event' && s.isActive && s.status === 'live'
      );
    return hasSocialLive || hasM3uLive;
  };
  const currentBranchLive = isBranchLiveNow(strictId);

  return (
    <div className="relative z-10 py-8 lg:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Barre de navigation dédiée & accès entre les 6 branches */}
        <div className="no-print rounded-2xl bg-[#1c1c1e] border border-white/10 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#121212] hover:bg-[#262626] border border-white/15 text-xs sm:text-sm font-medium text-zinc-200 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-[#229ED9]" aria-hidden="true" />
              <span>Retour à l’accueil PMB GROUP SARL</span>
            </button>

            <span className="text-xs text-zinc-400 font-mono-tabular">
              Branche isolée · {branchDisplayName}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PMB_BRANCHES.map((b) => {
              const bStrict = normalizeBranchId(b.id);
              const isCurrent = bStrict === strictId;
              const label =
                bStrict === 'pmb-immo'
                  ? 'PMB Immo'
                  : bStrict === 'pmb-event'
                    ? 'PMB Event'
                    : b.name;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    if (bStrict === 'pmb-fondation') {
                      onOpenFondationSpace();
                    } else {
                      onSwitchBranch(bStrict);
                    }
                  }}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[#262626] text-white border-[#C5B358]'
                      : 'bg-[#121212] text-zinc-400 border-white/10 hover:text-white'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-sm shrink-0"
                    style={{ backgroundColor: b.accentColor }}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                  {isBranchLiveNow(bStrict) && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-bold tracking-wider">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" aria-hidden="true" />
                      EN DIRECT
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* En-tête visuel de la branche */}
        <section className="rounded-2xl overflow-hidden bg-[#18181b] border border-white/10 shadow-xl">
          <div className="relative h-56 sm:h-72 bg-[#262626] overflow-hidden">
            <MediaImage
              src={branch.sceneImage}
              alt={`${branchDisplayName} — ${branch.visualAnalysis}`}
              fallbackTitle={branchDisplayName}
              accentColor={branch.accentColor}
              className="w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#18181b] via-[#18181b]/60 to-black/20"
            />
            <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4">
              <div className="flex items-end gap-4">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-white/20 shrink-0 bg-[#121212]">
                  <MediaImage
                    src={branch.logoImage}
                    alt={`Logo officiel ${branchDisplayName}`}
                    fallbackTitle={branch.shortName}
                    accentColor={branch.accentColor}
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <div>
                  <p className="text-xs text-zinc-300 flex items-center gap-2 font-mono-tabular">
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-sm"
                      style={{ backgroundColor: branch.accentColor }}
                      aria-hidden="true"
                    />
                    <span>
                      {t.modal.branchWord} {branch.index} · {branch.colorName}
                    </span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
                    <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
                      {branchDisplayName}
                    </h1>
                    {currentBranchLive && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-600 text-white text-[11px] font-bold tracking-wider shadow">
                        <span className="relative flex h-2 w-2" aria-hidden="true">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-80" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
                        </span>
                        EN DIRECT
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onRequestQuoteForBranch(branch.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold text-[#121212] rounded-lg cursor-pointer whitespace-nowrap"
                style={{ backgroundColor: branch.accentColor }}
              >
                <span>
                  {t.modal.requestQuoteFor} {branchDisplayName}
                </span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  {t.modal.officialMission}
                </h2>
                <p className="text-base sm:text-lg font-medium text-white leading-relaxed">
                  {t.branches[branch.id as BranchIdKey]?.mission || branch.officialMission}
                </p>
              </div>
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  {t.modal.operationalDeployment}
                </h2>
                <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
                  {branch.kinshasaImpact}
                </p>
              </div>
            </div>

            {branch.transportModes && (
              <div className="border-t border-white/10 pt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
                {branch.transportModes.map((mode) => (
                  <div
                    key={mode.id}
                    className="rounded-xl bg-[#262626]/70 border border-white/[0.08] p-4 space-y-1.5"
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      {mode.id === 'terrestre' && (
                        <Truck className="w-4 h-4 text-[#C9C238]" aria-hidden="true" />
                      )}
                      {mode.id === 'maritime' && (
                        <Ship className="w-4 h-4 text-[#C9C238]" aria-hidden="true" />
                      )}
                      {mode.id === 'aerien' && (
                        <Plane className="w-4 h-4 text-[#C9C238]" aria-hidden="true" />
                      )}
                      <span>{mode.title}</span>
                    </div>
                    <p className="text-xs font-medium text-[#C9C238]">{mode.subtitle}</p>
                    <p className="text-xs text-zinc-300 leading-relaxed">{mode.description}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-white/10 pt-5">
              <h2 className="text-sm font-semibold text-white mb-3">{t.modal.keyServices}</h2>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {(cms.branchServices[branch.id] ?? branch.services).map((service) => (
                  <li
                    key={service}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-[#262626]/70 border border-white/[0.07]"
                  >
                    <span
                      className="mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 text-[#121212]"
                      style={{ backgroundColor: branch.accentColor }}
                    >
                      <Check className="w-3 h-3" aria-hidden="true" />
                    </span>
                    <span className="text-xs sm:text-sm text-zinc-100">{service}</span>
                  </li>
                ))}
              </ul>
            </div>

            {strictId === 'pmb-event' && (
              <div className="rounded-xl bg-[#121212] border border-[#7B1FA2]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-white">
                  <Film className="w-4 h-4 text-[#A855F7]" aria-hidden="true" />
                  <span>{PMB_EVENT_VIDEOS.length} vidéos réelles de prestations PMB Event</span>
                </div>
                <button
                  type="button"
                  onClick={onOpenEventVideos}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#7B1FA2] hover:bg-[#6a1b8c] rounded-lg cursor-pointer whitespace-nowrap"
                >
                  Voir la médiathèque vidéos
                </button>
              </div>
            )}

            <div className="border-t border-white/10 pt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-300">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#229ED9]" aria-hidden="true" />
                <span>{PMB_COMPANY.headquartersPlace}, Kinshasa</span>
              </span>
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href={PMB_COMPANY.phones[0].whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-white hover:text-emerald-400 font-mono-tabular"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span>{PMB_COMPANY.phones[0].display}</span>
                </a>
                <a
                  href={`mailto:${PMB_COMPANY.email}`}
                  className="inline-flex items-center gap-1.5 text-white hover:text-[#229ED9]"
                >
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{PMB_COMPANY.email}</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Contenus strictement isolés de cette branche (Publications, Annonces, Situations, Médias, Infos) */}
        <BranchIsolatedFeedSection
          branchId={strictId}
          branchName={branchDisplayName}
          accentColor={branch.accentColor}
        />
      </div>
    </div>
  );
}
