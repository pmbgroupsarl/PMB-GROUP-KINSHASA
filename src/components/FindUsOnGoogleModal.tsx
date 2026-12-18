import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, MapPin, Search, ShieldCheck, X } from 'lucide-react';
import { PMB_COMPANY } from '../data/pmbData';
import { usePmbStore } from '../lib/pmbStore';
import { MediaImage } from './MediaImage';

interface FindUsOnGoogleModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const GOOGLE_SEARCH_QUERY = '"PMB GROUP SARL" Kinshasa Bandal Synkin';
const GOOGLE_SITE_QUERY = 'site:pmb-group-sarl-kinshasa.ai.studio';
const GOOGLE_MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  'PMB GROUP SARL Bandal Synkin Arret Station Tshibangu Croisement Kisangani et Sundi Kinshasa RDC'
)}`;
const GOOGLE_SEARCH_URL = `https://www.google.com/search?q=${encodeURIComponent(
  GOOGLE_SEARCH_QUERY
)}`;
const GOOGLE_SITE_SEARCH_URL = `https://www.google.com/search?q=${encodeURIComponent(
  GOOGLE_SITE_QUERY
)}`;

export function FindUsOnGoogleModal({ isOpen, onClose }: FindUsOnGoogleModalProps) {
  const { theme } = usePmbStore();
  const isLight = theme === 'light';
  const [copiedField, setCopiedField] = useState<'query' | 'site' | 'address' | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopy = async (text: string, field: 'query' | 'site' | 'address') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2200);
    } catch {
      setCopiedField(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="find-us-google-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border shadow-2xl p-6 sm:p-8 space-y-6 ${
          isLight
            ? 'bg-white border-zinc-200 text-zinc-800'
            : 'bg-[#18181b] border-white/15 text-zinc-200'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`flex items-start justify-between gap-4 pb-5 border-b ${
            isLight ? 'border-zinc-200' : 'border-white/10'
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <MediaImage
              src={PMB_COMPANY.groupLogo}
              alt="Logo officiel PMB GROUP SARL"
              fallbackTitle="PMB"
              compact
              className="w-12 h-12 rounded-xl object-cover object-center border border-[#C5B358]/50 bg-[#121212] shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#229ED9]">
                Visibilité Locale · Kinshasa, RDC
              </p>
              <h2
                id="find-us-google-title"
                className={`text-xl sm:text-2xl font-bold tracking-tight ${
                  isLight ? 'text-zinc-900' : 'text-white'
                }`}
              >
                Comment trouver PMB GROUP SARL sur Google
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le guide Google"
            className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              isLight
                ? 'bg-zinc-100 hover:bg-zinc-200 border-zinc-300 text-zinc-700'
                : 'bg-[#262626] hover:bg-[#323232] border-white/10 text-zinc-200'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ol className="space-y-5">
          {/* Étape 01 : Recherche Google Search */}
          <li
            className={`rounded-xl border p-5 space-y-3 ${
              isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-[#121212] border-white/10'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-bold">
              <Search className="w-4 h-4 text-[#229ED9] shrink-0" aria-hidden="true" />
              <span className={isLight ? 'text-zinc-900' : 'text-white'}>
                01. Rechercher le portail officiel sur Google Search
              </span>
            </div>
            <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
              Dans Google, saisissez le nom complet accompagné de la commune ou utilisez l’opérateur{' '}
              <span className="font-mono-tabular font-semibold">site:</span> pour afficher
              uniquement nos pages officielles et nos 6 branches (Shop, Store, Transport,
              Immobilier, Events, Fondation).
            </p>

            <div className="space-y-2.5 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <code
                  className={`px-3 py-1.5 rounded-lg border font-mono-tabular ${
                    isLight
                      ? 'bg-white border-zinc-300 text-zinc-900'
                      : 'bg-[#1c1c1e] border-white/10 text-zinc-100'
                  }`}
                >
                  {GOOGLE_SEARCH_QUERY}
                </code>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopy(GOOGLE_SEARCH_QUERY, 'query')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isLight
                        ? 'bg-white hover:bg-zinc-100 border-zinc-300 text-zinc-700'
                        : 'bg-[#262626] hover:bg-[#323232] border-white/10 text-zinc-200'
                    }`}
                  >
                    {copiedField === 'query' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
                        <span>Copié</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Copier</span>
                      </>
                    )}
                  </button>
                  <a
                    href={GOOGLE_SEARCH_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#229ED9] hover:bg-[#1c89be] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Rechercher</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <code
                  className={`px-3 py-1.5 rounded-lg border font-mono-tabular ${
                    isLight
                      ? 'bg-white border-zinc-300 text-zinc-900'
                      : 'bg-[#1c1c1e] border-white/10 text-zinc-100'
                  }`}
                >
                  {GOOGLE_SITE_QUERY}
                </code>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopy(GOOGLE_SITE_QUERY, 'site')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isLight
                        ? 'bg-white hover:bg-zinc-100 border-zinc-300 text-zinc-700'
                        : 'bg-[#262626] hover:bg-[#323232] border-white/10 text-zinc-200'
                    }`}
                  >
                    {copiedField === 'site' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
                        <span>Copié</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Copier</span>
                      </>
                    )}
                  </button>
                  <a
                    href={GOOGLE_SITE_SEARCH_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isLight
                        ? 'bg-white hover:bg-zinc-100 border-zinc-300 text-zinc-800'
                        : 'bg-[#262626] hover:bg-[#323232] border-white/15 text-white'
                    }`}
                  >
                    <span>Vérifier site:</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </li>

          {/* Étape 02 : Recherche sur Google Maps */}
          <li
            className={`rounded-xl border p-5 space-y-3 ${
              isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-[#121212] border-white/10'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-bold">
              <MapPin className="w-4 h-4 text-[#C5B358] shrink-0" aria-hidden="true" />
              <span className={isLight ? 'text-zinc-900' : 'text-white'}>
                02. Localiser nos bureaux sur Google Maps à Kinshasa
              </span>
            </div>
            <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
              Dans l’application Google Maps, recherchez{' '}
              <strong className={isLight ? 'text-zinc-900' : 'text-zinc-200'}>
                PMB GROUP SARL Kinshasa
              </strong>{' '}
              ou utilisez le repère du siège social à Bandalungwa pour lancer l’itinéraire GPS :
            </p>
            <p
              className={`text-xs font-medium leading-relaxed ${
                isLight ? 'text-zinc-700' : 'text-zinc-300'
              }`}
            >
              {PMB_COMPANY.fullHeadquartersAddress}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={GOOGLE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C5B358] hover:bg-[#d5c46a] text-xs font-bold text-[#121212] transition-colors whitespace-nowrap shrink-0"
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Ouvrir dans Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => void handleCopy(PMB_COMPANY.fullHeadquartersAddress, 'address')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isLight
                    ? 'bg-white hover:bg-zinc-100 border-zinc-300 text-zinc-700'
                    : 'bg-[#262626] hover:bg-[#323232] border-white/10 text-zinc-200'
                }`}
              >
                {copiedField === 'address' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
                    <span>Adresse copiée</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Copier l’adresse</span>
                  </>
                )}
              </button>
            </div>
          </li>

          {/* Étape 03 : Vérification d'authenticité */}
          <li
            className={`rounded-xl border p-5 space-y-2.5 ${
              isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-[#121212] border-white/10'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
              <span className={isLight ? 'text-zinc-900' : 'text-white'}>
                03. Vérifier la fiche officielle PMB GROUP SARL
              </span>
            </div>
            <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
              Assurez-vous de retrouver nos identifiants officiels et numéros vérifiés :{' '}
              <span className="font-mono-tabular">
                {PMB_COMPANY.rccm} · {PMB_COMPANY.idNat}
              </span>{' '}
              · WhatsApp {PMB_COMPANY.phones[0].display}.
            </p>
          </li>
        </ol>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg bg-[#229ED9] hover:bg-[#1c89be] text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            Fermer le guide
          </button>
        </div>
      </div>
    </div>
  );
}
