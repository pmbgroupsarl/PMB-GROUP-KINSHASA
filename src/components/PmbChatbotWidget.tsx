import { FormEvent, useRef, useState } from 'react';
import { ExternalLink, MessageCircle, Send, X } from 'lucide-react';
import { PMB_COMPANY } from '../data/pmbData';
import { useHolidayClock } from '../lib/holidayPhase';
import { monitoredFetch } from '../lib/selfHealingMonitor';
import { MediaImage } from './MediaImage';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

const QUICK_PROMPTS = [
  'Comment payer par M-Pesa ou Visa ?',
  'Tarifs & transport Paquebot / Avion',
  'Adhérer à PMB Fondation',
  'Coordonnées siège Kinshasa',
];

function SantaHatBadge() {
  return (
    <svg
      viewBox="0 0 32 24"
      aria-hidden="true"
      className="w-5 h-4 -mt-3 -ml-1 drop-shadow-sm pointer-events-none"
    >
      <path d="M5 18 C7 7, 17 2, 26 8 C23 11, 21 14, 21 18 Z" fill="#B91C1C" />
      <circle cx="27" cy="9" r="3" fill="#FFFFFF" />
      <rect x="3" y="16" width="20" height="4.5" rx="2.25" fill="#F8FAFC" />
    </svg>
  );
}

function WhatsAppBaubleButton({ festive }: { festive: boolean }) {
  if (!festive) {
    return (
      <a
        href={PMB_COMPANY.phones[0].whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contacter PMB GROUP SARL sur WhatsApp"
        title="WhatsApp Direct PMB GROUP SARL"
        className="group relative inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-600 hover:bg-emerald-500 border border-white/25 shadow-xl shadow-black/50 hover:scale-105 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
      >
        <MessageCircle className="w-5 h-5 text-white" aria-hidden="true" />
      </a>
    );
  }

  return (
    <a
      href={PMB_COMPANY.phones[0].whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contacter PMB GROUP SARL sur WhatsApp (Édition Fêtes)"
      title="WhatsApp Direct PMB GROUP SARL"
      className="group relative inline-flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br from-[#B91C1C] via-[#800020] to-[#580016] border-2 border-[#C5B358] shadow-xl shadow-black/60 hover:scale-105 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5B358]"
    >
      {/* Attache dorée de boule de Noël */}
      <span
        aria-hidden="true"
        className="absolute -top-2 left-1/2 -translate-x-1/2 w-3.5 h-2 rounded-t-sm bg-gradient-to-b from-[#F6E2A5] to-[#C5B358] border border-[#8E7A32]"
      />
      {/* Reflet subtil sur la boule */}
      <span
        aria-hidden="true"
        className="absolute top-1.5 left-2 w-2.5 h-2.5 rounded-full bg-white/25 blur-[1px]"
      />
      {/* Logo WhatsApp blanc */}
      <svg viewBox="0 0 24 24" aria-hidden="true" className="w-5 h-5 text-white fill-current">
        <path d="M12.03 2a9.97 9.97 0 0 0-8.48 15.22L2.3 21.8l4.72-1.24A9.97 9.97 0 1 0 12.03 2Zm0 18.2a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-2.8.74.75-2.73-.2-.31a8.22 8.22 0 1 1 6.73 3.62Zm4.5-6.15c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.17.25-.63.8-.78.96-.14.17-.29.19-.54.06a6.7 6.7 0 0 1-1.97-1.22 7.4 7.4 0 0 1-1.36-1.7c-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.3-.22.25-.86.84-.86 2.05s.88 2.38 1 2.54c.13.17 1.73 2.65 4.2 3.71.59.25 1.05.4 1.4.51.59.19 1.13.16 1.55.1.47-.07 1.46-.6 1.67-1.17.2-.58.2-1.07.14-1.17-.06-.1-.23-.17-.47-.29Z" />
      </svg>
    </a>
  );
}

export function PmbChatbotWidget() {
  const { phase } = useHolidayClock();
  const isHolidayActive = phase !== 'ended';
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'model',
      text: isHolidayActive
        ? 'Bonjour et Joyeuses Fêtes ! Je suis l’assistant intelligent de PMB GROUP SARL. Comment puis-je vous orienter parmi nos 6 divisions, nos paiements Mobile Money / Carte ou l’adhésion à PMB Fondation ?'
        : 'Bonjour ! Je suis l’assistant intelligent de PMB GROUP SARL. Comment puis-je vous orienter parmi nos 6 divisions, nos paiements Mobile Money / Carte ou l’adhésion à PMB Fondation ?',
    },
  ]);

  const listEndRef = useRef<HTMLDivElement | null>(null);

  const sendPrompt = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    setTimeout(() => {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 40);

    try {
      const res = await monitoredFetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          history: messages
            .filter((m) => m.id !== 'welcome')
            .map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Réponse indisponible pour le moment.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: data.reply!,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          text:
            err instanceof Error
              ? err.message
              : 'Service momentanément indisponible. Vous pouvez joindre nos équipes directement sur WhatsApp.',
        },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => {
        listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  return (
    <div className="no-print fixed bottom-5 right-5 z-40 flex items-end gap-3">
      {!isOpen && <WhatsAppBaubleButton festive={isHolidayActive} />}

      {isOpen ? (
        <section
          aria-label="Assistant client PMB GROUP SARL"
          className={`w-[min(92vw,390px)] h-[min(76vh,540px)] rounded-2xl bg-[#18181b] border shadow-2xl flex flex-col overflow-hidden ${
            isHolidayActive ? 'festive-gold-border' : 'border-white/15'
          }`}
        >
          {/* En-tête du widget avec logo 3D officiel PMB GROUP SARL */}
          <div className="px-4 py-3.5 bg-[#262626] border-b border-[#C5B358]/30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-10 h-10 shrink-0">
                {isHolidayActive && (
                  <span className="absolute -top-2 -left-1 z-10">
                    <SantaHatBadge />
                  </span>
                )}
                <div className="w-10 h-10 rounded-full overflow-hidden border border-[#C5B358]/80 ring-1 ring-[#229ED9]/50 bg-[#121212]">
                  <MediaImage
                    src="/logo-pmb.jpeg"
                    alt="Logo PMB GROUP SARL"
                    fallbackTitle="PMB"
                    compact
                    className="w-full h-full object-cover object-center"
                  />
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">
                  Assistant Client · {PMB_COMPANY.legalName}
                </p>
                <p className="text-[11px] text-[#C5B358] truncate">
                  {isHolidayActive
                    ? 'Édition Fêtes 2027 · Services & Fondation'
                    : 'Kinshasa, RDC · Services & Fondation'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Fermer l’assistant client"
              className="w-8 h-8 rounded-lg bg-[#121212] hover:bg-black text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Zone de messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#121212]/90">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[86%] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-[#229ED9] text-white'
                      : 'bg-[#262626] text-zinc-100 border border-white/[0.08]'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-xl px-3.5 py-2.5 text-xs bg-[#262626] text-zinc-400 border border-white/[0.08]">
                  Analyse en cours...
                </div>
              </div>
            )}
            <div ref={listEndRef} />
          </div>

          {/* Suggestions rapides & raccourcis */}
          <div className="px-3 py-2 bg-[#18181b] border-t border-white/[0.08] space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendPrompt(q)}
                  disabled={loading}
                  className="px-2.5 py-1 rounded-md bg-[#262626] hover:bg-[#323232] text-[11px] text-zinc-200 border border-white/[0.08] transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400 pt-1">
              <div className="flex items-center gap-3">
                <a
                  href="#fondation/pilier-1"
                  onClick={() => setIsOpen(false)}
                  className="text-[#C5B358] hover:underline"
                >
                  Paiement
                </a>
                <a
                  href="#fondation"
                  onClick={() => setIsOpen(false)}
                  className="text-[#229ED9] hover:underline"
                >
                  Adhésion Fondation
                </a>
              </div>
              <a
                href={PMB_COMPANY.phones[0].whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-emerald-400 hover:underline font-medium"
              >
                <span>WhatsApp Direct</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Formulaire de saisie */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-[#1c1c1e] border-t border-white/10 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Posez votre question..."
              aria-label="Message à l’assistant PMB"
              className="flex-1 px-3 py-2 text-xs sm:text-sm bg-[#121212] text-white placeholder:text-zinc-500 border border-white/15 rounded-lg focus:outline-none focus:border-[#C5B358]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Envoyer"
              className="w-9 h-9 rounded-lg bg-[#229ED9] hover:bg-[#1b86b9] disabled:opacity-50 text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Ouvrir l’assistant client PMB GROUP SARL"
          className="relative inline-flex items-center gap-2.5 pl-1.5 pr-4 h-12 rounded-full bg-[#262626] hover:bg-[#303033] text-white text-sm font-semibold shadow-xl shadow-black/60 border border-[#C5B358]/80 ring-1 ring-[#229ED9]/45 transition-transform duration-150 hover:scale-[1.03] cursor-pointer"
        >
          <span className="relative inline-flex items-center justify-center shrink-0">
            {isHolidayActive && (
              <span className="absolute -top-2.5 -left-1 z-10">
                <SantaHatBadge />
              </span>
            )}
            <span className="w-9 h-9 rounded-full overflow-hidden border border-[#C5B358]/80 ring-1 ring-[#229ED9]/50 bg-[#121212] block">
              <MediaImage
                src="/logo-pmb.jpeg"
                alt="Logo PMB GROUP SARL"
                fallbackTitle="PMB"
                compact
                className="w-full h-full object-cover object-center"
              />
            </span>
          </span>
          <span className="hidden sm:inline whitespace-nowrap">Assistant PMB</span>
        </button>
      )}
    </div>
  );
}
