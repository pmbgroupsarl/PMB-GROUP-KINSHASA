import { CSSProperties, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { PMB_COMPANY } from '../data/pmbData';
import { useHolidayClock } from '../lib/holidayPhase';
import { useI18n } from '../lib/i18n';
import { usePmbStore } from '../lib/pmbStore';
import { LanguageSelector } from './LanguageSelector';
import { MediaImage } from './MediaImage';
import { PWAInstallButton } from './PWAInstallButton';

export type AppPage = 'home' | 'branch' | 'fondation' | 'contact' | 'admin';

interface HeaderProps {
  activePage: AppPage;
  onNavigateHome: (sectionId?: string) => void;
  onNavigateFondation: () => void;
  onNavigateContact?: () => void;
  onRequestQuote: () => void;
}

const HEADER_SNOW_PARTICLES = [
  { left: '4%', size: 3, gold: true, dur: '5.5s', delay: '0s' },
  { left: '11%', size: 2, gold: false, dur: '6.8s', delay: '1.1s' },
  { left: '19%', size: 3, gold: true, dur: '5.9s', delay: '0.4s' },
  { left: '27%', size: 2, gold: false, dur: '7.2s', delay: '2.3s' },
  { left: '36%', size: 3, gold: true, dur: '6.1s', delay: '1.5s' },
  { left: '45%', size: 2, gold: false, dur: '5.4s', delay: '0.8s' },
  { left: '54%', size: 3, gold: true, dur: '6.6s', delay: '2.0s' },
  { left: '63%', size: 2, gold: false, dur: '5.8s', delay: '0.3s' },
  { left: '72%', size: 3, gold: true, dur: '7.0s', delay: '1.8s' },
  { left: '81%', size: 2, gold: false, dur: '6.2s', delay: '0.9s' },
  { left: '89%', size: 3, gold: true, dur: '5.7s', delay: '2.5s' },
  { left: '95%', size: 2, gold: false, dur: '6.4s', delay: '1.3s' },
] as const;

export function Header({
  activePage,
  onNavigateHome,
  onNavigateFondation,
  onNavigateContact,
  onRequestQuote,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme, activeQuotesCount } = usePmbStore();
  const { phase } = useHolidayClock();
  const { t } = useI18n();

  const isFestiveActive = phase !== 'ended' && theme !== 'eco';
  const isLight = theme === 'light';

  const navItems: {
    id: string;
    label: string;
    isActive?: boolean;
    onClick: () => void;
  }[] = [
    {
      id: 'accueil',
      label: t.nav.home,
      isActive: activePage === 'home',
      onClick: () => onNavigateHome('accueil'),
    },
    {
      id: 'services',
      label: t.nav.branches,
      onClick: () => onNavigateHome('services'),
    },
    {
      id: 'fondation',
      label: t.nav.fondation,
      isActive: activePage === 'fondation',
      onClick: onNavigateFondation,
    },
    {
      id: 'communaute',
      label: t.nav.news,
      onClick: () => onNavigateHome('communaute'),
    },
    {
      id: 'contact',
      label: t.nav.contact,
      isActive: activePage === 'contact',
      onClick: () => (onNavigateContact ? onNavigateContact() : onNavigateHome('contact')),
    },
  ];

  return (
    <header
      className={`no-print sticky top-0 z-40 backdrop-blur-md border-b transition-colors duration-200 ${
        isLight
          ? isFestiveActive
            ? 'bg-white/94 border-[#C5B358]/50 text-zinc-900'
            : 'bg-white/94 border-zinc-200 text-zinc-900'
          : theme === 'eco'
            ? 'bg-[#0d1712]/94 border-emerald-500/20 text-emerald-50'
            : isFestiveActive
              ? 'bg-[#121212]/92 border-[#C5B358]/30 text-white'
              : 'bg-[#121212]/92 border-white/[0.08] text-white'
      }`}
    >
      {/* Chute de neige dorée et blanche subtile (désactivée automatiquement dès le 6 janvier 2027) */}
      {isFestiveActive && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {HEADER_SNOW_PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="pmb-snowflake absolute top-0 rounded-full"
              style={
                {
                  left: p.left,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  backgroundColor: p.gold ? '#C5B358' : isLight ? '#229ED9' : '#FFFFFF',
                  boxShadow: p.gold
                    ? '0 0 6px rgba(197, 179, 88, 0.85)'
                    : '0 0 4px rgba(255,255,255,0.7)',
                  '--snow-dur': p.dur,
                  '--snow-delay': p.delay,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1 : Logotype officiel PMB GROUP SARL + Wordmark sur une ligne */}
        <a
          href="#accueil"
          onClick={(e) => {
            e.preventDefault();
            onNavigateHome('accueil');
          }}
          className={`inline-flex items-center gap-2.5 text-base sm:text-lg font-bold tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5B358] rounded ${
            isLight ? 'text-zinc-900' : 'text-white'
          }`}
        >
          <span className="w-9 h-9 rounded-lg overflow-hidden border border-[#C5B358]/70 ring-1 ring-[#229ED9]/40 bg-[#1c1c1e] shrink-0">
            <MediaImage
              src={PMB_COMPANY.groupLogo}
              alt="Logo PMB GROUP SARL"
              fallbackTitle="PMB"
              className="w-full h-full object-cover object-center"
            />
          </span>
          <span>PMB GROUP SARL</span>
        </a>

        {/* Zone 2 : 5 liens de navigation concis */}
        <nav
          aria-label="Navigation principale"
          className={`hidden lg:flex items-center gap-6 text-sm font-medium ${
            isLight ? 'text-zinc-600' : 'text-zinc-300'
          }`}
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`inline-flex items-center gap-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#229ED9] rounded-sm ${
                item.isActive
                  ? isLight
                    ? 'text-zinc-950 border-[#229ED9]'
                    : 'text-white border-[#229ED9]'
                  : isLight
                    ? 'text-zinc-600 hover:text-zinc-950 border-transparent hover:border-[#229ED9]'
                    : 'text-zinc-300 hover:text-white border-transparent hover:border-[#229ED9]'
              }`}
            >
              <span>{item.label}</span>
              {item.id === 'contact' && activeQuotesCount > 0 && (
                <span
                  aria-label={`${activeQuotesCount} ${t.nav.activeQuotesLabel}`}
                  title={`${activeQuotesCount} ${t.nav.activeQuotesLabel}`}
                  className="inline-flex items-center justify-center min-w-[1.2rem] h-[1.2rem] px-1 rounded-full bg-[#C5B358] text-[#121212] text-[10px] font-bold font-mono-tabular leading-none"
                >
                  {activeQuotesCount}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3 : Sélecteur 20 langues + Action principale unique + menu mobile */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <LanguageSelector />

          <button
            type="button"
            onClick={onRequestQuote}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#229ED9] hover:bg-[#1c89be] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {t.nav.requestQuote}
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className={`lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border transition-colors cursor-pointer ${
              isLight
                ? 'bg-zinc-100 text-zinc-800 hover:text-zinc-950 border-zinc-300'
                : 'bg-[#262626] text-zinc-200 hover:text-white border-white/10'
            }`}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Menu mobile déroulant */}
      {mobileMenuOpen && (
        <div
          className={`lg:hidden border-b px-4 py-4 ${
            isLight
              ? 'bg-white border-zinc-200 text-zinc-900'
              : 'bg-[#18181b] border-white/10 text-zinc-200'
          }`}
        >
          <nav aria-label="Navigation mobile" className="flex flex-col gap-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  item.onClick();
                }}
                className={`px-3 py-2.5 text-left text-sm font-medium rounded-lg transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  item.isActive
                    ? isLight
                      ? 'bg-[#229ED9]/15 text-zinc-950 font-semibold'
                      : 'bg-[#229ED9]/20 text-white'
                    : isLight
                      ? 'text-zinc-800 hover:text-zinc-950 hover:bg-zinc-100'
                      : 'text-zinc-200 hover:text-white hover:bg-[#262626]'
                }`}
              >
                <span>{item.label}</span>
                {item.id === 'contact' && activeQuotesCount > 0 && (
                  <span
                    aria-label={`${activeQuotesCount} ${t.nav.activeQuotesLabel}`}
                    className="inline-flex items-center justify-center min-w-[1.35rem] h-[1.35rem] px-1.5 rounded-full bg-[#C5B358] text-[#121212] text-[11px] font-bold font-mono-tabular leading-none"
                  >
                    {activeQuotesCount}
                  </span>
                )}
              </button>
            ))}
            <div className="mt-2 flex flex-col gap-2">
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onRequestQuote();
                }}
                className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#229ED9] hover:bg-[#1c89be] rounded-lg transition-colors cursor-pointer"
              >
                {t.nav.requestQuote}
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
