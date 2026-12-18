import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { SUPPORTED_LANGUAGES, useI18n } from '../lib/i18n';
import { usePmbStore } from '../lib/pmbStore';

export function LanguageSelector() {
  const { language, setLanguage, t, currentLanguageOption } = useI18n();
  const { theme } = usePmbStore();
  const isLight = theme === 'light';
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const drcLanguages = SUPPORTED_LANGUAGES.filter((item) => item.group === 'drc');
  const intlLanguages = SUPPORTED_LANGUAGES.filter((item) => item.group === 'intl');

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t.nav.languageLabel}: ${currentLanguageOption.nativeName}`}
        className={`inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#229ED9] ${
          isLight
            ? 'bg-zinc-100 hover:bg-zinc-200 border-zinc-300 text-zinc-900'
            : 'bg-[#1c1c1e] hover:bg-[#262626] border-white/15 text-zinc-100'
        }`}
      >
        <Globe className="w-3.5 h-3.5 text-[#229ED9] shrink-0" aria-hidden="true" />
        <span className="font-mono-tabular uppercase">{currentLanguageOption.code}</span>
        <span className="hidden xl:inline text-[11px] font-medium opacity-80 max-w-[90px] truncate">
          · {currentLanguageOption.nativeName}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 opacity-75 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t.nav.languageLabel}
          className={`absolute right-0 mt-2 w-72 max-h-[75vh] overflow-y-auto rounded-xl border shadow-2xl p-2 z-50 space-y-2 ${
            isLight
              ? 'bg-white border-zinc-200 text-zinc-900'
              : 'bg-[#18181b] border-white/15 text-zinc-100'
          }`}
        >
          {/* 4 Langues Nationales RDC en tête */}
          <div>
            <p className="px-2.5 py-1 text-[11px] font-bold text-[#C5B358]">
              {t.nav.drcGroupLabel}
            </p>
            <div className="space-y-0.5">
              {drcLanguages.map((opt) => {
                const selected = opt.code === language;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      setLanguage(opt.code);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer text-left ${
                      selected
                        ? 'bg-[#229ED9] text-white font-semibold'
                        : isLight
                          ? 'hover:bg-zinc-100 text-zinc-800'
                          : 'hover:bg-[#262626] text-zinc-200'
                    }`}
                  >
                    <span className="truncate">{opt.nativeName}</span>
                    <span className="inline-flex items-center gap-1.5 shrink-0">
                      <span
                        className={`font-mono-tabular text-[11px] uppercase ${
                          selected ? 'text-white/90' : 'text-zinc-400'
                        }`}
                      >
                        {opt.code}
                      </span>
                      {selected && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className={`border-t pt-2 ${isLight ? 'border-zinc-200' : 'border-white/10'}`}
          >
            <p className="px-2.5 py-1 text-[11px] font-bold text-[#229ED9]">
              {t.nav.intlGroupLabel}
            </p>
            <div className="space-y-0.5">
              {intlLanguages.map((opt) => {
                const selected = opt.code === language;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      setLanguage(opt.code);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer text-left ${
                      selected
                        ? 'bg-[#229ED9] text-white font-semibold'
                        : isLight
                          ? 'hover:bg-zinc-100 text-zinc-800'
                          : 'hover:bg-[#262626] text-zinc-200'
                    }`}
                  >
                    <span className="truncate">{opt.nativeName}</span>
                    <span className="inline-flex items-center gap-1.5 shrink-0">
                      <span
                        className={`font-mono-tabular text-[11px] uppercase ${
                          selected ? 'text-white/90' : 'text-zinc-400'
                        }`}
                      >
                        {opt.code}
                      </span>
                      {selected && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
