import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { PMB_BRANCHES, PMB_COMPANY, PMB_EVENT_VIDEOS } from '../data/pmbData';
import { MediaImage } from './MediaImage';

interface AboutSectionProps {
  onSelectBranchIndex: (index: number) => void;
  embedded?: boolean;
}

export function AboutSection({ onSelectBranchIndex, embedded = false }: AboutSectionProps) {
  const [showMore, setShowMore] = useState(false);

  const content = (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Colonne gauche : Mentions légales essentielles */}
        <div className="lg:col-span-7 rounded-xl bg-[#1c1c1e] border border-white/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
            <h3 className="text-base sm:text-lg font-bold text-white">
              Identité & Mentions Légales
            </h3>
            <span className="text-xs font-mono-tabular text-[#C5B358]">Kinshasa, RDC</span>
          </div>

          <dl className="divide-y divide-white/[0.08] text-xs sm:text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 px-5 py-3">
              <dt className="text-zinc-400 font-medium">Raison Sociale</dt>
              <dd className="sm:col-span-2 text-white font-semibold">{PMB_COMPANY.legalName}</dd>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 px-5 py-3">
              <dt className="text-zinc-400 font-medium">Registre de Commerce</dt>
              <dd className="sm:col-span-2 text-zinc-100 font-mono-tabular">{PMB_COMPANY.rccm}</dd>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 px-5 py-3">
              <dt className="text-zinc-400 font-medium">Identification Nationale</dt>
              <dd className="sm:col-span-2 text-zinc-100 font-mono-tabular">{PMB_COMPANY.idNat}</dd>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 px-5 py-3">
              <dt className="text-zinc-400 font-medium">Siège Social</dt>
              <dd className="sm:col-span-2 text-zinc-200 leading-relaxed">
                <span className="block font-medium text-white">
                  {PMB_COMPANY.headquartersPlace}
                </span>
                <span className="text-zinc-400">{PMB_COMPANY.headquartersReference}</span>
              </dd>
            </div>
          </dl>

          {/* Accordéon Voir plus / Réduire pour le texte institutionnel long */}
          <div className="border-t border-white/[0.08] px-5 py-3 bg-[#141416]">
            <button
              type="button"
              aria-expanded={showMore}
              onClick={() => setShowMore((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#229ED9] hover:underline cursor-pointer"
            >
              <span>
                {showMore ? 'Réduire la présentation du groupe' : 'Voir plus : Présentation du groupe'}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  showMore ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {showMore && (
              <p className="mt-3 text-xs sm:text-sm text-zinc-300 leading-relaxed">
                Enregistrée en République Démocratique du Congo, la société{' '}
                <strong className="text-white font-semibold">{PMB_COMPANY.legalName}</strong>{' '}
                fédère six divisions complémentaires à Kinshasa : connectivité numérique (PMB Shop),
                distribution alimentaire et import-export (PMB Store), mobilité multimodale (PMB
                Transport), bâtiment et rénovation (PMB Immobilier), production audiovisuelle et
                écrans LED (PMB Events) ainsi que solidarité sociale (PMB Fondation).
              </p>
            )}
          </div>
        </div>

        {/* Colonne droite : Logo officiel & chiffres clés compacts */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center gap-4 rounded-xl bg-[#1c1c1e] border border-white/10 p-4">
            <div className="w-20 h-20 rounded-lg overflow-hidden border border-[#C5B358]/60 bg-[#121212] shrink-0">
              <MediaImage
                src={PMB_COMPANY.groupLogo}
                alt="Logo officiel de PMB GROUP SARL"
                fallbackTitle={PMB_COMPANY.legalName}
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div>
              <p className="text-xs text-zinc-400">Emblème officiel</p>
              <p className="text-base font-bold text-white">{PMB_COMPANY.legalName}</p>
              <button
                type="button"
                onClick={() => {
                  onSelectBranchIndex(0);
                  document.getElementById('carrousel')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="mt-1.5 text-xs font-semibold text-[#229ED9] hover:underline cursor-pointer"
              >
                Revenir au carrousel 3D
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg bg-[#1c1c1e] border border-white/10 p-3.5 text-center">
              <p className="text-xl font-bold text-white font-mono-tabular">06</p>
              <p className="text-[11px] text-zinc-400 mt-0.5">Branches</p>
            </div>
            <div className="rounded-lg bg-[#1c1c1e] border border-white/10 p-3.5 text-center">
              <p className="text-xl font-bold text-white font-mono-tabular">
                {PMB_BRANCHES.reduce((acc, b) => acc + b.services.length, 0)}
              </p>
              <p className="text-[11px] text-zinc-400 mt-0.5">Prestations</p>
            </div>
            <div className="rounded-lg bg-[#1c1c1e] border border-white/10 p-3.5 text-center">
              <p className="text-xl font-bold text-white font-mono-tabular">
                {PMB_EVENT_VIDEOS.length}
              </p>
              <p className="text-[11px] text-zinc-400 mt-0.5">Vidéos LED</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (embedded) return content;

  return (
    <section
      id="groupe"
      className="no-print py-10 lg:py-14 border-b border-white/[0.08] scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">{content}</div>
    </section>
  );
}
