import { useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  CheckCircle2,
  Download,
  Eye,
  FileJson,
  RotateCcw,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  TrafficActorType,
  TrafficBranchScope,
  useAnalytics,
} from '../../context/AnalyticsContext';
import { STRICT_BRANCH_DEFINITIONS } from '../../types/cms';

interface AdminTrafficPanelProps {
  onNotify?: (msg: string) => void;
}

type TypeFilter = 'all' | TrafficActorType;
type BranchFilter = 'all' | TrafficBranchScope;
type SubViewTab = 'logs' | 'members' | 'subscribers';

export function AdminTrafficPanel({ onNotify }: AdminTrafficPanelProps) {
  const {
    visits,
    memberSessionsList,
    subscribersList,
    kpis,
    exportTrafficCsv,
    exportTrafficJson,
    resetAnalyticsData,
  } = useAnalytics();

  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [branchFilter, setBranchFilter] = useState<BranchFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [subView, setSubView] = useState<SubViewTab>('logs');
  const [confirmReset, setConfirmReset] = useState(false);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredVisits = useMemo(() => {
    return visits.filter((v) => {
      if (typeFilter !== 'all' && v.actorType !== typeFilter) return false;
      if (branchFilter !== 'all' && v.branchId !== branchFilter) return false;
      if (!normalizedQuery) return true;
      return (
        v.actorLabel.toLowerCase().includes(normalizedQuery) ||
        v.actorRole.toLowerCase().includes(normalizedQuery) ||
        v.pageName.toLowerCase().includes(normalizedQuery) ||
        v.branchName.toLowerCase().includes(normalizedQuery) ||
        v.visitorId.toLowerCase().includes(normalizedQuery) ||
        v.actionLabel.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [visits, typeFilter, branchFilter, normalizedQuery]);

  const filteredMembers = useMemo(() => {
    return memberSessionsList.filter((m) => {
      if (branchFilter !== 'all' && m.branchId !== branchFilter) return false;
      if (!normalizedQuery) return true;
      return (
        m.fullName.toLowerCase().includes(normalizedQuery) ||
        m.email.toLowerCase().includes(normalizedQuery) ||
        m.role.toLowerCase().includes(normalizedQuery) ||
        m.branchName.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [memberSessionsList, branchFilter, normalizedQuery]);

  const filteredSubscribers = useMemo(() => {
    return subscribersList.filter((s) => {
      if (branchFilter !== 'all' && s.branchId !== branchFilter) return false;
      if (!normalizedQuery) return true;
      return (
        s.identifier.toLowerCase().includes(normalizedQuery) ||
        s.email.toLowerCase().includes(normalizedQuery) ||
        s.branchName.toLowerCase().includes(normalizedQuery) ||
        s.status.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [subscribersList, branchFilter, normalizedQuery]);

  const handleExportCsv = () => {
    exportTrafficCsv(filteredVisits);
    onNotify?.(`Export CSV téléchargé (${filteredVisits.length} ligne(s)).`);
  };

  const handleExportJson = () => {
    exportTrafficJson({
      exportedAt: new Date().toISOString(),
      kpis,
      memberSessions: filteredMembers,
      subscribers: filteredSubscribers,
      accessLogs: filteredVisits,
    });
    onNotify?.('Export JSON Trafic, Utilisateurs & Abonnés téléchargé.');
  };

  const handleReset = () => {
    resetAnalyticsData();
    setConfirmReset(false);
    onNotify?.('Statistiques de trafic réinitialisées.');
  };

  return (
    <div className="no-print space-y-6">
      {/* 4 Cartes KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="rounded-xl bg-[#121212] border border-white/10 p-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-zinc-400">Total des visites</p>
            <p className="text-2xl font-extrabold font-mono-tabular text-white mt-1">
              {kpis.totalVisits}
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">Accès pages & événements suivis</p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#229ED9]/15 border border-[#229ED9]/30 flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4 text-[#229ED9]" aria-hidden="true" />
          </div>
        </div>

        <div className="rounded-xl bg-[#121212] border border-white/10 p-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-zinc-400">
              Visiteurs uniques (non-membres)
            </p>
            <p className="text-2xl font-extrabold font-mono-tabular text-[#F59E0B] mt-1">
              {kpis.uniqueAnonymousVisitors}
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">Identifiants anonymes distincts</p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#F59E0B]/15 border border-[#F59E0B]/30 flex items-center justify-center shrink-0">
            <Eye className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
          </div>
        </div>

        <div className="rounded-xl bg-[#121212] border border-white/10 p-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-zinc-400">Membres connectés</p>
            <p className="text-2xl font-extrabold font-mono-tabular text-emerald-400 mt-1">
              {kpis.connectedMembersOnline}
            </p>
            <p className="text-[11px] text-zinc-500 mt-1 font-mono-tabular">
              {kpis.totalTrackedMembers} session(s) membre suivie(s)
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <UserCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
          </div>
        </div>

        <div className="rounded-xl bg-[#121212] border border-white/10 p-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-zinc-400">Nombre total d’abonnés</p>
            <p className="text-2xl font-extrabold font-mono-tabular text-white mt-1">
              {kpis.totalSubscribers}
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">Branches & actualités newsletter</p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4 text-purple-400" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Barre d'actions Admin + Filtres */}
      <div className="rounded-xl bg-[#121212] border border-white/10 p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', 'Tous'],
                ['member', 'Membres'],
                ['subscriber', 'Abonnés'],
                ['visitor', 'Visiteurs'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTypeFilter(id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  typeFilter === id
                    ? 'bg-[#229ED9] text-white border-[#229ED9]'
                    : 'bg-[#1c1c1e] text-zinc-300 border-white/10 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1c1c1e] hover:bg-[#262626] border border-white/15 text-xs font-semibold text-zinc-200 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1c1c1e] hover:bg-[#262626] border border-white/15 text-xs font-semibold text-zinc-200 cursor-pointer"
            >
              <FileJson className="w-3.5 h-3.5 text-[#229ED9]" aria-hidden="true" />
              <span>Export JSON</span>
            </button>

            {confirmReset ? (
              <div className="inline-flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs">
                <span className="text-amber-200">Réinitialiser les stats ?</span>
                <button
                  type="button"
                  onClick={handleReset}
                  className="font-bold text-white hover:underline cursor-pointer"
                >
                  Oui
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  Annuler
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1c1c1e] hover:bg-red-950/60 border border-white/15 hover:border-red-500/40 text-xs font-semibold text-zinc-300 hover:text-red-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Réinitialiser stats</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_240px] gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Recherche rapide (nom, e-mail, page, branche, ID visiteur...)"
              className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] pl-9 pr-3 py-2 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:border-[#229ED9] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filtrer par branche"
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value as BranchFilter)}
            className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs sm:text-sm text-white focus:border-[#229ED9] focus:outline-none"
          >
            <option value="all">Toutes les branches</option>
            <option value="group">Portail Groupe</option>
            {STRICT_BRANCH_DEFINITIONS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sélecteur de vue : Journal des accès / Membres connectés / Liste des abonnés */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.08] pb-3">
        <button
          type="button"
          onClick={() => setSubView('logs')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
            subView === 'logs'
              ? 'bg-[#F59E0B] text-[#121212] border-[#F59E0B]'
              : 'bg-[#121212] text-zinc-300 border-white/10 hover:text-white'
          }`}
        >
          <Activity className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Tableau des accès & connexions ({filteredVisits.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubView('members')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
            subView === 'members'
              ? 'bg-[#F59E0B] text-[#121212] border-[#F59E0B]'
              : 'bg-[#121212] text-zinc-300 border-white/10 hover:text-white'
          }`}
        >
          <Users className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            Utilisateurs connectés ({kpis.connectedMembersOnline} en ligne / {filteredMembers.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubView('subscribers')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
            subView === 'subscribers'
              ? 'bg-[#F59E0B] text-[#121212] border-[#F59E0B]'
              : 'bg-[#121212] text-zinc-300 border-white/10 hover:text-white'
          }`}
        >
          <Bell className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Abonnés branches & actualités ({filteredSubscribers.length})</span>
        </button>
      </div>

      {/* Vue 1 : Tableau détaillé des accès & connexions */}
      {subView === 'logs' && (
        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#121212]">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#1c1c1e] text-zinc-300 text-xs border-b border-white/10">
              <tr>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Profil / Identifiant</th>
                <th className="px-4 py-3 font-semibold">Page & Action</th>
                <th className="px-4 py-3 font-semibold">Branche consultée</th>
                <th className="px-4 py-3 font-semibold">ID Visiteur</th>
                <th className="px-4 py-3 font-semibold">Horodatage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredVisits.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-zinc-400">
                    Aucun événement d’accès correspondant aux filtres sélectionnés.
                  </td>
                </tr>
              ) : (
                filteredVisits.map((log) => (
                  <tr key={log.id} className="hover:bg-[#1c1c1e]/60">
                    <td className="px-4 py-3 align-top whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                          log.actorType === 'member'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : log.actorType === 'subscriber'
                              ? 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                              : 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                        }`}
                      >
                        {log.actorType === 'member'
                          ? 'Membre'
                          : log.actorType === 'subscriber'
                            ? 'Abonné'
                            : 'Visiteur'}
                      </span>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <p className="font-semibold text-white text-xs">{log.actorLabel}</p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">{log.actorRole}</p>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <p className="text-xs font-medium text-zinc-200">{log.pageName}</p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">{log.actionLabel}</p>
                    </td>
                    <td className="px-4 py-3 align-top text-xs text-zinc-200 whitespace-nowrap">
                      {log.branchName}
                    </td>
                    <td className="px-4 py-3 align-top font-mono-tabular text-[11px] text-zinc-400 whitespace-nowrap">
                      {log.visitorId}
                    </td>
                    <td className="px-4 py-3 align-top font-mono-tabular text-[11px] text-zinc-400 whitespace-nowrap">
                      {log.timestampLabel}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Vue 2 : Membres connectés (Sessions) */}
      {subView === 'members' && (
        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#121212]">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#1c1c1e] text-zinc-300 text-xs border-b border-white/10">
              <tr>
                <th className="px-4 py-3 font-semibold">Membre & Identifiant</th>
                <th className="px-4 py-3 font-semibold">Rôle / Catégorie</th>
                <th className="px-4 py-3 font-semibold">Branche</th>
                <th className="px-4 py-3 font-semibold">Dernière connexion</th>
                <th className="px-4 py-3 font-semibold">Connexions</th>
                <th className="px-4 py-3 font-semibold text-right">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-zinc-400">
                    Aucune session membre enregistrée pour le moment. Connectez un compte depuis
                    l’Espace Membre pour le suivre ici.
                  </td>
                </tr>
              ) : (
                filteredMembers.map((m) => (
                  <tr key={m.email} className="hover:bg-[#1c1c1e]/60">
                    <td className="px-4 py-3 align-top">
                      <p className="font-semibold text-white text-xs">{m.fullName}</p>
                      <p className="text-[11px] text-zinc-400 font-mono-tabular">{m.email}</p>
                    </td>
                    <td className="px-4 py-3 align-top text-xs text-zinc-200">{m.role}</td>
                    <td className="px-4 py-3 align-top text-xs text-zinc-300 whitespace-nowrap">
                      {m.branchName}
                    </td>
                    <td className="px-4 py-3 align-top font-mono-tabular text-[11px] text-zinc-400 whitespace-nowrap">
                      {m.lastLoginLabel}
                    </td>
                    <td className="px-4 py-3 align-top font-mono-tabular text-xs text-white">
                      {m.loginCount}
                    </td>
                    <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                          m.isOnline
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                            : 'bg-zinc-800 text-zinc-400 border-white/10'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        <span>{m.isOnline ? 'En ligne' : 'Hors ligne'}</span>
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Vue 3 : Liste des Abonnés (Branches & Actualités) */}
      {subView === 'subscribers' && (
        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#121212]">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#1c1c1e] text-zinc-300 text-xs border-b border-white/10">
              <tr>
                <th className="px-4 py-3 font-semibold">Source</th>
                <th className="px-4 py-3 font-semibold">Abonné</th>
                <th className="px-4 py-3 font-semibold">E-mail</th>
                <th className="px-4 py-3 font-semibold">Branche</th>
                <th className="px-4 py-3 font-semibold">Statut</th>
                <th className="px-4 py-3 font-semibold">Date d’abonnement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredSubscribers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-zinc-400">
                    Aucun abonné trouvé pour ce filtre.
                  </td>
                </tr>
              ) : (
                filteredSubscribers.map((sub) => (
                  <tr key={sub.id} className="hover:bg-[#1c1c1e]/60">
                    <td className="px-4 py-3 align-top whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                          sub.source === 'membership'
                            ? 'bg-[#229ED9]/15 text-[#229ED9] border-[#229ED9]/30'
                            : 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                        }`}
                      >
                        {sub.source === 'membership' ? 'Adhésion Branche' : 'Newsletter'}
                      </span>
                    </td>
                    <td className="px-4 py-3 align-top font-semibold text-white text-xs">
                      {sub.identifier}
                    </td>
                    <td className="px-4 py-3 align-top font-mono-tabular text-[11px] text-zinc-400">
                      {sub.email}
                    </td>
                    <td className="px-4 py-3 align-top text-xs text-zinc-200 whitespace-nowrap">
                      {sub.branchName}
                    </td>
                    <td className="px-4 py-3 align-top text-xs text-emerald-300">{sub.status}</td>
                    <td className="px-4 py-3 align-top font-mono-tabular text-[11px] text-zinc-400 whitespace-nowrap">
                      {sub.subscribedAtLabel}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
