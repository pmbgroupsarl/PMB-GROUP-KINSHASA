import { PointerEvent, TouchEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Gift,
  Maximize2,
  Pause,
  Play,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import {
  BranchItem,
  PMB_BRANCHES,
  PMB_COMPANY,
  PMB_HOLIDAY_2027,
} from '../data/pmbData';
import { useHolidayClock } from '../lib/holidayPhase';
import { BranchIdKey, useI18n } from '../lib/i18n';
import { usePmbStore } from '../lib/pmbStore';
import { MediaImage } from './MediaImage';
import { NewYear2027Countdown } from './NewYear2027Countdown';

interface HeroCarousel3DProps {
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  onSelectBranch: (branch: BranchItem) => void;
  onEnterFondation: () => void;
  onDonateFondation: () => void;
  onShipTransport: () => void;
  onExploreShop: () => void;
  onExploreAll: () => void;
  isModalOpen: boolean;
}

export function HeroCarousel3D({
  activeIndex,
  onChangeIndex,
  onSelectBranch,
  onEnterFondation,
  onDonateFondation,
  onShipTransport,
  onExploreShop,
  onExploreAll,
  isModalOpen,
}: HeroCarousel3DProps) {
  const { cms, theme } = usePmbStore();
  const { phase } = useHolidayClock();
  const { t } = useI18n();
  const isHolidayActive = phase !== 'ended';
  const isLight = theme === 'light';
  const isEco = theme === 'eco';
  const total = PMB_BRANCHES.length;
  const activeBranch = PMB_BRANCHES[activeIndex];
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [showGreetingDetails, setShowGreetingDetails] = useState(false);
  const [showCardModal, setShowCardModal] = useState(false);
  const [parallax, setParallax] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const pointerDownXRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);

  const handlePrev = useCallback(() => {
    onChangeIndex((activeIndex - 1 + total) % total);
  }, [activeIndex, onChangeIndex, total]);

  const handleNext = useCallback(() => {
    onChangeIndex((activeIndex + 1) % total);
  }, [activeIndex, onChangeIndex, total]);

  useEffect(() => {
    if (!isAutoPlaying || isHovered || isModalOpen || showCardModal) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      onChangeIndex((activeIndex + 1) % total);
    }, 5200);

    return () => window.clearInterval(timer);
  }, [activeIndex, isAutoPlaying, isHovered, isModalOpen, onChangeIndex, showCardModal, total]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT'
      ) {
        return;
      }
      if (event.key === 'Escape' && showCardModal) {
        setShowCardModal(false);
        return;
      }
      if (event.key === 'ArrowLeft') {
        handlePrev();
      } else if (event.key === 'ArrowRight') {
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev, showCardModal]);

  const getOffset = (index: number) => {
    let diff = index - activeIndex;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || e.changedTouches.length === 0) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
      didSwipeRef.current = true;
      if (dx < 0) {
        handleNext();
      } else {
        handlePrev();
      }
      window.setTimeout(() => {
        didSwipeRef.current = false;
      }, 150);
    }
  };

  const handleStagePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') {
      pointerDownXRef.current = e.clientX;
    }
  };

  const handleStagePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || pointerDownXRef.current === null) return;
    const dx = e.clientX - pointerDownXRef.current;
    pointerDownXRef.current = null;
    if (Math.abs(dx) > 55) {
      didSwipeRef.current = true;
      if (dx < 0) {
        handleNext();
      } else {
        handlePrev();
      }
      window.setTimeout(() => {
        didSwipeRef.current = false;
      }, 150);
    }
  };

  const handleCenterCardPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setParallax({
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
      active: true,
    });
  };

  const resetParallax = () => {
    setParallax({ x: 0, y: 0, active: false });
  };

  return (
    <section
      id="accueil"
      className={`no-print relative pt-7 pb-10 lg:pt-10 lg:pb-12 overflow-hidden border-b ${
        isLight ? 'border-zinc-200' : 'border-white/[0.08]'
      }`}
    >
      {/* Halo discret aux couleurs de la branche active */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[400px] opacity-20 transition-colors duration-500"
        style={{
          background: `radial-gradient(ellipse 65% 55% at 50% 10%, ${activeBranch.accentColor}, transparent 75%)`,
        }}
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Compte à rebours géant vers 2027 / Célébration 1–5 janv / Masqué dès le 6 janv 2027 */}
        <NewYear2027Countdown />

        {/* Bandeau d'accueil compact avec message dépliable & aperçu visuel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center mb-8">
          <div className="lg:col-span-8 space-y-4">
            <div
              className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-medium ${
                isHolidayActive
                  ? isLight
                    ? 'text-[#8C6D14]'
                    : 'text-[#C5B358]'
                  : 'text-[#229ED9]'
              }`}
            >
              <span>
                {isHolidayActive ? t.hero.holidaySlogan : t.hero.defaultSlogan}
              </span>
              <span aria-hidden="true" className="text-zinc-500">
                ·
              </span>
              <span className={isLight ? 'text-zinc-600' : 'text-zinc-400'}>Kinshasa, RDC</span>
            </div>

            <h1
              className={`text-2xl sm:text-4xl lg:text-[2.65rem] font-bold leading-[1.12] tracking-tight max-w-3xl ${
                isHolidayActive
                  ? isLight
                    ? 'font-festive text-zinc-900'
                    : 'font-festive text-transparent bg-clip-text bg-gradient-to-r from-[#F6E2A5] via-[#C5B358] to-[#F3D58D]'
                  : isLight
                    ? 'text-zinc-900'
                    : 'text-white'
              }`}
            >
              {isHolidayActive ? t.hero.holidayHeadline : t.hero.defaultHeadline}
            </h1>

            {/* Accordéon compact pour le message détaillé */}
            <div>
              <button
                type="button"
                aria-expanded={showGreetingDetails}
                onClick={() => setShowGreetingDetails((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  isLight
                    ? 'text-zinc-700 hover:text-[#229ED9]'
                    : 'text-zinc-300 hover:text-[#C5B358]'
                }`}
              >
                <span>
                  {showGreetingDetails
                    ? t.hero.hidePresentation
                    : isHolidayActive
                      ? t.hero.showGreeting
                      : t.hero.showPresentation}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    showGreetingDetails ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {showGreetingDetails && (
                <p
                  className={`mt-2.5 rounded-lg border p-3.5 text-xs sm:text-sm max-w-2xl leading-relaxed ${
                    isLight
                      ? 'bg-white border-zinc-200 text-zinc-700'
                      : 'bg-[#1c1c1e]/90 border-[#C5B358]/25 text-zinc-300'
                  }`}
                >
                  {t.hero.greetingDetail}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onDonateFondation}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white rounded-lg bg-gradient-to-r from-[#800020] to-[#A61B38] hover:from-[#960A2C] hover:to-[#B82041] border border-[#C5B358]/50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Gift className="w-4 h-4 text-[#F6E2A5] shrink-0" aria-hidden="true" />
                <span>{t.hero.donateFondation}</span>
              </button>

              <button
                type="button"
                onClick={onShipTransport}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#121212] rounded-lg bg-gradient-to-r from-[#E3CF84] to-[#C5B358] hover:from-[#ECD995] hover:to-[#D0BE64] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Truck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.hero.shipTransport}</span>
              </button>

              <button
                type="button"
                onClick={onExploreShop}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white rounded-lg bg-gradient-to-r from-[#229ED9] to-[#1778A8] hover:from-[#29A8E6] hover:to-[#1C89BE] border border-[#C5B358]/35 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {isHolidayActive ? t.hero.holidayShop : t.hero.exploreShop}
                </span>
              </button>

              <button
                type="button"
                onClick={onExploreAll}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium border rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  isLight
                    ? 'text-zinc-800 hover:text-zinc-950 bg-white hover:bg-zinc-100 border-zinc-300'
                    : 'text-zinc-200 hover:text-white bg-[#1c1c1e] hover:bg-[#262626] border-white/15'
                }`}
              >
                <span>{t.hero.branchesBtn}</span>
                <ArrowDown className="w-3.5 h-3.5 text-[#C5B358]" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Carte officielle de Vœux 2027 (visible jusqu'au 5 janv 2027) puis Logo institutionnel */}
          <div className="lg:col-span-4 flex justify-end">
            {isHolidayActive ? (
              <button
                type="button"
                onClick={() => setShowCardModal(true)}
                aria-label="Agrandir la carte de vœux 2027 PMB GROUP SARL"
                className="group relative w-full max-w-[380px] lg:max-w-none aspect-video rounded-xl overflow-hidden border festive-gold-border bg-[#0B1420] shadow-xl cursor-pointer"
              >
                <MediaImage
                  src={PMB_HOLIDAY_2027.greetingCardImage}
                  alt="Carte officielle PMB GROUP SARL — Joyeuses Fêtes & Bonne Année 2027"
                  fallbackTitle="PMB GROUP SARL 2027"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/75 border border-[#C5B358]/50 text-[11px] font-medium text-[#F6E2A5]">
                  <Maximize2 className="w-3 h-3" aria-hidden="true" />
                  <span>Vœux 2027</span>
                </span>
              </button>
            ) : (
              <div className="relative pmb-logo-sheen w-full max-w-[340px] lg:max-w-none aspect-video rounded-xl overflow-hidden border border-white/15 bg-[#1b1b1e] shadow-xl">
                <MediaImage
                  src={PMB_COMPANY.metallicLogo3d}
                  alt="Logo officiel 3D PMB GROUP SARL"
                  fallbackTitle="PMB GROUP SARL"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>
        </div>

        {/* Carrousel 3D compact avec profondeur, parallaxe au survol & swipe tactile */}
        <div
          id="carrousel"
          className="scroll-mt-24"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => {
            setIsHovered(false);
            resetParallax();
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div
              className={`flex items-center gap-2.5 text-xs sm:text-sm ${
                isLight ? 'text-zinc-600' : 'text-zinc-400'
              }`}
            >
              <span className="relative pmb-logo-sheen w-9 h-6 rounded overflow-hidden border border-[#C5B358]/40 bg-[#18181b] shrink-0">
                <MediaImage
                  src={PMB_COMPANY.metallicLogo3d}
                  alt=""
                  fallbackTitle="PMB"
                  className="w-full h-full object-cover"
                />
              </span>
              <span className={`font-semibold ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                {t.hero.carouselTitle}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {activeBranch.index} / 0{total}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsAutoPlaying((prev) => !prev)}
                aria-pressed={isAutoPlaying}
                className={`inline-flex items-center gap-1.5 px-3 h-10 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isLight
                    ? 'bg-white hover:bg-slate-100 text-zinc-800 border-zinc-300'
                    : isEco
                      ? 'bg-[#13221b] hover:bg-[#1a2f25] text-emerald-100 border-emerald-500/25'
                      : 'bg-[#1c1c1e] hover:bg-[#262626] text-zinc-200 border-white/10'
                }`}
              >
                {isAutoPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.hero.pause}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.hero.play}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handlePrev}
                aria-label={t.hero.prevBranch}
                className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border transition-colors cursor-pointer ${
                  isLight
                    ? 'bg-white hover:bg-slate-100 text-zinc-900 border-zinc-300'
                    : isEco
                      ? 'bg-[#13221b] hover:bg-[#1a2f25] text-emerald-50 border-emerald-500/25'
                      : 'bg-[#262626] hover:bg-[#323232] text-white border-white/10'
                }`}
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label={t.hero.nextBranch}
                className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border transition-colors cursor-pointer ${
                  isLight
                    ? 'bg-white hover:bg-slate-100 text-zinc-900 border-zinc-300'
                    : isEco
                      ? 'bg-[#13221b] hover:bg-[#1a2f25] text-emerald-50 border-emerald-500/25'
                      : 'bg-[#262626] hover:bg-[#323232] text-white border-white/10'
                }`}
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            className="carousel-stage relative h-[330px] sm:h-[370px] w-full flex items-center justify-center select-none touch-pan-y"
            style={{ perspective: '1200px', transformStyle: 'preserve-3d' }}
            role="region"
            aria-roledescription="carrousel"
            aria-label="Les six branches de PMB GROUP SARL"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onPointerDown={handleStagePointerDown}
            onPointerUp={handleStagePointerUp}
          >
            {PMB_BRANCHES.map((branch, index) => {
              const offset = getOffset(index);
              const absOffset = Math.abs(offset);
              const isCenter = offset === 0;
              const isVisible = absOffset <= 2;

              if (!isVisible) return null;

              const translateX = isCenter ? 0 : absOffset === 1 ? offset * 255 : offset * 395;
              const translateZ = isCenter ? 80 : absOffset === 1 ? -100 : -210;
              const baseRotateY = isCenter ? 0 : absOffset === 1 ? offset * -22 : offset * -30;
              const tiltY = isCenter && parallax.active ? parallax.x * 4 : 0;
              const tiltX = isCenter && parallax.active ? -parallax.y * 3.2 : 0;
              const scale = isCenter ? 1 : absOffset === 1 ? 0.85 : 0.68;
              const opacity = isCenter ? 1 : absOffset === 1 ? 0.76 : 0.34;
              const zIndex = 30 - absOffset * 10;

              const dynamicShadow = isCenter
                ? isLight
                  ? `0 28px 55px -16px rgba(15, 23, 42, 0.38), 0 0 28px -8px ${branch.accentColor}55`
                  : `0 30px 64px -15px rgba(0, 0, 0, 0.82), 0 0 32px -10px ${branch.accentColor}50`
                : absOffset === 1
                  ? isLight
                    ? '0 16px 32px -14px rgba(15, 23, 42, 0.25)'
                    : '0 18px 36px -14px rgba(0, 0, 0, 0.62)'
                  : '0 10px 22px -12px rgba(0, 0, 0, 0.42)';

              return (
                <article
                  key={branch.id}
                  onPointerMove={isCenter ? handleCenterCardPointerMove : undefined}
                  onPointerLeave={isCenter ? resetParallax : undefined}
                  onClick={() => {
                    if (didSwipeRef.current) return;
                    if (isCenter) {
                      if (branch.id === 'pmb-fondation') {
                        onEnterFondation();
                      } else {
                        onSelectBranch(branch);
                      }
                    } else {
                      onChangeIndex(index);
                    }
                  }}
                  style={{
                    transform: `translate3d(${translateX}px, 0, ${translateZ}px) scale(${scale}) rotateX(${tiltX}deg) rotateY(${baseRotateY + tiltY}deg)`,
                    opacity,
                    zIndex,
                    boxShadow: dynamicShadow,
                  }}
                  className={`carousel-card-3d absolute w-[88%] max-w-[640px] h-[300px] sm:h-[340px] rounded-xl overflow-hidden bg-[#262626] border cursor-pointer ${
                    isCenter
                      ? 'festive-gold-border'
                      : 'border-white/15 hover:border-[#C5B358]/50'
                  }`}
                >
                  <div
                    className="w-full h-full transition-transform duration-300 ease-out"
                    style={{
                      transform:
                        isCenter && parallax.active
                          ? `translate3d(${-parallax.x * 10}px, ${-parallax.y * 7}px, 0) scale(1.06)`
                          : 'translate3d(0, 0, 0) scale(1.01)',
                    }}
                  >
                    <MediaImage
                      src={branch.sceneImage}
                      alt={`${branch.name} — ${branch.visualAnalysis}`}
                      fallbackTitle={branch.name}
                      accentColor={branch.accentColor}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#121212] via-[#121212]/65 to-black/15"
                  />

                  <div className="absolute inset-0 p-5 sm:p-6 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-4">
                      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg overflow-hidden border border-white/15 shrink-0 bg-[#121212]/80">
                        <MediaImage
                          src={branch.logoImage}
                          alt={`Logo officiel ${branch.name}`}
                          fallbackTitle={branch.shortName}
                          accentColor={branch.accentColor}
                          className="w-full h-full object-cover object-center"
                        />
                      </div>

                      <div className="text-right text-xs text-zinc-300">
                        <span
                          className="inline-block w-2.5 h-2.5 rounded-sm align-middle mr-1.5"
                          style={{ backgroundColor: branch.accentColor }}
                          aria-hidden="true"
                        />
                        <span className="font-mono-tabular">
                          {branch.index}. {t.branches[branch.id as BranchIdKey]?.name || branch.name}
                        </span>
                      </div>
                    </div>

                    <div>
                      <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                        {t.branches[branch.id as BranchIdKey]?.name || branch.name}
                      </h2>
                      <p className="mt-1.5 text-xs sm:text-sm text-zinc-200 max-w-xl line-clamp-2">
                        {t.branches[branch.id as BranchIdKey]?.mission || branch.officialMission}
                      </p>

                      {isCenter && (
                        <div className="mt-3 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
                          <span className="text-xs text-zinc-300 font-mono-tabular">
                            {(cms.branchServices[branch.id] ?? branch.services).length}{' '}
                            {t.hero.servicesCount}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (branch.id === 'pmb-fondation') {
                                onEnterFondation();
                              } else {
                                onSelectBranch(branch);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#121212] rounded-lg transition-transform duration-150 hover:scale-[1.02] cursor-pointer whitespace-nowrap"
                            style={{ backgroundColor: branch.accentColor }}
                          >
                            <span>
                              {branch.id === 'pmb-fondation'
                                ? t.hero.openFondationSpace
                                : t.hero.detailSheet}
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Indicateurs de pagination du carrousel */}
          <div
            className="mt-3 flex items-center justify-center gap-2"
            role="tablist"
            aria-label="Indicateurs des 6 branches"
          >
            {PMB_BRANCHES.map((branch, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={branch.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Afficher ${branch.name}`}
                  onClick={() => onChangeIndex(idx)}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    isActive
                      ? 'w-7'
                      : isLight
                        ? 'w-2 bg-zinc-300 hover:bg-zinc-400'
                        : 'w-2 bg-white/25 hover:bg-white/45'
                  }`}
                  style={isActive ? { backgroundColor: branch.accentColor } : undefined}
                />
              );
            })}
          </div>

          {/* Barre sélectrice directe des 6 branches */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {PMB_BRANCHES.map((branch, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={branch.id}
                  type="button"
                  onClick={() => onChangeIndex(idx)}
                  aria-current={isActive ? 'true' : 'false'}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-left border transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? isLight
                        ? 'bg-white text-zinc-950 border-[#C5B358] shadow-sm'
                        : 'bg-[#262626] text-white border-[#C5B358]/50'
                      : isLight
                        ? 'bg-white/75 text-zinc-600 hover:text-zinc-950 border-zinc-200 hover:border-zinc-300'
                        : isEco
                          ? 'bg-[#13221b] text-emerald-200/80 hover:text-white border-emerald-500/20 hover:border-emerald-500/40'
                          : 'bg-[#18181b] text-zinc-400 hover:text-zinc-200 border-white/[0.07] hover:border-white/15'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: branch.accentColor }}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-medium truncate">
                    {branch.index}. {t.branches[branch.id as BranchIdKey]?.shortName || branch.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Modal Carte de Vœux 2027 grand format */}
      {showCardModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Carte officielle de Vœux 2027 PMB GROUP SARL"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setShowCardModal(false)}
        >
          <div
            className="relative w-full max-w-4xl rounded-2xl overflow-hidden border festive-gold-border bg-[#0B1420] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Fermer la carte"
              onClick={() => setShowCardModal(false)}
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-lg bg-black/75 text-white hover:bg-black flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <MediaImage
              src={PMB_HOLIDAY_2027.greetingCardImage}
              alt="Carte officielle PMB GROUP SARL — Joyeuses Fêtes & Bonne Année 2027"
              fallbackTitle="PMB GROUP SARL 2027"
              className="w-full aspect-video object-contain bg-[#0B1420]"
            />
          </div>
        </div>
      )}
    </section>
  );
}
