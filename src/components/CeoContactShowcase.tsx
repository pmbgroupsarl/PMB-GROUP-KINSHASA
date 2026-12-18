import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  FileText,
  Layers,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { PMB_BRANCHES, PMB_COMPANY } from '../data/pmbData';
import { usePmbStore } from '../lib/pmbStore';
import { normalizeBranchId } from '../services/cmsService';
import { BusinessHours } from './BusinessHours';
import { MediaImage } from './MediaImage';

export type CeoTransitionVariant =
  | 'fade-slide-left'
  | 'fade-zoom-in'
  | 'fade-slide-up'
  | 'soft-reveal';

const TRANSITIONS: readonly CeoTransitionVariant[] = [
  'fade-slide-left',
  'fade-zoom-in',
  'fade-slide-up',
  'soft-reveal',
] as const;

const CEO_PHOTO_SRC =
  '/assets/aistudio/Gemini_Generated_Image_2a6db300088791e3_e537928a.jpeg';

const OFFICIAL_SIX_BRANCHES: ReadonlyArray<{ id: string; name: string; color: string }> = [
  { id: 'pmb-shop', name: 'PMB Shop', color: '#D95B5B' },
  { id: 'pmb-event', name: 'PMB Event', color: '#7B1FA2' },
  { id: 'pmb-fondation', name: 'PMB Fondation', color: '#4CAF50' },
  { id: 'pmb-immo', name: 'PMB Immo', color: '#8D6E63' },
  { id: 'pmb-store', name: 'PMB Store', color: '#F9A825' },
  { id: 'pmb-transport', name: 'PMB Transport', color: '#C9C238' },
];

interface CeoContactShowcaseProps {
  /** 'footer-prelude' pour le bas de page (juste avant le footer), 'contact-header' pour la tête de la page Contact */
  variant?: 'footer-prelude' | 'contact-header';
  onOpenQuoteForm?: () => void;
  onSelectBranch?: (branchId: string) => void;
}

export function CeoContactShowcase({
  variant = 'footer-prelude',
  onOpenQuoteForm,
  onSelectBranch,
}: CeoContactShowcaseProps) {
  const { theme } = usePmbStore();
  const isLight = theme === 'light';
  const isEco = theme === 'eco';
  const isFestive = theme === 'festive';

  const containerRef = useRef<HTMLElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Tirage aléatoire d'une des 4 variantes d'animation à chaque montage du composant
  const [activeTransition] = useState<CeoTransitionVariant>(() => {
    const idx = Math.floor(Math.random() * TRANSITIONS.length);
    return TRANSITIONS[idx];
  });

  useEffect(() => {
    if (typeof window === 'undefined') {
      setIsVisible(true);
      return;
    }

    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq?.matches) {
      setReducedMotion(true);
      setIsVisible(true);
      return;
    }

    if (variant === 'contact-header') {
      const raf = window.requestAnimationFrame(() => {
        setIsVisible(true);
      });
      return () => window.cancelAnimationFrame(raf);
    }

    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const node = containerRef.current;
    if (!node) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -32px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [variant]);

  const getColumnTransitionClasses = (column: 'left' | 'right'): string => {
    if (reducedMotion) {
      return 'opacity-100 transform-none';
    }

    const timing =
      column === 'left'
        ? 'transition-all duration-700 ease-out'
        : 'transition-all duration-[750ms] ease-out delay-100';

    if (isVisible) {
      return `${timing} opacity-100 translate-x-0 translate-y-0 scale-100`;
    }

    switch (activeTransition) {
      case 'fade-slide-left':
        return column === 'left'
          ? `${timing} opacity-0 -translate-x-8`
          : `${timing} opacity-0 translate-x-8`;
      case 'fade-zoom-in':
        return `${timing} opacity-0 scale-[0.96]`;
      case 'fade-slide-up':
        return column === 'left'
          ? `${timing} opacity-0 translate-y-6`
          : `${timing} opacity-0 translate-y-9`;
      case 'soft-reveal':
      default:
        return `${timing} opacity-0 translate-y-3 scale-[0.985]`;
    }
  };

  const primaryPhone = PMB_COMPANY.phones[0];

  const cardSurfaceClass = isLight
    ? 'bg-white border-zinc-200/90 text-zinc-900 shadow-xl shadow-slate-200/70'
    : isEco
      ? 'bg-[#13221b] border-emerald-500/25 text-emerald-50 shadow-2xl shadow-black/40'
      : isFestive
        ? 'bg-[#1c1c1e]/95 festive-gold-border text-white shadow-2xl shadow-black/50'
        : 'bg-[#1c1c1e] border-white/10 text-white shadow-2xl shadow-black/45';

  const subSurfaceClass = isLight
    ? 'bg-slate-50 border-zinc-200/80 text-zinc-800'
    : isEco
      ? 'bg-[#0d1712] border-emerald-500/20 text-emerald-50'
      : 'bg-[#121212] border-white/[0.08] text-zinc-200';

  const mutedTextClass = isLight
    ? 'text-zinc-600'
    : isEco
      ? 'text-emerald-200/80'
      : 'text-zinc-400';

  const headingClass = isLight ? 'text-zinc-900' : 'text-white';
  const goldAccentText = isLight ? 'text-[#9a7d22]' : 'text-[#C5B358]';

  const handleQuoteAction = () => {
    if (onOpenQuoteForm) {
      onOpenQuoteForm();
      return;
    }
    const target =
      document.getElementById('contact-form') || document.getElementById('contact');
    target?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      ref={containerRef}
      aria-label="Direction Générale et Coordonnées PMB GROUP SARL"
      data-transition-variant={activeTransition}
      className={`no-print relative z-10 ${
        variant === 'contact-header' ? 'pt-4 pb-8 lg:pb-10' : 'py-10 lg:py-14'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className={`rounded-2xl border p-5 sm:p-8 lg:p-10 overflow-hidden transition-colors duration-200 ${cardSurfaceClass}`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
            {/* Colonne de Gauche : Photo officielle du CEO */}
            <div className={`lg:col-span-5 ${getColumnTransitionClasses('left')}`}>
              <figure className="relative rounded-2xl overflow-hidden shadow-lg border border-[#C5B358]/40 bg-[#121212]">
                <MediaImage
                  src={CEO_PHOTO_SRC}
                  alt="Mbozi Beloti Prisca — CEO, PMB GROUP SARL avec logo officiel en arrière-plan"
                  fallbackTitle="Mbozi Beloti Prisca — CEO"
                  accentColor="#C5B358"
                  className="w-full h-[380px] sm:h-[440px] lg:h-[470px] object-cover object-top"
                  loading="eager"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
                />
                <figcaption className="absolute inset-x-3 bottom-3 rounded-xl bg-black/75 backdrop-blur-md border border-[#C5B358]/45 px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-white leading-tight">
                      Mbozi Beloti Prisca
                    </p>
                    <p className="text-[11px] font-medium text-[#C5B358] mt-0.5">
                      Mbozi Beloti Prisca — CEO, PMB GROUP SARL
                    </p>
                  </div>
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#C5B358]/20 border border-[#C5B358]/45 text-[10px] font-bold text-[#F6E2A5] shrink-0">
                    CEO
                  </span>
                </figcaption>
              </figure>
            </div>

            {/* Colonne de Droite : Toutes les Informations officielles de l'Entreprise */}
            <div className={`lg:col-span-7 space-y-5 ${getColumnTransitionClasses('right')}`}>
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#229ED9]">
                  <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Direction Générale &amp; Identité Officielle</span>
                </div>
                <h2
                  className={`text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight ${headingClass}`}
                >
                  PMB GROUP SARL
                </h2>
                <p className={`text-sm leading-relaxed ${mutedTextClass}`}>
                  Groupe multisectoriel implanté à Kinshasa, pilotant 6 branches opérationnelles au
                  service du commerce, de la logistique, de l’événementiel, du bâtiment et de
                  l’action solidaire en RDC.
                </p>
              </div>

              {/* Identifiants légaux & Siège local */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className={`rounded-xl border p-4 space-y-1.5 ${subSurfaceClass}`}>
                  <p className={`text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5 ${goldAccentText}`}>
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Identifiants légaux</span>
                  </p>
                  <p className={`text-xs sm:text-sm font-mono-tabular font-semibold ${headingClass}`}>
                    RCCM/24-A-04653 · Id. Nat/01-G4701-N52717A
                  </p>
                </div>

                <div className={`rounded-xl border p-4 space-y-1.5 ${subSurfaceClass}`}>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#229ED9] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Siège local (Kinshasa)</span>
                  </p>
                  <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? 'text-zinc-700' : 'text-zinc-200'}`}>
                    Bandal Synkin, Arrêt Station Tshibangu, Réf. Immeuble Vodacom, Croisement des
                    avenues Kisangani et Sundi N°1 — Kinshasa, RDC
                  </p>
                </div>
              </div>

              {/* Horloge temps réel Kinshasa, statut des bureaux physiques & site ouvert 24/7 */}
              <BusinessHours variant="compact" />

              {/* Nos 6 Branches */}
              <div className={`rounded-xl border p-4 space-y-2.5 ${subSurfaceClass}`}>
                <p className={`text-xs font-semibold flex items-center gap-1.5 ${headingClass}`}>
                  <Layers className="w-4 h-4 text-[#229ED9] shrink-0" aria-hidden="true" />
                  <span>Nos 6 Branches</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {OFFICIAL_SIX_BRANCHES.map((branch) => {
                    const matched = PMB_BRANCHES.find(
                      (b) => normalizeBranchId(b.id) === branch.id
                    );
                    const chipClasses = `inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                      isLight
                        ? 'bg-white border-zinc-200 text-zinc-800 hover:border-[#229ED9]'
                        : isEco
                          ? 'bg-[#13221b] border-emerald-500/25 text-emerald-50 hover:border-[#229ED9]'
                          : 'bg-[#1c1c1e] border-white/10 text-zinc-100 hover:border-[#229ED9]'
                    }`;

                    if (onSelectBranch) {
                      return (
                        <button
                          key={branch.id}
                          type="button"
                          onClick={() => onSelectBranch(branch.id)}
                          className={`${chipClasses} cursor-pointer`}
                        >
                          <span
                            className="w-2 h-2 rounded-sm shrink-0"
                            style={{ backgroundColor: matched?.accentColor || branch.color }}
                            aria-hidden="true"
                          />
                          <span>{branch.name}</span>
                        </button>
                      );
                    }

                    return (
                      <span key={branch.id} className={chipClasses}>
                        <span
                          className="w-2 h-2 rounded-sm shrink-0"
                          style={{ backgroundColor: matched?.accentColor || branch.color }}
                          aria-hidden="true"
                        />
                        <span>{branch.name}</span>
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Boutons d'action rapide */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href={primaryPhone.telHref}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#229ED9] hover:bg-[#1b86b9] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Appeler ({primaryPhone.display})</span>
                </a>

                <a
                  href={primaryPhone.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>

                <a
                  href={`mailto:${PMB_COMPANY.email}`}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                    isLight
                      ? 'bg-slate-100 hover:bg-slate-200 border-zinc-300 text-zinc-900'
                      : 'bg-[#262626] hover:bg-[#323236] border-white/15 text-white'
                  }`}
                >
                  <Mail className="w-4 h-4 text-[#229ED9] shrink-0" aria-hidden="true" />
                  <span>E-mail</span>
                </a>

                <button
                  type="button"
                  onClick={handleQuoteAction}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C5B358] hover:bg-[#d4c36b] text-[#121212] text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Formulaire de contact / Devis</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
