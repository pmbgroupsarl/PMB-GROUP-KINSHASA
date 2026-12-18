import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { BranchItem, PMB_BRANCHES } from '../data/pmbData';
import { BranchIdKey, useI18n } from '../lib/i18n';
import { usePmbStore } from '../lib/pmbStore';
import { MediaImage } from './MediaImage';

interface GlobalServicesExplorerProps {
  onSelectBranch: (branch: BranchItem) => void;
  onEnterFondation: () => void;
}

type ExplorerTab = 'all' | 'catalog' | string;

export function GlobalServicesExplorer({
  onSelectBranch,
  onEnterFondation,
}: GlobalServicesExplorerProps) {
  const { cms, addOrder, currentMember, theme } = usePmbStore();
  const { t } = useI18n();
  const isLight = theme === 'light';
  const [selectedTab, setSelectedTab] = useState<ExplorerTab>('all');
  const [query, setQuery] = useState('');
  const [orderNotice, setOrderNotice] = useState<string | null>(null);

  const filteredBranches = useMemo(() => {
    if (selectedTab === 'catalog') return [];
    const q = query.trim().toLowerCase();
    return PMB_BRANCHES.filter((branch) => {
      if (selectedTab !== 'all' && branch.id !== selectedTab) {
        return false;
      }
      const dynamicServices = cms.branchServices[branch.id] ?? branch.services;
      if (!q) return true;
      return (
        branch.name.toLowerCase().includes(q) ||
        branch.officialMission.toLowerCase().includes(q) ||
        dynamicServices.some((s) => s.toLowerCase().includes(q)) ||
        (branch.transportModes?.some(
          (m) =>
            m.title.toLowerCase().includes(q) ||
            m.description.toLowerCase().includes(q)
        ) ??
          false)
      );
    });
  }, [cms.branchServices, query, selectedTab]);

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cms.catalogArticles;
    return cms.catalogArticles.filter(
      (art) =>
        art.title.toLowerCase().includes(q) ||
        art.description.toLowerCase().includes(q)
    );
  }, [cms.catalogArticles, query]);

  return (
    <section
      id="services"
      className={`no-print py-10 lg:py-14 border-b scroll-mt-20 ${
        isLight ? 'border-zinc-200' : 'border-white/[0.08]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* En-tête vitrine corporate */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#229ED9] mb-2">
              {t.servicesSection.kicker}
            </p>
            <h2
              className={`text-2xl sm:text-4xl font-bold tracking-tight ${
                isLight ? 'text-zinc-900' : 'text-white'
              }`}
            >
              {t.servicesSection.title}
            </h2>
            <p className={`mt-3 text-sm sm:text-base ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
              {t.servicesSection.subtitle}
            </p>
          </div>

          <div className="w-full lg:w-80 relative">
            <label htmlFor="service-search" className="sr-only">
              {t.servicesSection.searchPlaceholder}
            </label>
            <Search
              className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="service-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.servicesSection.searchPlaceholder}
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-[#1c1c1e] text-white placeholder:text-zinc-500 border border-white/10 rounded-lg focus:outline-none focus:border-[#229ED9]"
            />
            {query && (
              <button
                type="button"
                aria-label="Effacer la recherche"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Onglets d'accès rapide aux 6 branches */}
        <div
          role="tablist"
          aria-label={t.servicesSection.allBranches}
          className="flex items-center gap-2 overflow-x-auto pb-2 mb-7"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedTab === 'all'}
            onClick={() => setSelectedTab('all')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedTab === 'all'
                ? 'bg-[#229ED9] text-white'
                : 'bg-[#1c1c1e] text-zinc-300 hover:text-white border border-white/10'
            }`}
          >
            {t.servicesSection.allBranches}
          </button>

          {PMB_BRANCHES.map((branch) => {
            const active = selectedTab === branch.id;
            const branchLabel = t.branches[branch.id as BranchIdKey]?.name || branch.name;
            return (
              <button
                key={branch.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedTab(branch.id)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  active
                    ? 'bg-[#262626] text-white border-[#C5B358]/60'
                    : 'bg-[#1c1c1e] text-zinc-400 hover:text-white border-white/10'
                }`}
              >
                {branch.index}. {branchLabel}
              </button>
            );
          })}

          {cms.catalogArticles.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={selectedTab === 'catalog'}
              onClick={() => setSelectedTab('catalog')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                selectedTab === 'catalog'
                  ? 'bg-[#C5B358] text-[#121212] border-[#C5B358] font-semibold'
                  : 'bg-[#1c1c1e] text-[#C5B358] hover:text-white border-[#C5B358]/30'
              }`}
            >
              {t.servicesSection.catalogTab} ({cms.catalogArticles.length})
            </button>
          )}
        </div>

        {/* Vue Onglet Catalogue Offres */}
        {selectedTab === 'catalog' ? (
          <div className="space-y-6">
            {orderNotice && (
              <p
                role="status"
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs sm:text-sm font-medium ${
                  isLight
                    ? 'border-emerald-600/40 bg-emerald-50 text-emerald-800'
                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{orderNotice}</span>
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredCatalog.map((art) => {
                const artBranch = PMB_BRANCHES.find((b) => b.id === art.branchId);
                return (
                  <div
                    key={art.id}
                    className="h-full rounded-xl bg-[#262626] border border-white/10 p-6 flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                        <span className="font-semibold text-zinc-200 truncate">
                          {artBranch?.name}
                        </span>
                        <span className="font-mono-tabular shrink-0">
                          {art.inStock ? t.servicesSection.available : t.servicesSection.onOrder}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-white leading-snug">{art.title}</h3>
                      <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                        {art.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-4 border-t border-white/[0.08]">
                      <span className="text-sm font-bold font-mono-tabular text-[#C5B358]">
                        {art.priceLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          addOrder({
                            branchId: art.branchId,
                            branchName: artBranch?.name || 'PMB Shop',
                            customerName: currentMember?.fullName || 'Client Site Web',
                            customerContact: currentMember?.phone || '+243',
                            serviceOrArticle: art.title,
                            amountLabel: art.priceLabel,
                            status: 'En attente',
                          });
                          setOrderNotice(
                            `Commande « ${art.title} » enregistrée dans le Dashboard Admin.`
                          );
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#229ED9] hover:bg-[#1b86b9] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.servicesSection.orderBtn}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : filteredBranches.length === 0 ? (
          <div className="rounded-xl bg-[#262626] border border-white/10 p-10 text-center">
            <p className="text-base font-medium text-white">
              {t.servicesSection.emptyTitle} « {query} »
            </p>
            <p className="mt-1 text-sm text-zinc-400">
              {t.servicesSection.emptySubtitle}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedTab('all');
              }}
              className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#229ED9] hover:bg-[#1c89be] rounded-lg transition-colors cursor-pointer"
            >
              {t.servicesSection.resetSearch}
            </button>
          </div>
        ) : (
          /* Vitrine corporate épurée des 6 branches : cartes d'accès rapide vers les pages dédiées */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredBranches.map((branch) => {
              const servicesCount = (cms.branchServices[branch.id] ?? branch.services).length;

              return (
                <article
                  key={branch.id}
                  id={branch.id === 'pmb-event' ? 'pmb-events' : branch.id}
                  className="group h-full scroll-mt-24 rounded-xl bg-[#262626] border border-white/10 hover:border-[#C5B358]/50 overflow-hidden flex flex-col transition-colors duration-200"
                >
                  {/* Visuel de branche + logo officiel */}
                  <div className="relative h-48 shrink-0 overflow-hidden bg-[#1c1c1e]">
                    <MediaImage
                      src={branch.sceneImage}
                      alt={`${branch.name} — ${branch.visualAnalysis}`}
                      fallbackTitle={branch.name}
                      accentColor={branch.accentColor}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#262626] via-[#262626]/35 to-transparent"
                    />

                    <div className="absolute top-4 left-4 w-13 h-13 rounded-lg overflow-hidden border border-white/20 shadow-md bg-[#121212]/90">
                      <MediaImage
                        src={branch.logoImage}
                        alt={`Logo ${branch.name}`}
                        fallbackTitle={branch.shortName}
                        accentColor={branch.accentColor}
                        className="w-full h-full object-cover object-center"
                      />
                    </div>
                  </div>

                  {/* Identité de la branche + accès vers sa page dédiée */}
                  <div className="p-6 flex-1 flex flex-col justify-between gap-6">
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 text-xs text-zinc-400">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: branch.accentColor }}
                          aria-hidden="true"
                        />
                        <span className="font-mono-tabular">{branch.index}</span>
                        <span aria-hidden="true">·</span>
                        <span>{branch.colorName}</span>
                      </div>

                      <h3 className="text-xl font-bold text-white tracking-tight">
                        {t.branches[branch.id as BranchIdKey]?.name || branch.name}
                      </h3>

                      <p className="text-sm text-zinc-300 leading-relaxed line-clamp-2">
                        {t.branches[branch.id as BranchIdKey]?.mission || branch.officialMission}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3">
                      <span className="text-xs text-zinc-400 font-mono-tabular">
                        {servicesCount} {t.hero.servicesCount}
                      </span>

                      <div className="flex items-center gap-2">
                        {branch.id === 'pmb-fondation' ? (
                          <button
                            type="button"
                            onClick={onEnterFondation}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#121212] bg-[#C5B358] hover:bg-[#d5c46a] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span>{t.hero.openFondationSpace}</span>
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSelectBranch(branch)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#18181b] hover:bg-[#229ED9] border border-white/10 hover:border-[#229ED9] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span>Accéder à la branche</span>
                            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
