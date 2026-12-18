import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { usePmbStore } from '../lib/pmbStore';

interface FAQSectionProps {
  embedded?: boolean;
}

export function FAQSection({ embedded = false }: FAQSectionProps) {
  const { cms } = usePmbStore();
  const faqs = cms.faqs;
  const [openId, setOpenId] = useState<string | null>(null);

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const innerContent = (
    <div className="space-y-4">
      {!embedded && (
        <div className="mb-6">
          <p className="text-sm font-medium text-[#F59E0B] mb-1">Support & Informations</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Questions Fréquentes sur PMB Group
          </h2>
        </div>
      )}

      <div className="space-y-2.5">
        {faqs.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div
              key={item.id}
              className="rounded-xl bg-[#1c1c1e]/92 border border-white/10 overflow-hidden transition-colors"
            >
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                aria-expanded={isOpen}
                className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-[#262626]/70 transition-colors cursor-pointer"
              >
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-[#229ED9]">{item.category}</p>
                  <p className="font-semibold text-white text-sm sm:text-base">{item.question}</p>
                </div>

                <span
                  className={`w-8 h-8 rounded-lg border border-white/10 flex items-center justify-center shrink-0 transition-transform duration-200 ${
                    isOpen
                      ? 'rotate-180 bg-[#229ED9] text-white border-[#229ED9]'
                      : 'bg-[#121212] text-zinc-400'
                  }`}
                >
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                </span>
              </button>

              {isOpen && (
                <div className="px-5 pb-4 pt-3 text-zinc-300 text-xs sm:text-sm leading-relaxed border-t border-white/[0.08]">
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  if (embedded) return innerContent;

  return (
    <section
      id="faq"
      className="no-print py-10 lg:py-14 border-b border-white/[0.08] scroll-mt-20"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">{innerContent}</div>
    </section>
  );
}
