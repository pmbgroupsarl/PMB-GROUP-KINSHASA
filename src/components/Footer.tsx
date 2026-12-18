import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  HelpCircle,
  Leaf,
  Mail,
  MapPin,
  MessageCircle,
  Moon,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Sun,
  Wrench,
} from 'lucide-react';
import { PMB_COMPANY, PMB_HOLIDAY_2027 } from '../data/pmbData';
import { useHolidayClock } from '../lib/holidayPhase';
import { useI18n } from '../lib/i18n';
import { PmbTheme, usePmbStore } from '../lib/pmbStore';
import { FindUsOnGoogleModal } from './FindUsOnGoogleModal';
import { BusinessHours } from './BusinessHours';
import { MediaImage } from './MediaImage';
import { NewYear2027Countdown } from './NewYear2027Countdown';
import { NewsletterSignup } from './NewsletterSignup';
import { PWAInstallButton } from './PWAInstallButton';

interface FooterProps {
  onNavigateHome: (sectionId?: string) => void;
  onOpenFondationSpace: () => void;
  onOpenAdminPortal: () => void;
  onOpenQaDashboard: () => void;
}

export function Footer({
  onNavigateHome,
  onOpenFondationSpace,
  onOpenAdminPortal,
  onOpenQaDashboard,
}: FooterProps) {
  const { theme, setTheme, activeQuotesCount } = usePmbStore();
  const { phase } = useHolidayClock();
  const { t } = useI18n();
  const isHolidayActive = phase !== 'ended';
  const isLight = theme === 'light';
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [findUsModalOpen, setFindUsModalOpen] = useState(false);

  const googleSearchHref = `https://www.google.com/search?q=${encodeURIComponent(
    '"PMB GROUP SARL" Kinshasa Bandal Synkin'
  )}`;
  const googleMapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    'PMB GROUP SARL Bandal Synkin Arret Station Tshibangu Kinshasa RDC'
  )}`;

  const handleCopyOfficialUrl = async () => {
    try {
      await navigator.clipboard.writeText(PMB_COMPANY.officialUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      setCopiedUrl(false);
    }
  };

  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(
    `Découvrez le portail officiel de PMB GROUP SARL (Kinshasa, RDC) : ${PMB_COMPANY.officialUrl}`
  )}`;

  const themeOptions: { id: PmbTheme; label: string; title: string; icon: typeof Moon }[] = [
    { id: 'dark', label: 'Dark', title: 'Kinshasa Noir & Or Scénique', icon: Moon },
    { id: 'eco', label: 'Éco', title: 'Émeraude & Solidarité', icon: Leaf },
    { id: 'light', label: 'Light', title: 'Lumière & Confiance Corporate', icon: Sun },
    { id: 'festive', label: 'Festif', title: 'Électro-Cobalt Moderne & Festif', icon: Sparkles },
  ];

  return (
    <footer
      className={`no-print relative z-10 border-t py-8 lg:py-10 transition-colors duration-200 ${
        isLight
          ? 'bg-[#e9edf3] border-zinc-300 text-zinc-700'
          : theme === 'eco'
            ? 'bg-[#0a120e]/95 border-emerald-500/20 text-zinc-300'
            : 'bg-[#0e0e0f]/88 border-white/[0.08] text-zinc-300'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        <div>
          <NewsletterSignup />
        </div>

        <div
          className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-7 pb-7 border-b ${
            isLight ? 'border-zinc-300' : 'border-white/[0.08]'
          }`}
        >
          {/* Colonne 1 : Identité & Logo officiel */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg overflow-hidden border border-white/15 bg-[#121212] shrink-0">
                <MediaImage
                  src={PMB_COMPANY.watermarkLogo}
                  alt="Logo officiel PMB GROUP SARL"
                  fallbackTitle="PMB"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <p
                  className={`text-base font-bold tracking-tight ${
                    isLight ? 'text-zinc-900' : 'text-white'
                  }`}
                >
                  {PMB_COMPANY.legalName}
                </p>
                <p
                  className={`text-xs font-mono-tabular mt-0.5 ${
                    isLight ? 'text-zinc-600' : 'text-zinc-400'
                  }`}
                >
                  {PMB_COMPANY.rccm}
                </p>
              </div>
            </div>

            <p
              className={`text-xs sm:text-sm leading-relaxed ${
                isLight ? 'text-zinc-600' : 'text-zinc-400'
              }`}
            >
              Six pôles opérationnels au service de Kinshasa et de l’Import-Export : Shop, Store,
              Transport (Terrestre, Maritime Paquebot & Aérien Avion), Immobilier, Event et
              Fondation.
            </p>

            <div
              className={`flex items-start gap-2 text-xs ${
                isLight ? 'text-zinc-700' : 'text-zinc-300'
              }`}
            >
              <MapPin className="w-4 h-4 text-[#229ED9] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{PMB_COMPANY.fullHeadquartersAddress}</span>
            </div>

            <BusinessHours variant="footer" />
          </div>

          {/* Colonne 2 : Navigation & Espaces */}
          <div className="lg:col-span-3 space-y-3">
            <p className={`text-xs font-semibold ${isLight ? 'text-zinc-900' : 'text-white'}`}>
              Navigation & Branches
            </p>
            <nav
              aria-label="Liens de pied de page"
              className={`grid grid-cols-2 md:grid-cols-1 gap-2.5 text-xs sm:text-sm ${
                isLight ? 'text-zinc-600' : 'text-zinc-400'
              }`}
            >
              <button
                type="button"
                onClick={() => onNavigateHome('carrousel')}
                className={`text-left transition-colors cursor-pointer ${
                  isLight ? 'hover:text-zinc-950' : 'hover:text-white'
                }`}
              >
                Carrousel 3D des 6 branches
              </button>
              <button
                type="button"
                onClick={() => onNavigateHome('services')}
                className={`text-left transition-colors cursor-pointer ${
                  isLight ? 'hover:text-zinc-950' : 'hover:text-white'
                }`}
              >
                6 Divisions opérationnelles
              </button>
              <button
                type="button"
                onClick={() => onNavigateHome('videos-event')}
                className={`text-left transition-colors cursor-pointer ${
                  isLight ? 'hover:text-zinc-950' : 'hover:text-white'
                }`}
              >
                Médiathèque PMB Event
              </button>
              <button
                type="button"
                onClick={onOpenFondationSpace}
                className="text-left font-semibold text-[#D97706] hover:underline cursor-pointer"
              >
                Espace PMB Fondation (4 Piliers)
              </button>
              <button
                type="button"
                onClick={() => onNavigateHome('communaute')}
                className={`text-left transition-colors cursor-pointer ${
                  isLight ? 'hover:text-zinc-950' : 'hover:text-white'
                }`}
              >
                Forum Clients (Q&amp;R)
              </button>
              <button
                type="button"
                onClick={() => onNavigateHome('faq')}
                className={`text-left transition-colors cursor-pointer ${
                  isLight ? 'hover:text-zinc-950' : 'hover:text-white'
                }`}
              >
                Questions Fréquentes (FAQ)
              </button>
              <button
                type="button"
                onClick={() => onNavigateHome('contact')}
                className={`text-left transition-colors cursor-pointer inline-flex items-center gap-2 ${
                  isLight ? 'hover:text-zinc-950' : 'hover:text-white'
                }`}
              >
                <span>Contact & Devis Kinshasa</span>
                {activeQuotesCount > 0 && (
                  <span
                    aria-label={`${activeQuotesCount} ${t.nav.activeQuotesLabel}`}
                    className="inline-flex items-center justify-center min-w-[1.2rem] h-[1.2rem] px-1 rounded-full bg-[#C5B358] text-[#121212] text-[10px] font-bold font-mono-tabular leading-none"
                  >
                    {activeQuotesCount}
                  </span>
                )}
              </button>
            </nav>
          </div>

          {/* Colonne 3 : WhatsApp Universel en 1 clic */}
          <div className="lg:col-span-3 space-y-3">
            <p className={`text-xs font-semibold ${isLight ? 'text-zinc-900' : 'text-white'}`}>
              WhatsApp Universel (Web & Mobile)
            </p>
            <ul className="space-y-2">
              {PMB_COMPANY.phones.map((phone) => (
                <li key={phone.whatsappUrl}>
                  <a
                    href={phone.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-2 text-xs sm:text-sm hover:text-emerald-500 transition-colors font-mono-tabular ${
                      isLight ? 'text-zinc-700' : 'text-zinc-300'
                    }`}
                  >
                    <MessageCircle
                      className="w-3.5 h-3.5 text-emerald-500 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{phone.display}</span>
                    <ExternalLink className="w-3 h-3 text-zinc-500" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
            <div className="pt-2 space-y-2.5">
              <a
                href={`mailto:${PMB_COMPANY.email}`}
                className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#229ED9] hover:underline"
              >
                <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{PMB_COMPANY.email}</span>
              </a>

              <div
                className={`pt-2 border-t space-y-1.5 ${
                  isLight ? 'border-zinc-300' : 'border-white/[0.08]'
                }`}
              >
                <p
                  className={`text-[11px] font-medium truncate ${
                    isLight ? 'text-zinc-600' : 'text-zinc-400'
                  }`}
                >
                  {PMB_COMPANY.officialUrl}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={whatsappShareHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      isLight
                        ? 'bg-emerald-100 hover:bg-emerald-200 border-emerald-300 text-emerald-800'
                        : 'bg-emerald-600/20 hover:bg-emerald-600/30 border-emerald-500/40 text-emerald-300'
                    }`}
                  >
                    <Share2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Partager WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyOfficialUrl()}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      isLight
                        ? 'bg-white border-zinc-300 text-zinc-700 hover:bg-zinc-100'
                        : 'bg-[#18181b] border-white/10 text-zinc-300 hover:text-white'
                    }`}
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400 shrink-0" aria-hidden="true" />
                        <span>Lien copié</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>Copier URL</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Colonne 4 : Paiements Fondation & Admin */}
          <div className="lg:col-span-2 space-y-3">
            <p className={`text-xs font-semibold ${isLight ? 'text-zinc-900' : 'text-white'}`}>
              Canaux PMB Fondation
            </p>
            <div
              className={`space-y-1.5 text-xs ${
                isLight ? 'text-zinc-600' : 'text-zinc-400'
              }`}
            >
              <p
                className={`flex items-center gap-1.5 ${
                  isLight ? 'text-zinc-800' : 'text-zinc-300'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#D97706] shrink-0" aria-hidden="true" />
                <span>Visa & Mastercard</span>
              </p>
              <p>Orange Money RDC</p>
              <p>Airtel Money RDC</p>
              <p>M-Pesa Vodacom RDC</p>
              <p>Virement Bancaire</p>
            </div>

            <div
              className={`pt-3 border-t space-y-2 ${
                isLight ? 'border-zinc-300' : 'border-white/[0.08]'
              }`}
            >
              <button
                type="button"
                onClick={onOpenAdminPortal}
                className="block text-xs font-semibold text-[#229ED9] hover:underline cursor-pointer text-left"
              >
                Dashboard Admin
              </button>
              <button
                type="button"
                onClick={onOpenQaDashboard}
                className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer text-left ${
                  isLight
                    ? 'text-zinc-600 hover:text-[#B45309]'
                    : 'text-zinc-400 hover:text-[#F59E0B]'
                }`}
              >
                <Wrench className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Console QA & Auto-Debug IA</span>
              </button>
              <div className="pt-1">
                <PWAInstallButton compact />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {/* Compte à rebours 2027 + Horloge temps réel Kinshasa/Locale conservés en bas de page */}
          <NewYear2027Countdown variant="compact" />

          {/* Section Aide & Support : raccourcis vers "Comment nous trouver" et FAQ */}
          <section
            id="aide-et-support"
            aria-labelledby="footer-help-support-title"
            className={`rounded-xl border px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
              isLight
                ? 'bg-white border-zinc-300 text-zinc-800'
                : 'bg-[#141416] border-white/10 text-zinc-200'
            }`}
          >
            <div className="space-y-1 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#C5B358]">
                <HelpCircle className="w-4 h-4 text-[#229ED9] shrink-0" aria-hidden="true" />
                <h3
                  id="footer-help-support-title"
                  className={`text-sm sm:text-base font-bold ${
                    isLight ? 'text-zinc-900' : 'text-white'
                  }`}
                >
                  {t.footer.helpSupportTitle}
                </h3>
              </div>
              <p className={`text-xs leading-relaxed ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                {t.footer.helpSupportDesc}
              </p>
            </div>

            <nav
              aria-label={t.footer.helpSupportTitle}
              className="flex flex-wrap items-center gap-2 shrink-0"
            >
              <button
                type="button"
                onClick={() => setFindUsModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#229ED9] hover:bg-[#1c89be] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.footer.findUsGuideBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateHome('faq')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C5B358] hover:bg-[#d5c46a] text-xs font-bold text-[#121212] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.footer.faqShortcutBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateHome('contact')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isLight
                    ? 'bg-zinc-100 hover:bg-zinc-200 border-zinc-300 text-zinc-900'
                    : 'bg-[#1f1f22] hover:bg-[#2a2a2e] border-white/15 text-white'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.footer.contactShortcutBtn}</span>
              </button>
            </nav>
          </section>

          {/* Bloc proéminent : Comment nous trouver sur Google (Recherche & Maps) */}
          <section
            id="trouver-pmb-google"
            aria-labelledby="footer-find-us-title"
            className={`rounded-xl border px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
              isLight
                ? 'bg-white border-zinc-300 text-zinc-800'
                : 'bg-[#141416] border-white/10 text-zinc-200'
            }`}
          >
            <div className="space-y-1 max-w-2xl">
              <p className="text-xs font-medium text-[#229ED9]">
                {t.footer.quickFindKicker}
              </p>
              <h3
                id="footer-find-us-title"
                className={`text-sm sm:text-base font-bold ${
                  isLight ? 'text-zinc-900' : 'text-white'
                }`}
              >
                {t.footer.quickFindTitle}
              </h3>
              <p className={`text-xs leading-relaxed ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                {t.footer.quickFindDesc}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={googleSearchHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#229ED9] hover:bg-[#1c89be] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.footer.googleSearchBtn}</span>
              </a>
              <a
                href={googleMapsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C5B358] hover:bg-[#d5c46a] text-xs font-bold text-[#121212] transition-colors whitespace-nowrap shrink-0"
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.footer.googleMapsBtn}</span>
              </a>
              <button
                type="button"
                onClick={() => setFindUsModalOpen(true)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isLight
                    ? 'bg-zinc-100 hover:bg-zinc-200 border-zinc-300 text-zinc-900'
                    : 'bg-[#1f1f22] hover:bg-[#2a2a2e] border-white/15 text-white'
                }`}
              >
                <span>{t.footer.fullGuideBtn}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </section>

          {isHolidayActive && (
            <div className="rounded-xl border festive-gold-border bg-[#141416] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="font-festive text-sm sm:text-base font-bold text-[#C5B358]">
                  {PMB_HOLIDAY_2027.footerClosingTitle}
                </p>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  {PMB_HOLIDAY_2027.footerClosingMessage}
                </p>
              </div>
              <span className="text-xs font-mono-tabular text-[#C5B358] shrink-0">
                2026 → 2027 · Kinshasa
              </span>
            </div>
          )}

          {/* Sélecteur des 4 Thèmes (Dark, Éco, Light, Festif) + Mentions légales */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
            <p className={`font-mono-tabular ${isLight ? 'text-zinc-600' : 'text-zinc-500'}`}>
              {PMB_COMPANY.rccm} · {PMB_COMPANY.idNat}
            </p>

            <div
              role="group"
              aria-label="Sélecteur de thème du portail"
              className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-lg border ${
                isLight ? 'bg-white border-zinc-300' : 'bg-[#18181b] border-white/10'
              }`}
            >
              {themeOptions.map((opt) => {
                const Icon = opt.icon;
                const active = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.title}
                    aria-pressed={active}
                    onClick={() => setTheme(opt.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#229ED9] text-white'
                        : isLight
                          ? 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100'
                          : 'text-zinc-400 hover:text-white hover:bg-[#262626]'
                    }`}
                  >
                    <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <div className={`text-left md:text-right space-y-0.5 ${isLight ? 'text-zinc-600' : 'text-zinc-500'}`}>
              <p>
                © {new Date().getFullYear()} {PMB_COMPANY.legalName} — {t.footer.rightsReserved}
              </p>
              <p className="font-medium">
                © 2026 Beny Matondo. Tous droits réservés. · Droits réservés aux créateurs du site web.
              </p>
            </div>
          </div>
        </div>
      </div>

      <FindUsOnGoogleModal
        isOpen={findUsModalOpen}
        onClose={() => setFindUsModalOpen(false)}
      />
    </footer>
  );
}
