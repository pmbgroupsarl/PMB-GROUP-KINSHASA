import { ArrowDown, ArrowUp } from 'lucide-react';
import { useI18n } from '../lib/i18n';

interface ScrollNavigationButtonsProps {
  hasBottomWidget?: boolean;
}

export function ScrollNavigationButtons({
  hasBottomWidget = true,
}: ScrollNavigationButtonsProps) {
  const { t } = useI18n();

  const handleScrollTop = () => {
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleScrollBottom = () => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
  };

  return (
    <div
      role="group"
      aria-label={`${t.nav.scrollToTop} / ${t.nav.scrollToBottom}`}
      className={`no-print fixed right-5 z-30 flex flex-col gap-2.5 ${
        hasBottomWidget ? 'bottom-[5.25rem]' : 'bottom-5'
      }`}
    >
      <button
        type="button"
        onClick={handleScrollTop}
        aria-label={t.nav.scrollToTop}
        title={t.nav.scrollToTop}
        className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#262626] hover:bg-[#323236] border border-[#C5B358]/85 text-[#C5B358] shadow-lg shadow-black/50 flex items-center justify-center transition-transform duration-150 hover:scale-105 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5B358]"
      >
        <ArrowUp className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={handleScrollBottom}
        aria-label={t.nav.scrollToBottom}
        title={t.nav.scrollToBottom}
        className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#262626] hover:bg-[#323236] border border-[#C5B358]/85 text-[#C5B358] shadow-lg shadow-black/50 flex items-center justify-center transition-transform duration-150 hover:scale-105 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5B358]"
      >
        <ArrowDown className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
      </button>
    </div>
  );
}
