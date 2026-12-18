import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePmbStore } from '../lib/pmbStore';
import {
  getOrCreateVisitorSession,
  isValidStrictBranchId,
  normalizeBranchId,
  resolveStrictBranchName,
  triggerFileDownload,
} from '../services/cmsService';
import { StrictBranchId } from '../types/cms';

export type TrafficActorType = 'member' | 'subscriber' | 'visitor';
export type TrafficBranchScope = StrictBranchId | 'group';

export interface TrafficVisitRecord {
  id: string;
  timestampIso: string;
  timestampLabel: string;
  pageName: string;
  branchId: TrafficBranchScope;
  branchName: string;
  visitorId: string;
  actorType: TrafficActorType;
  actorLabel: string;
  actorRole: string;
  actionLabel: string;
}

export interface TrackedMemberSession {
  email: string;
  fullName: string;
  phone: string;
  role: string;
  branchId: TrafficBranchScope;
  branchName: string;
  lastLoginIso: string;
  lastLoginLabel: string;
  loginCount: number;
  isOnline: boolean;
}

export interface TrackedSubscriberRecord {
  id: string;
  source: 'newsletter' | 'membership';
  identifier: string;
  email: string;
  branchId: TrafficBranchScope;
  branchName: string;
  status: string;
  subscribedAtLabel: string;
}

export interface AnalyticsKpis {
  totalVisits: number;
  uniqueAnonymousVisitors: number;
  connectedMembersOnline: number;
  totalTrackedMembers: number;
  totalSubscribers: number;
}

interface PersistedAnalyticsState {
  visits: TrafficVisitRecord[];
  memberSessions: Record<string, TrackedMemberSession>;
}

interface AnalyticsContextValue {
  visits: TrafficVisitRecord[];
  memberSessionsList: TrackedMemberSession[];
  subscribersList: TrackedSubscriberRecord[];
  kpis: AnalyticsKpis;
  recordPageVisit: (params: {
    pageName: string;
    branchId?: string | null;
    actionLabel?: string;
  }) => void;
  exportTrafficCsv: (rows: TrafficVisitRecord[]) => void;
  exportTrafficJson: (payload: {
    exportedAt: string;
    kpis: AnalyticsKpis;
    memberSessions: TrackedMemberSession[];
    subscribers: TrackedSubscriberRecord[];
    accessLogs: TrafficVisitRecord[];
  }) => void;
  resetAnalyticsData: () => void;
}

const ANALYTICS_STORAGE_KEY = 'pmb_analytics_state_v1';
const MAX_STORED_VISITS = 500;

function formatFrTimestamp(date: Date): string {
  return date.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function escapeCsvCell(value: string | number | boolean): string {
  const s = String(value ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function readStoredAnalytics(): { state: PersistedAnalyticsState; hadStoredKey: boolean } {
  if (typeof window === 'undefined') {
    return { state: { visits: [], memberSessions: {} }, hadStoredKey: false };
  }
  try {
    const raw = window.localStorage.getItem(ANALYTICS_STORAGE_KEY);
    if (!raw) return { state: { visits: [], memberSessions: {} }, hadStoredKey: false };
    const parsed = JSON.parse(raw) as Partial<PersistedAnalyticsState>;
    const visits = Array.isArray(parsed.visits)
      ? parsed.visits.filter(
          (v): v is TrafficVisitRecord =>
            Boolean(v && typeof v.id === 'string' && typeof v.visitorId === 'string')
        )
      : [];
    const memberSessions =
      parsed.memberSessions && typeof parsed.memberSessions === 'object'
        ? parsed.memberSessions
        : {};
    return {
      state: { visits: visits.slice(0, MAX_STORED_VISITS), memberSessions },
      hadStoredKey: true,
    };
  } catch {
    return { state: { visits: [], memberSessions: {} }, hadStoredKey: false };
  }
}

function writeStoredAnalytics(state: PersistedAnalyticsState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ANALYTICS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Protéger contre QuotaExceededError ou mode navigation privée
  }
}

function resolveBranchScope(rawBranchId?: string | null): {
  branchId: TrafficBranchScope;
  branchName: string;
} {
  if (!rawBranchId || rawBranchId === 'group' || rawBranchId === 'all') {
    return { branchId: 'group', branchName: 'Portail Groupe' };
  }
  if (isValidStrictBranchId(rawBranchId)) {
    const normalized = normalizeBranchId(rawBranchId);
    return { branchId: normalized, branchName: resolveStrictBranchName(normalized) };
  }
  return { branchId: 'group', branchName: 'Portail Groupe' };
}

function resolveBranchScopeFromName(name: string): {
  branchId: TrafficBranchScope;
  branchName: string;
} {
  const clean = name.trim().toLowerCase();
  if (!clean || clean.includes('toutes')) {
    return { branchId: 'group', branchName: 'Toutes les branches' };
  }
  if (clean.includes('shop')) return { branchId: 'pmb-shop', branchName: 'PMB Shop' };
  if (clean.includes('event')) return { branchId: 'pmb-event', branchName: 'PMB Event' };
  if (clean.includes('fondation')) {
    return { branchId: 'pmb-fondation', branchName: 'PMB Fondation' };
  }
  if (clean.includes('immo')) return { branchId: 'pmb-immo', branchName: 'PMB Immo' };
  if (clean.includes('store')) return { branchId: 'pmb-store', branchName: 'PMB Store' };
  if (clean.includes('transport')) {
    return { branchId: 'pmb-transport', branchName: 'PMB Transport' };
  }
  return { branchId: 'group', branchName: name };
}

const AnalyticsContext = createContext<AnalyticsContextValue | null>(null);

export function AnalyticsProvider({ children }: { children: ReactNode }) {
  const { currentMember, memberships, newsletterSubscribers } = usePmbStore();

  const [state, setState] = useState<PersistedAnalyticsState>(() => {
    const { state: stored, hadStoredKey } = readStoredAnalytics();
    if (hadStoredKey) return stored;

    // Initialisation propre à partir des abonnés existants lors de la toute première ouverture
    const nowIso = new Date().toISOString();
    const initialSubVisits: TrafficVisitRecord[] = [
      ...memberships
        .filter((m) => m.kind === 'member')
        .map((m) => {
          const scope = resolveBranchScope(m.branchId);
          return {
            id: `trk-init-mem-${m.id}`,
            timestampIso: nowIso,
            timestampLabel: m.createdAtLabel,
            pageName: 'Adhésion Branche',
            branchId: scope.branchId,
            branchName: scope.branchName,
            visitorId: `SUB-${m.dossierId}`,
            actorType: 'subscriber' as const,
            actorLabel: `${m.fullName} (${m.email || m.accountEmail || m.phone})`,
            actorRole: `${m.category} · ${m.subscriptionStatus}`,
            actionLabel: 'Abonnement enregistré',
          };
        }),
      ...newsletterSubscribers.map((sub) => {
        const scope = resolveBranchScopeFromName(sub.preferredBranch);
        return {
          id: `trk-init-news-${sub.id}`,
          timestampIso: nowIso,
          timestampLabel: sub.createdAtLabel,
          pageName: 'Newsletter PMB',
          branchId: scope.branchId,
          branchName: scope.branchName,
          visitorId: `NEWS-${sub.id}`,
          actorType: 'subscriber' as const,
          actorLabel: sub.email,
          actorRole: 'Abonné Newsletter',
          actionLabel: 'Abonnement actualités',
        };
      }),
    ];

    return {
      visits: initialSubVisits.slice(0, MAX_STORED_VISITS),
      memberSessions: {},
    };
  });

  const lastVisitSignatureRef = useRef<{ sig: string; at: number } | null>(null);
  const prevMemberEmailRef = useRef<string | null>(null);
  const seenNewsletterIdsRef = useRef<Set<string>>(
    new Set(newsletterSubscribers.map((s) => s.id))
  );
  const seenMembershipIdsRef = useRef<Set<string>>(new Set(memberships.map((m) => m.id)));

  // Persistance sécurisée dans localStorage
  useEffect(() => {
    writeStoredAnalytics(state);
  }, [state]);

  // Suivi automatique des connexions / déconnexions Membres
  useEffect(() => {
    const activeEmail = currentMember?.email ? currentMember.email.toLowerCase() : null;
    const prevEmail = prevMemberEmailRef.current;

    if (activeEmail && activeEmail !== prevEmail && currentMember) {
      const now = new Date();
      const nowIso = now.toISOString();
      const nowLabel = formatFrTimestamp(now);
      const memberMembership = memberships.find(
        (m) =>
          (m.accountEmail || m.email || '').toLowerCase() === activeEmail &&
          m.kind === 'member'
      );
      const role = memberMembership?.category || 'Membre connecté';
      const branchScope = memberMembership
        ? resolveBranchScope(memberMembership.branchId)
        : { branchId: 'group' as const, branchName: 'Portail Groupe' };
      const visitorSession = getOrCreateVisitorSession();

      setState((prev) => {
        const nextSessions: Record<string, TrackedMemberSession> = {};
        for (const [key, sess] of Object.entries(prev.memberSessions)) {
          nextSessions[key] = { ...sess, isOnline: false };
        }
        const existing = nextSessions[activeEmail];
        nextSessions[activeEmail] = {
          email: currentMember.email,
          fullName: currentMember.fullName,
          phone: currentMember.phone,
          role,
          branchId: branchScope.branchId,
          branchName: branchScope.branchName,
          lastLoginIso: nowIso,
          lastLoginLabel: nowLabel,
          loginCount: (existing?.loginCount || 0) + 1,
          isOnline: true,
        };

        const loginEvent: TrafficVisitRecord = {
          id: `trk-login-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestampIso: nowIso,
          timestampLabel: nowLabel,
          pageName: 'Espace Membre',
          branchId: branchScope.branchId,
          branchName: branchScope.branchName,
          visitorId: visitorSession.sessionId,
          actorType: 'member',
          actorLabel: `${currentMember.fullName} (${currentMember.email})`,
          actorRole: role,
          actionLabel: 'Connexion Membre',
        };

        return {
          visits: [loginEvent, ...prev.visits].slice(0, MAX_STORED_VISITS),
          memberSessions: nextSessions,
        };
      });
    } else if (!activeEmail && prevEmail) {
      setState((prev) => {
        const nextSessions: Record<string, TrackedMemberSession> = {};
        for (const [key, sess] of Object.entries(prev.memberSessions)) {
          nextSessions[key] = { ...sess, isOnline: false };
        }
        return {
          ...prev,
          memberSessions: nextSessions,
        };
      });
    }

    prevMemberEmailRef.current = activeEmail;
  }, [currentMember, memberships]);

  // Enregistrer automatiquement les nouveaux abonnés Newsletter
  useEffect(() => {
    const newSubs = newsletterSubscribers.filter((s) => !seenNewsletterIdsRef.current.has(s.id));
    if (newSubs.length === 0) return;

    for (const sub of newSubs) {
      seenNewsletterIdsRef.current.add(sub.id);
    }

    const visitorSession = getOrCreateVisitorSession();
    const now = new Date();
    const nowIso = now.toISOString();
    const nowLabel = formatFrTimestamp(now);

    const newEvents: TrafficVisitRecord[] = newSubs.map((sub) => {
      const scope = resolveBranchScopeFromName(sub.preferredBranch);
      return {
        id: `trk-sub-${sub.id}`,
        timestampIso: nowIso,
        timestampLabel: nowLabel,
        pageName: 'Newsletter & Abonnement',
        branchId: scope.branchId,
        branchName: scope.branchName,
        visitorId: visitorSession.sessionId,
        actorType: 'subscriber',
        actorLabel: sub.email,
        actorRole: 'Abonné Newsletter',
        actionLabel: 'Nouvel abonnement',
      };
    });

    setState((prev) => ({
      ...prev,
      visits: [...newEvents, ...prev.visits].slice(0, MAX_STORED_VISITS),
    }));
  }, [newsletterSubscribers]);

  // Enregistrer automatiquement les nouvelles adhésions / abonnements de branche
  useEffect(() => {
    const newMems = memberships.filter((m) => !seenMembershipIdsRef.current.has(m.id));
    if (newMems.length === 0) return;

    for (const mem of newMems) {
      seenMembershipIdsRef.current.add(mem.id);
    }

    const visitorSession = getOrCreateVisitorSession();
    const now = new Date();
    const nowIso = now.toISOString();
    const nowLabel = formatFrTimestamp(now);

    const newEvents: TrafficVisitRecord[] = newMems
      .filter((m) => m.kind === 'member')
      .map((m) => {
        const scope = resolveBranchScope(m.branchId);
        return {
          id: `trk-mem-${m.id}`,
          timestampIso: nowIso,
          timestampLabel: nowLabel,
          pageName: 'Adhésion Branche',
          branchId: scope.branchId,
          branchName: scope.branchName,
          visitorId: visitorSession.sessionId,
          actorType: 'subscriber',
          actorLabel: `${m.fullName} (${m.email || m.accountEmail || m.phone})`,
          actorRole: `${m.category} · ${m.subscriptionStatus}`,
          actionLabel: 'Nouvelle adhésion',
        };
      });

    if (newEvents.length === 0) return;

    setState((prev) => ({
      ...prev,
      visits: [...newEvents, ...prev.visits].slice(0, MAX_STORED_VISITS),
    }));
  }, [memberships]);

  const recordPageVisit = useCallback(
    (params: { pageName: string; branchId?: string | null; actionLabel?: string }) => {
      const { branchId, branchName } = resolveBranchScope(params.branchId);
      const visitorSession = getOrCreateVisitorSession();
      const actorKey = currentMember?.email?.toLowerCase() || visitorSession.sessionId;
      const sig = `${params.pageName}|${branchId}|${actorKey}`;
      const nowMs = Date.now();

      if (
        lastVisitSignatureRef.current &&
        lastVisitSignatureRef.current.sig === sig &&
        nowMs - lastVisitSignatureRef.current.at < 3500
      ) {
        return;
      }
      lastVisitSignatureRef.current = { sig, at: nowMs };

      const now = new Date(nowMs);
      let actorType: TrafficActorType = 'visitor';
      let actorLabel = visitorSession.visitorLabel;
      let actorRole = 'Visiteur anonyme';

      if (currentMember) {
        const activeEmail = currentMember.email.toLowerCase();
        const mem = memberships.find(
          (m) =>
            (m.accountEmail || m.email || '').toLowerCase() === activeEmail &&
            m.kind === 'member'
        );
        actorType = 'member';
        actorLabel = `${currentMember.fullName} (${currentMember.email})`;
        actorRole = mem?.category || 'Membre connecté';
      }

      const newVisit: TrafficVisitRecord = {
        id: `trk-vis-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
        timestampIso: now.toISOString(),
        timestampLabel: formatFrTimestamp(now),
        pageName: params.pageName,
        branchId,
        branchName,
        visitorId: visitorSession.sessionId,
        actorType,
        actorLabel,
        actorRole,
        actionLabel: params.actionLabel || 'Consultation de page',
      };

      setState((prev) => ({
        ...prev,
        visits: [newVisit, ...prev.visits].slice(0, MAX_STORED_VISITS),
      }));
    },
    [currentMember, memberships]
  );

  // Agrégation des abonnés (membres adhérents + abonnés newsletter)
  const subscribersList = useMemo<TrackedSubscriberRecord[]>(() => {
    const list: TrackedSubscriberRecord[] = [];
    const seenKeys = new Set<string>();

    for (const m of memberships) {
      if (m.kind !== 'member') continue;
      const scope = resolveBranchScope(m.branchId);
      const dedupeKey = `mem:${(m.email || m.fullName).toLowerCase()}:${scope.branchId}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);
      list.push({
        id: `sub-mem-${m.id}`,
        source: 'membership',
        identifier: m.fullName,
        email: m.email || m.accountEmail || '—',
        branchId: scope.branchId,
        branchName: scope.branchName,
        status: m.subscriptionStatus,
        subscribedAtLabel: m.createdAtLabel,
      });
    }

    for (const sub of newsletterSubscribers) {
      const scope = resolveBranchScopeFromName(sub.preferredBranch);
      const dedupeKey = `news:${sub.email.toLowerCase()}:${scope.branchId}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);
      list.push({
        id: `sub-news-${sub.id}`,
        source: 'newsletter',
        identifier: sub.email,
        email: sub.email,
        branchId: scope.branchId,
        branchName: scope.branchName,
        status: 'Abonné Newsletter',
        subscribedAtLabel: sub.createdAtLabel,
      });
    }

    return list;
  }, [memberships, newsletterSubscribers]);

  const memberSessionsList = useMemo<TrackedMemberSession[]>(() => {
    const activeEmail = currentMember?.email?.toLowerCase() || null;
    return Object.values(state.memberSessions)
      .map((sess) => ({
        ...sess,
        isOnline: activeEmail ? sess.email.toLowerCase() === activeEmail : false,
      }))
      .sort((a, b) => Date.parse(b.lastLoginIso) - Date.parse(a.lastLoginIso));
  }, [state.memberSessions, currentMember]);

  const kpis = useMemo<AnalyticsKpis>(() => {
    const uniqueVisitorIds = new Set<string>();
    for (const v of state.visits) {
      if (v.actorType === 'visitor') {
        uniqueVisitorIds.add(v.visitorId);
      }
    }

    const connectedMembersOnline = memberSessionsList.filter((m) => m.isOnline).length;

    return {
      totalVisits: state.visits.length,
      uniqueAnonymousVisitors: uniqueVisitorIds.size,
      connectedMembersOnline,
      totalTrackedMembers: memberSessionsList.length,
      totalSubscribers: subscribersList.length,
    };
  }, [state.visits, memberSessionsList, subscribersList]);

  const exportTrafficCsv = useCallback((rows: TrafficVisitRecord[]) => {
    const header = [
      'Horodatage',
      'Type',
      'Profil / Identifiant',
      'Rôle / Statut',
      'Page visitée',
      'Branche consultée',
      'Action',
      'ID Visiteur Anonyme',
    ].join(',');

    const lines = rows.map((r) =>
      [
        r.timestampLabel,
        r.actorType === 'member'
          ? 'Membre'
          : r.actorType === 'subscriber'
            ? 'Abonné'
            : 'Visiteur',
        r.actorLabel,
        r.actorRole,
        r.pageName,
        r.branchName,
        r.actionLabel,
        r.visitorId,
      ]
        .map(escapeCsvCell)
        .join(',')
    );

    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      `pmb-trafic-utilisateurs-${stamp}.csv`,
      '\uFEFF' + [header, ...lines].join('\n'),
      'text/csv;charset=utf-8'
    );
  }, []);

  const exportTrafficJson = useCallback(
    (payload: {
      exportedAt: string;
      kpis: AnalyticsKpis;
      memberSessions: TrackedMemberSession[];
      subscribers: TrackedSubscriberRecord[];
      accessLogs: TrafficVisitRecord[];
    }) => {
      const stamp = new Date().toISOString().slice(0, 10);
      triggerFileDownload(
        `pmb-trafic-utilisateurs-${stamp}.json`,
        JSON.stringify(payload, null, 2),
        'application/json;charset=utf-8'
      );
    },
    []
  );

  const resetAnalyticsData = useCallback(() => {
    lastVisitSignatureRef.current = null;
    const empty: PersistedAnalyticsState = { visits: [], memberSessions: {} };
    setState(empty);
    writeStoredAnalytics(empty);
  }, []);

  const value = useMemo<AnalyticsContextValue>(
    () => ({
      visits: state.visits,
      memberSessionsList,
      subscribersList,
      kpis,
      recordPageVisit,
      exportTrafficCsv,
      exportTrafficJson,
      resetAnalyticsData,
    }),
    [
      state.visits,
      memberSessionsList,
      subscribersList,
      kpis,
      recordPageVisit,
      exportTrafficCsv,
      exportTrafficJson,
      resetAnalyticsData,
    ]
  );

  return <AnalyticsContext.Provider value={value}>{children}</AnalyticsContext.Provider>;
}

export function useAnalytics(): AnalyticsContextValue {
  const ctx = useContext(AnalyticsContext);
  if (!ctx) {
    throw new Error('useAnalytics must be used within an AnalyticsProvider');
  }
  return ctx;
}
