import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { BranchItem, PMB_BRANCHES, PMB_COMPANY } from './data/pmbData';
import { I18nProvider } from './lib/i18n';
import { PmbStoreProvider, StrictBranchId, usePmbStore } from './lib/pmbStore';
import { AnalyticsProvider, useAnalytics } from './context/AnalyticsContext';
import { isValidStrictBranchId, normalizeBranchId } from './services/cmsService';
import { AppPage, Header } from './components/Header';
import { HeroCarousel3D } from './components/HeroCarousel3D';
import { GlobalServicesExplorer } from './components/GlobalServicesExplorer';
import { CompactInfoHub, InfoHubTabId } from './components/CompactInfoHub';
import { BranchPageView } from './components/BranchPageView';
import { BranchDetailModal } from './components/BranchDetailModal';
import { CeoContactShowcase } from './components/CeoContactShowcase';
import { ContactPage } from './components/ContactPage';
import { ContactQuoteSection } from './components/ContactQuoteSection';
import { FondationPillarId, FondationSpaceView } from './components/FondationSpaceView';
import { FondationPortalSubTab } from './components/fondation/FondationPortalPillar';
import { Footer } from './components/Footer';
import { PmbChatbotWidget } from './components/PmbChatbotWidget';
import { AdminQADashboardModal } from './components/AdminQADashboardModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { MaintenanceScreen } from './components/MaintenanceScreen';
import { AdminDashboard } from './components/AdminDashboard';
import { ScrollProgressBar } from './components/ScrollProgressBar';
import { ScrollNavigationButtons } from './components/ScrollNavigationButtons';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MediaImage } from './components/MediaImage';
import { startSelfHealingMonitor } from './lib/selfHealingMonitor';

const HUB_SECTION_TO_TAB: Record<string, InfoHubTabId> = {
  communaute: 'agenda',
  'videos-event': 'videos',
  groupe: 'institution',
  faq: 'faq',
};

function extractPathnameSlug(): string {
  if (typeof window === 'undefined') return '';
  return window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
}

function detectInitialBranchId(): StrictBranchId {
  if (typeof window === 'undefined') return 'pmb-shop';
  const pathSlug = extractPathnameSlug();
  if (isValidStrictBranchId(pathSlug)) {
    return normalizeBranchId(pathSlug);
  }
  const hash = window.location.hash.replace(/^#/, '');
  if (hash.startsWith('branch/')) {
    return normalizeBranchId(hash.slice('branch/'.length));
  }
  if (isValidStrictBranchId(hash)) {
    return normalizeBranchId(hash);
  }
  return 'pmb-shop';
}

function detectInitialPage(): AppPage {
  if (typeof window === 'undefined') return 'home';
  const pathSlug = extractPathnameSlug();
  if (pathSlug === 'admin' || window.location.hash.startsWith('#admin')) {
    return 'admin';
  }
  if (pathSlug === 'pmb-fondation' || window.location.hash.startsWith('#fondation')) {
    return 'fondation';
  }
  if (
    pathSlug === 'contact' ||
    window.location.hash === '#contact' ||
    window.location.hash === '#contact-page'
  ) {
    return 'contact';
  }
  if (isValidStrictBranchId(pathSlug)) {
    return 'branch';
  }
  const hash = window.location.hash.replace(/^#/, '');
  if (hash.startsWith('branch/') || isValidStrictBranchId(hash)) {
    return 'branch';
  }
  return 'home';
}

function AppContent() {
  const { maintenance } = usePmbStore();
  const { recordPageVisit } = useAnalytics();
  const [activePage, setActivePage] = useState<AppPage>(detectInitialPage);
  const [selectedBranchId, setSelectedBranchId] = useState<StrictBranchId>(detectInitialBranchId);
  const [fondationPillar, setFondationPillar] = useState<FondationPillarId>('pilier-4');
  const [fondationPortalSubTab, setFondationPortalSubTab] =
    useState<FondationPortalSubTab>('member');

  const [activeCarouselIndex, setActiveCarouselIndex] = useState(0);
  const [infoHubTab, setInfoHubTab] = useState<InfoHubTabId>('agenda');
  const [inspectedBranch, setInspectedBranch] = useState<BranchItem | null>(null);
  const [quoteBranchId, setQuoteBranchId] = useState<string>(PMB_BRANCHES[0].id);
  const [qaDashboardOpen, setQaDashboardOpen] = useState(false);

  useEffect(() => {
    const stopMonitor = startSelfHealingMonitor();
    return () => stopMonitor();
  }, []);

  useEffect(() => {
    if (maintenance.enabled || activePage === 'admin') return;

    if (activePage === 'home') {
      recordPageVisit({
        pageName: 'Accueil',
        branchId: 'group',
        actionLabel: 'Visite portail principal',
      });
    } else if (activePage === 'branch') {
      recordPageVisit({
        pageName: 'Page Branche',
        branchId: selectedBranchId,
        actionLabel: 'Consultation branche dédiée',
      });
    } else if (activePage === 'fondation') {
      recordPageVisit({
        pageName: `PMB Fondation (${fondationPillar})`,
        branchId: 'pmb-fondation',
        actionLabel: 'Navigation espace Fondation',
      });
    } else if (activePage === 'contact') {
      recordPageVisit({
        pageName: 'Contact & Devis',
        branchId: quoteBranchId || 'group',
        actionLabel: 'Ouverture page Contact & Devis',
      });
    }
  }, [
    activePage,
    selectedBranchId,
    fondationPillar,
    quoteBranchId,
    maintenance.enabled,
    recordPageVisit,
  ]);

  useEffect(() => {
    const scrollToHashTarget = (hash: string) => {
      const targetId = hash.replace('#', '');
      if (!targetId) return;
      setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }, 90);
    };

    const syncRoute = () => {
      const pathSlug = extractPathnameSlug();
      const h = window.location.hash;
      const raw = h.replace(/^#/, '');
      if (pathSlug === 'admin' || h.startsWith('#admin')) {
        setActivePage('admin');
      } else if (pathSlug === 'pmb-fondation' || h.startsWith('#fondation')) {
        setActivePage('fondation');
      } else if (pathSlug === 'contact' || h === '#contact' || h === '#contact-page') {
        setActivePage('contact');
      } else if (isValidStrictBranchId(pathSlug)) {
        const nextBranch = normalizeBranchId(pathSlug);
        setSelectedBranchId(nextBranch);
        setActivePage('branch');
      } else if (raw.startsWith('branch/') || isValidStrictBranchId(raw)) {
        const nextBranch = normalizeBranchId(
          raw.startsWith('branch/') ? raw.slice('branch/'.length) : raw
        );
        if (nextBranch === 'pmb-fondation') {
          setActivePage('fondation');
        } else {
          setSelectedBranchId(nextBranch);
          setActivePage('branch');
        }
      } else if (h) {
        setActivePage('home');
        const key = raw;
        if (HUB_SECTION_TO_TAB[key]) {
          setInfoHubTab(HUB_SECTION_TO_TAB[key]);
          scrollToHashTarget('#hub-infos');
        } else {
          scrollToHashTarget(h);
        }
      } else {
        setActivePage('home');
      }
    };

    if (
      window.location.hash &&
      !window.location.hash.startsWith('#fondation') &&
      !window.location.hash.startsWith('#admin') &&
      window.location.hash !== '#contact' &&
      window.location.hash !== '#contact-page'
    ) {
      syncRoute();
    }

    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  const navigateContact = (branchId?: string) => {
    if (branchId) {
      setQuoteBranchId(branchId);
    }
    setInspectedBranch(null);
    setActivePage('contact');
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', '/#contact');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navigateHome = (sectionId?: string) => {
    if (sectionId === 'contact') {
      navigateContact();
      return;
    }
    setActivePage('home');
    setInspectedBranch(null);

    const mappedTab = sectionId ? HUB_SECTION_TO_TAB[sectionId] : undefined;
    if (mappedTab) {
      setInfoHubTab(mappedTab);
    }

    const scrollTargetId = mappedTab ? 'hub-infos' : sectionId;
    if (typeof window !== 'undefined') {
      const hash = sectionId ? `#${sectionId}` : '#accueil';
      window.history.replaceState(null, '', `/${hash}`);
    }
    setTimeout(() => {
      if (scrollTargetId) {
        document.getElementById(scrollTargetId)?.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 60);
  };

  const navigateFondation = (
    pillar: FondationPillarId = 'pilier-4',
    portalSubTab?: FondationPortalSubTab
  ) => {
    setInspectedBranch(null);
    setFondationPillar(pillar);
    if (portalSubTab) {
      setFondationPortalSubTab(portalSubTab);
    }
    setActivePage('fondation');
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `/#fondation/${pillar}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navigateBranch = (branchId: string) => {
    const strictId = normalizeBranchId(branchId);
    if (strictId === 'pmb-fondation') {
      navigateFondation('pilier-4');
      return;
    }
    setInspectedBranch(null);
    setSelectedBranchId(strictId);
    setActivePage('branch');
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `/#branch/${strictId}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navigateAdmin = () => {
    setInspectedBranch(null);
    setActivePage('admin');
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', '/admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleRequestQuoteForBranch = (branchId: string) => {
    navigateContact(branchId);
  };

  const handleJumpToSection = (sectionId: string) => {
    setInspectedBranch(null);
    if (sectionId === 'fondation') {
      navigateFondation('pilier-2');
      return;
    }
    navigateHome(sectionId);
  };

  // Mode Maintenance actif : masquer tout le portail public (sauf Dashboard Admin sur /admin)
  if (maintenance.enabled && activePage !== 'admin') {
    return (
      <>
        <MaintenanceScreen onOpenAdmin={navigateAdmin} />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="pmb-shell-theme relative min-h-screen flex flex-col overflow-x-clip transition-colors duration-200">
      {activePage === 'home' && <ScrollProgressBar />}

      {/* Filigrane de fond global */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden"
      >
        <img
          src={PMB_COMPANY.watermarkLogo}
          alt=""
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          style={{ opacity: 0.2, filter: 'sepia(0.35) saturate(1.25)' }}
          className="w-[min(86vw,780px)] h-auto object-contain select-none opacity-20 mix-blend-screen"
        />
      </div>

      {activePage !== 'admin' && (
        <Header
          activePage={activePage}
          onNavigateHome={navigateHome}
          onNavigateFondation={() => navigateFondation('pilier-4')}
          onNavigateContact={() => navigateContact()}
          onRequestQuote={() => navigateContact()}
        />
      )}

      <main className="relative z-10 flex-1">
        {activePage !== 'admin' && <PWAInstallBanner />}

        {activePage === 'admin' ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-6">
            <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#1c1c1e] border border-white/10 px-5 py-4">
              <div className="flex items-center gap-3">
                <MediaImage
                  src={PMB_COMPANY.groupLogo}
                  alt="Logo PMB GROUP SARL"
                  compact
                  className="w-10 h-10 rounded-lg object-cover border border-[#C5B358]/60"
                />
                <div>
                  <h1 className="text-lg sm:text-xl font-bold text-white">Dashboard Admin</h1>
                  <p className="text-xs text-zinc-400">{PMB_COMPANY.legalName} · Kinshasa</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigateHome('accueil')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#229ED9] hover:bg-[#1b86b9] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {maintenance.enabled
                    ? 'Aperçu Page Maintenance'
                    : 'Retour au portail public'}
                </span>
              </button>
            </div>

            <AdminDashboard onOpenQaDashboard={() => setQaDashboardOpen(true)} />
          </div>
        ) : activePage === 'fondation' ? (
          <FondationSpaceView
            activePillar={fondationPillar}
            onChangePillar={setFondationPillar}
            activePortalSubTab={fondationPortalSubTab}
            onChangePortalSubTab={setFondationPortalSubTab}
            onBackToGroupHome={() => navigateHome('accueil')}
            onOpenQaDashboard={() => setQaDashboardOpen(true)}
          />
        ) : activePage === 'branch' ? (
          <BranchPageView
            branchId={selectedBranchId}
            onBackToHome={() => navigateHome('accueil')}
            onSwitchBranch={navigateBranch}
            onOpenFondationSpace={() => navigateFondation('pilier-4')}
            onRequestQuoteForBranch={handleRequestQuoteForBranch}
            onOpenEventVideos={() => navigateHome('videos-event')}
          />
        ) : activePage === 'contact' ? (
          <ContactPage
            preselectedBranchId={quoteBranchId}
            onBackToHome={() => navigateHome('accueil')}
            onSelectBranch={navigateBranch}
          />
        ) : (
          <>
            <HeroCarousel3D
              activeIndex={activeCarouselIndex}
              onChangeIndex={setActiveCarouselIndex}
              onSelectBranch={(branch) => navigateBranch(branch.id)}
              onEnterFondation={() => navigateFondation('pilier-4')}
              onDonateFondation={() => navigateFondation('pilier-1')}
              onShipTransport={() => handleRequestQuoteForBranch('pmb-transport')}
              onExploreShop={() => navigateBranch('pmb-shop')}
              onExploreAll={() => navigateHome('services')}
              isModalOpen={Boolean(inspectedBranch) || qaDashboardOpen}
            />

            <GlobalServicesExplorer
              onSelectBranch={(branch) => navigateBranch(branch.id)}
              onEnterFondation={() => navigateFondation('pilier-4')}
            />

            <CompactInfoHub
              activeTab={infoHubTab}
              onChangeTab={setInfoHubTab}
              onRequestEventQuote={() => handleRequestQuoteForBranch('pmb-event')}
              onSelectBranchIndex={setActiveCarouselIndex}
            />

            <ContactQuoteSection preselectedBranchId={quoteBranchId} />
          </>
        )}
      </main>

      {activePage !== 'admin' && activePage !== 'contact' && (
        <CeoContactShowcase
          variant="footer-prelude"
          onOpenQuoteForm={() => {
            if (activePage === 'home') {
              document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
            } else {
              navigateContact();
            }
          }}
          onSelectBranch={navigateBranch}
        />
      )}

      {activePage !== 'admin' && (
        <Footer
          onNavigateHome={navigateHome}
          onOpenFondationSpace={() => navigateFondation('pilier-4')}
          onOpenAdminPortal={navigateAdmin}
          onOpenQaDashboard={() => setQaDashboardOpen(true)}
        />
      )}

      {activePage !== 'admin' && <PmbChatbotWidget />}

      <ScrollNavigationButtons hasBottomWidget={activePage !== 'admin'} />

      <BranchDetailModal
        branch={inspectedBranch}
        onClose={() => setInspectedBranch(null)}
        onRequestQuoteForBranch={handleRequestQuoteForBranch}
        onEnterFondation={(pillar) => navigateFondation(pillar || 'pilier-2')}
        onJumpToSection={handleJumpToSection}
      />

      <AdminQADashboardModal
        isOpen={qaDashboardOpen}
        onClose={() => setQaDashboardOpen(false)}
      />

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PmbStoreProvider>
        <AnalyticsProvider>
          <I18nProvider>
            <AppContent />
          </I18nProvider>
        </AnalyticsProvider>
      </PmbStoreProvider>
    </ErrorBoundary>
  );
}
