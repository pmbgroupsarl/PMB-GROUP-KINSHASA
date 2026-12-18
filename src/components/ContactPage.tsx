import { ArrowLeft } from 'lucide-react';
import { usePmbStore } from '../lib/pmbStore';
import { CeoContactShowcase } from './CeoContactShowcase';
import { ContactQuoteSection } from './ContactQuoteSection';

interface ContactPageProps {
  preselectedBranchId: string;
  onBackToHome: () => void;
  onSelectBranch?: (branchId: string) => void;
}

export function ContactPage({
  preselectedBranchId,
  onBackToHome,
  onSelectBranch,
}: ContactPageProps) {
  const { theme } = usePmbStore();
  const isLight = theme === 'light';

  const scrollToForm = () => {
    document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="relative z-10 py-6 lg:py-10 space-y-4">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className={`no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
            isLight
              ? 'bg-white border-zinc-200 text-zinc-900 shadow-sm'
              : 'bg-[#1c1c1e] border-white/10 text-white'
          }`}
        >
          <button
            type="button"
            onClick={onBackToHome}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              isLight
                ? 'bg-slate-50 hover:bg-slate-100 border-zinc-300 text-zinc-800'
                : 'bg-[#121212] hover:bg-[#262626] border-white/15 text-zinc-200 hover:text-white'
            }`}
          >
            <ArrowLeft className="w-4 h-4 text-[#229ED9]" aria-hidden="true" />
            <span>Retour à l’accueil PMB GROUP SARL</span>
          </button>

          <span
            className={`text-xs font-mono-tabular ${
              isLight ? 'text-zinc-600' : 'text-zinc-400'
            }`}
          >
            Contact Officiel · Kinshasa, RDC
          </span>
        </div>
      </div>

      {/* Section principale de présentation de l'entreprise avec photo officielle du CEO */}
      <CeoContactShowcase
        variant="contact-header"
        onOpenQuoteForm={scrollToForm}
        onSelectBranch={onSelectBranch}
      />

      {/* Formulaire de demande de devis et coordonnées détaillées */}
      <div id="contact-form" className="scroll-mt-24">
        <ContactQuoteSection preselectedBranchId={preselectedBranchId} />
      </div>
    </div>
  );
}
