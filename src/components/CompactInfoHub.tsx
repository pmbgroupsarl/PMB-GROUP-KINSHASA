import { CalendarDays, Film, HelpCircle, Landmark } from 'lucide-react';
import { AgendaForumSection } from './AgendaForumSection';
import { EventVideoShowcase } from './EventVideoShowcase';
import { AboutSection } from './AboutSection';
import { FAQSection } from './FAQSection';
import { PMB_EVENT_VIDEOS } from '../data/pmbData';
import { usePmbStore } from '../lib/pmbStore';

export type InfoHubTabId = 'agenda' | 'videos' | 'institution' | 'faq';

interface CompactInfoHubProps {
  activeTab: InfoHubTabId;
  onChangeTab: (tab: InfoHubTabId) => void;
  onRequestEventQuote: () => void;
  onSelectBranchIndex: (index: number) => void;
}

export function CompactInfoHub({
  activeTab,
  onChangeTab,
  onRequestEventQuote,
  onSelectBranchIndex,
}: CompactInfoHubProps) {
  const { theme } = usePmbStore();
  const isLight = theme === 'light';
  const tabs: {
    id: InfoHubTabId;
    label: string;
    icon: typeof CalendarDays;
  }[] = [
    { id: 'agenda', label: 'Forum Clients Q&R', icon: CalendarDays },
    {
      id: 'videos',
      label: `Médiathèque Events (${PMB_EVENT_VIDEOS.length})`,
      icon: Film,
    },
    { id: 'institution', label: 'Institution & Mentions', icon: Landmark },
    { id: 'faq', label: 'FAQ', icon: HelpCircle },
  ];

  return (
    <section
      id="hub-infos"
      className={`no-print py-10 lg:py-14 border-b scroll-mt-20 ${
        isLight ? 'border-zinc-200' : 'border-white/[0.08]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <p
              className={`text-xs sm:text-sm font-medium mb-1.5 ${
                isLight ? 'text-[#8C6D14]' : 'text-[#C5B358]'
              }`}
            >
              Espace d’Information Corporate
            </p>
            <h2
              className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                isLight ? 'text-zinc-900' : 'text-white'
              }`}
            >
              Forum, Médiathèque, Mentions & FAQ
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Sections d’information PMB GROUP SARL"
            className={`flex items-center gap-1.5 overflow-x-auto pb-1 p-1 rounded-xl border ${
              isLight ? 'bg-white border-zinc-200' : 'bg-[#1c1c1e] border-white/10'
            }`}
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onChangeTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#229ED9] text-white'
                      : isLight
                        ? 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
                        : 'text-zinc-300 hover:text-white hover:bg-[#262626]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2">
          {activeTab === 'agenda' && <AgendaForumSection embedded forumOnly />}
          {activeTab === 'videos' && (
            <EventVideoShowcase embedded onRequestEventQuote={onRequestEventQuote} />
          )}
          {activeTab === 'institution' && (
            <AboutSection embedded onSelectBranchIndex={onSelectBranchIndex} />
          )}
          {activeTab === 'faq' && <FAQSection embedded />}
        </div>
      </div>
    </section>
  );
}
