import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Archive,
  Bell,
  CheckCircle2,
  ClipboardList,
  Download,
  Edit3,
  FileText,
  Film,
  Heart,
  Image as ImageIcon,
  Info,
  Layers,
  ListVideo,
  Lock,
  LogOut,
  Megaphone,
  Newspaper,
  Plus,
  Power,
  Radio,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  CatalogArticleItem,
  FAQItem,
  FondationProjectItem,
  PMB_BRANCHES,
  userCategories,
} from '../data/pmbData';
import { MembershipExportPayload } from '../lib/membershipExport';
import {
  BranchAnnouncementItem,
  BranchExtraInfo,
  BranchPhotoItem,
  BranchVideoItem,
  CmsLikeTargetType,
  DailySituationItem,
  MembershipSubscriberRecord,
  NewsActuItem,
  OrderStatus,
  SituationNature,
  SubscriptionStatus,
  usePmbStore,
} from '../lib/pmbStore';
import {
  STRICT_BRANCH_DEFINITIONS,
  StrictBranchId,
} from '../types/cms';
import {
  exportCmsBundleAsJson,
  exportCmsOverviewAsCsv,
  exportLikesAsCsv,
  exportLikesAsPdf,
  isRecentlyCreatedOrUpdated,
  normalizeBranchId,
  resolveStrictBranchName,
} from '../services/cmsService';
import { sanitizeMediaUrl, uploadBranchMediaFile } from '../lib/uploadService';
import { useAnalytics } from '../context/AnalyticsContext';
import { BranchEngagementChart } from './BranchEngagementChart';
import { MediaImage } from './MediaImage';
import { AdminLivePanel } from './admin/AdminLivePanel';
import { AdminM3uPanel } from './admin/AdminM3uPanel';
import { AdminTrafficPanel } from './admin/AdminTrafficPanel';
import { MembershipSheetPreview } from './registration/MembershipSheetPreview';

type AdminTab = 'subscribers' | 'orders' | 'traffic' | 'live' | 'cms';
type CmsSubTab =
  | 'announcements'
  | 'actus'
  | 'situations'
  | 'likes'
  | 'photos'
  | 'videos'
  | 'branchInfo'
  | 'services'
  | 'projects'
  | 'articles'
  | 'faqs';
type SubscriberFilter = 'all' | 'effectif' | 'expiring' | 'pending' | 'visitor';

interface AdminDashboardProps {
  onOpenQaDashboard?: () => void;
}

export function AdminDashboard({ onOpenQaDashboard }: AdminDashboardProps) {
  const {
    memberships,
    orders,
    cms,
    maintenance,
    setMaintenanceMode,
    adminCreateMember,
    validateMembership,
    sendRenewalReminder,
    addOrder,
    updateOrderStatus,
    addBranchService,
    updateBranchService,
    deleteBranchService,
    addFondationProject,
    updateFondationProject,
    deleteFondationProject,
    addCatalogArticle,
    updateCatalogArticle,
    deleteCatalogArticle,
    addFaqItem,
    updateFaqItem,
    deleteFaqItem,
    addNewsActu,
    updateNewsActu,
    deleteNewsActu,
    toggleNewsActuArchive,
    storageQuotaWarning,
    clearStorageQuotaWarning,
    addBranchAnnouncement,
    updateBranchAnnouncement,
    deleteBranchAnnouncement,
    addBranchPhoto,
    updateBranchPhoto,
    deleteBranchPhoto,
    addBranchVideo,
    updateBranchVideo,
    deleteBranchVideo,
    saveBranchExtraInfo,
    addDailySituation,
    updateDailySituation,
    deleteDailySituation,
    toggleDailySituationClosed,
    getLikesSummary,
    isAdminAuthenticated,
    setAdminAuthenticated,
    resetAllDemoData,
  } = usePmbStore();
  const { kpis: trafficKpis } = useAnalytics();

  const ADMIN_LOCKOUT_KEY = 'pmb_admin_lockout_v1';
  const MAX_ADMIN_ATTEMPTS = 5;
  const ADMIN_LOCKOUT_MS = 5 * 60 * 1000;

  const readLockoutState = (): { attempts: number; lockedUntil: number | null } => {
    if (typeof window === 'undefined') return { attempts: 0, lockedUntil: null };
    try {
      const raw = window.localStorage.getItem(ADMIN_LOCKOUT_KEY);
      if (!raw) return { attempts: 0, lockedUntil: null };
      const parsed = JSON.parse(raw) as { attempts?: number; lockedUntil?: number | null };
      return {
        attempts: typeof parsed.attempts === 'number' ? parsed.attempts : 0,
        lockedUntil: typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : null,
      };
    } catch {
      return { attempts: 0, lockedUntil: null };
    }
  };

  const [isAuthenticated, setIsAuthenticated] = useState(isAdminAuthenticated);
  const [liveSubTab, setLiveSubTab] = useState<'m3u' | 'social'>('m3u');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPin, setAdminPin] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [lockoutState, setLockoutState] = useState<{ attempts: number; lockedUntil: number | null }>(
    readLockoutState
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  const isLocked = Boolean(lockoutState.lockedUntil && lockoutState.lockedUntil > nowMs);
  const remainingLockSec = isLocked
    ? Math.max(0, Math.ceil(((lockoutState.lockedUntil ?? 0) - nowMs) / 1000))
    : 0;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(ADMIN_LOCKOUT_KEY, JSON.stringify(lockoutState));
    } catch {
      // Ignorer erreur stockage
    }
  }, [lockoutState]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === ADMIN_LOCKOUT_KEY) {
        setLockoutState(readLockoutState());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (!lockoutState.lockedUntil) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (lockoutState.lockedUntil && current >= lockoutState.lockedUntil) {
        setLockoutState({ attempts: 0, lockedUntil: null });
        setLoginError(null);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutState.lockedUntil]);

  const [activeTab, setActiveTab] = useState<AdminTab>('subscribers');
  const [adminFeedback, setAdminFeedback] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const [maintenanceDraftMsg, setMaintenanceDraftMsg] = useState(maintenance.message);
  const [maintenanceSaving, setMaintenanceSaving] = useState(false);

  useEffect(() => {
    setMaintenanceDraftMsg(maintenance.message);
  }, [maintenance.message]);

  // Onglet 1 : Membres & Adhésions
  const [subFilter, setSubFilter] = useState<SubscriberFilter>('all');
  const [subSearch, setSubSearch] = useState('');
  const [inspectedRecord, setInspectedRecord] =
    useState<MembershipSubscriberRecord | null>(null);
  const [showNewMemberForm, setShowNewMemberForm] = useState(false);
  const [newMemberBranchId, setNewMemberBranchId] = useState<string>('pmb-fondation');
  const [newMemberFullName, setNewMemberFullName] = useState('');
  const [newMemberGender, setNewMemberGender] = useState('Femme');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberPhone, setNewMemberPhone] = useState('+243 ');
  const [newMemberCategory, setNewMemberCategory] = useState(
    userCategories[0] || 'Membre effectif'
  );
  const [newMemberAddress, setNewMemberAddress] = useState('');
  const [newMemberStatus, setNewMemberStatus] = useState<SubscriptionStatus>('Actif');
  const [newMemberAmountUsd, setNewMemberAmountUsd] = useState('20');
  const [newMemberPassword, setNewMemberPassword] = useState('pmb2026');
  const [newMemberError, setNewMemberError] = useState<string | null>(null);

  // Onglet 2 : Suivi des commandes par branche
  const [orderBranchFilter, setOrderBranchFilter] = useState<string>('all');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [showNewOrderForm, setShowNewOrderForm] = useState(false);
  const [newOrderBranchId, setNewOrderBranchId] = useState<string>('pmb-shop');
  const [newOrderCustomer, setNewOrderCustomer] = useState('');
  const [newOrderContact, setNewOrderContact] = useState('');
  const [newOrderItem, setNewOrderItem] = useState('');
  const [newOrderAmount, setNewOrderAmount] = useState('');

  // Onglet 3 : CMS Contenu par branche (Isolation stricte des 6 branches)
  const [cmsSubTab, setCmsSubTab] = useState<CmsSubTab>('announcements');
  const [cmsBranchFilter, setCmsBranchFilter] = useState<'all' | StrictBranchId>('all');
  const [cmsBranchId, setCmsBranchId] = useState<string>('pmb-shop');
  const [newServiceText, setNewServiceText] = useState('');
  const [editingServiceIdx, setEditingServiceIdx] = useState<number | null>(null);
  const [editingServiceText, setEditingServiceText] = useState('');

  // Annonces & Offres par branche (Branche cible obligatoire)
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [annBranchId, setAnnBranchId] = useState<StrictBranchId | ''>('');
  const [annTitle, setAnnTitle] = useState('');
  const [annDescription, setAnnDescription] = useState('');
  const [annBadge, setAnnBadge] = useState('Nouveau');
  const [annDateLabel, setAnnDateLabel] = useState(() =>
    new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
  );
  const [annActive, setAnnActive] = useState(true);

  // Photos & Visuels par branche
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [photoBranchId, setPhotoBranchId] = useState<StrictBranchId | ''>('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoStorageType, setPhotoStorageType] = useState<BranchPhotoItem['storageType']>('url');
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoUploadMsg, setPhotoUploadMsg] = useState<string | null>(null);

  // Vidéos par branche
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [videoBranchId, setVideoBranchId] = useState<StrictBranchId | ''>('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [videoDescription, setVideoDescription] = useState('');
  const [videoStorageType, setVideoStorageType] = useState<BranchVideoItem['storageType']>('url');
  const [videoUploading, setVideoUploading] = useState(false);
  const [videoUploadMsg, setVideoUploadMsg] = useState<string | null>(null);

  // Autres informations détaillées par branche
  const [infoBranchId, setInfoBranchId] = useState<StrictBranchId>('pmb-shop');
  const [infoPricing, setInfoPricing] = useState('');
  const [infoHours, setInfoHours] = useState('');
  const [infoContactAddress, setInfoContactAddress] = useState('');
  const [infoNotes, setInfoNotes] = useState('');

  useEffect(() => {
    const saved =
      cms.branchExtraInfo[infoBranchId] ||
      (infoBranchId === 'pmb-immo' ? cms.branchExtraInfo['pmb-immobilier'] : undefined);
    setInfoPricing(saved?.pricingConditions || '');
    setInfoHours(saved?.openingHours || '');
    setInfoContactAddress(saved?.specificContactAddress || '');
    setInfoNotes(saved?.importantNotes || '');
  }, [infoBranchId, cms.branchExtraInfo]);

  // Actus & Publications CMS (Branche cible obligatoire + archivage)
  const [editingActuId, setEditingActuId] = useState<string | null>(null);
  const [actuBranchId, setActuBranchId] = useState<StrictBranchId | ''>('');
  const [actuType, setActuType] = useState<NewsActuItem['type']>('Actualité');
  const [actuTitle, setActuTitle] = useState('');
  const [actuDateLabel, setActuDateLabel] = useState('Novembre 2026');
  const [actuLocation, setActuLocation] = useState('Bandal Synkin — Kinshasa');
  const [actuSummary, setActuSummary] = useState('');

  // Situations du jour CMS (Branche cible obligatoire)
  const [editingSitId, setEditingSitId] = useState<string | null>(null);
  const [sitBranchId, setSitBranchId] = useState<StrictBranchId | ''>('');
  const [sitTitle, setSitTitle] = useState('');
  const [sitNature, setSitNature] = useState<SituationNature>('info');
  const [sitCategoryLabel, setSitCategoryLabel] = useState('Point du jour');
  const [sitDateTimeLabel, setSitDateTimeLabel] = useState(() => {
    const now = new Date();
    return `Aujourd’hui · ${String(now.getHours()).padStart(2, '0')}h${String(
      now.getMinutes()
    ).padStart(2, '0')} (Kinshasa)`;
  });
  const [sitSummary, setSitSummary] = useState('');
  const [sitClosed, setSitClosed] = useState(false);

  // Suivi des Likes & Engagement
  const [likeTypeFilter, setLikeTypeFilter] = useState<'all' | CmsLikeTargetType>('all');
  const [likeUserFilter, setLikeUserFilter] = useState<'all' | 'member' | 'visitor' | 'admin'>('all');
  const [likeSearch, setLikeSearch] = useState('');

  // Projets Fondation CMS
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [projTitle, setProjTitle] = useState('');
  const [projLocation, setProjLocation] = useState('Kinshasa, RDC');
  const [projStatus, setProjStatus] =
    useState<FondationProjectItem['status']>('En cours');
  const [projDateLabel, setProjDateLabel] = useState('Novembre 2026');
  const [projSummary, setProjSummary] = useState('');

  // Articles Shop / Store CMS
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [artBranchId, setArtBranchId] =
    useState<CatalogArticleItem['branchId']>('pmb-shop');
  const [artTitle, setArtTitle] = useState('');
  const [artDescription, setArtDescription] = useState('');
  const [artPrice, setArtPrice] = useState('');
  const [artInStock, setArtInStock] = useState<boolean>(true);

  // FAQ CMS
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [faqCategory, setFaqCategory] = useState('PMB Fondation');
  const [faqQuestion, setFaqQuestion] = useState('');
  const [faqAnswer, setFaqAnswer] = useState('');

  const showToast = (msg: string) => {
    setAdminFeedback(msg);
    setTimeout(() => {
      setAdminFeedback((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const handleAdminLogin = (e: FormEvent) => {
    e.preventDefault();
    const current = Date.now();
    setNowMs(current);

    if (lockoutState.lockedUntil && lockoutState.lockedUntil > current) {
      return;
    }

    setLoginError(null);
    const cleanEmail = adminEmail.trim().toLowerCase();
    if (cleanEmail !== 'admin@pmb-group.cd' || adminPin.trim() !== '2026') {
      const nextAttempts = (lockoutState.lockedUntil ? 0 : lockoutState.attempts) + 1;
      if (nextAttempts >= MAX_ADMIN_ATTEMPTS) {
        setLockoutState({ attempts: nextAttempts, lockedUntil: current + ADMIN_LOCKOUT_MS });
        setLoginError(null);
      } else {
        setLockoutState({ attempts: nextAttempts, lockedUntil: null });
        setLoginError('Votre mot de passe est incorrect.');
      }
      setAdminPin('');
      return;
    }

    setLockoutState({ attempts: 0, lockedUntil: null });
    setIsAuthenticated(true);
    setAdminAuthenticated(true);
    setAdminPin('');
  };

  const kpis = useMemo(() => {
    const total = memberships.length;
    const effectifs = memberships.filter((m) => m.category === 'Membre effectif').length;
    const toRenew = memberships.filter(
      (m) => m.subscriptionStatus === 'Expire bientôt' || m.subscriptionStatus === 'Expiré'
    ).length;
    const visitors = memberships.filter((m) => m.kind === 'visitor').length;
    return { total, effectifs, toRenew, visitors };
  }, [memberships]);

  const branchOrderCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const branch of PMB_BRANCHES) {
      map[branch.id] = orders.filter((o) => o.branchId === branch.id).length;
    }
    return map;
  }, [orders]);

  const filteredMemberships = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    return memberships.filter((m) => {
      if (subFilter === 'effectif' && m.category !== 'Membre effectif') return false;
      if (
        subFilter === 'expiring' &&
        m.subscriptionStatus !== 'Expire bientôt' &&
        m.subscriptionStatus !== 'Expiré'
      ) {
        return false;
      }
      if (subFilter === 'pending' && m.subscriptionStatus !== 'En attente de validation') {
        return false;
      }
      if (subFilter === 'visitor' && m.kind !== 'visitor') return false;

      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.dossierId.toLowerCase().includes(q) ||
        m.branchName.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q)
      );
    });
  }, [memberships, subFilter, subSearch]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderBranchFilter !== 'all' && o.branchId !== orderBranchFilter) return false;
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      return true;
    });
  }, [orders, orderBranchFilter, orderStatusFilter]);

  const inspectedSheetPayload = useMemo<MembershipExportPayload | null>(() => {
    if (!inspectedRecord) return null;
    const branch = PMB_BRANCHES.find((b) => b.id === inspectedRecord.branchId);
    return {
      reference: inspectedRecord.dossierId,
      createdAtLabel: inspectedRecord.createdAtLabel,
      title: `FICHE D'ADHÉSION OFFICIELLE — ${inspectedRecord.branchName.toUpperCase()}`,
      branchId: inspectedRecord.branchId,
      branchName: inspectedRecord.branchName,
      branchLogo: branch?.logoImage,
      accentColor: branch?.accentColor,
      fullName: inspectedRecord.fullName,
      gender: inspectedRecord.gender,
      birthDate: inspectedRecord.birthDate,
      birthPlace: inspectedRecord.birthPlace,
      address: inspectedRecord.address,
      phone: inspectedRecord.phone,
      category: inspectedRecord.category,
      photoDataUrl: inspectedRecord.photoDataUrl,
      paymentTicket: inspectedRecord.paymentTicket,
      extraRows: inspectedRecord.extraRows,
      commitmentText: inspectedRecord.commitmentText,
    };
  }, [inspectedRecord]);

  const handleCreateOrder = (e: FormEvent) => {
    e.preventDefault();
    if (!newOrderCustomer.trim() || !newOrderItem.trim()) return;
    const branch = PMB_BRANCHES.find((b) => b.id === newOrderBranchId) ?? PMB_BRANCHES[0];
    addOrder({
      branchId: branch.id,
      branchName: branch.name,
      customerName: newOrderCustomer.trim(),
      customerContact: newOrderContact.trim() || '+243',
      serviceOrArticle: newOrderItem.trim(),
      amountLabel: newOrderAmount.trim() || 'Sur devis',
      status: 'En attente',
    });
    setNewOrderCustomer('');
    setNewOrderContact('');
    setNewOrderItem('');
    setNewOrderAmount('');
    setShowNewOrderForm(false);
    showToast(`Nouvelle commande enregistrée pour ${branch.name}.`);
  };

  const handleCreateMember = (e: FormEvent) => {
    e.preventDefault();
    setNewMemberError(null);
    const parsedAmount = Number(newMemberAmountUsd.replace(',', '.').trim());
    const res = adminCreateMember({
      branchId: newMemberBranchId,
      fullName: newMemberFullName,
      gender: newMemberGender,
      email: newMemberEmail,
      phone: newMemberPhone,
      category: newMemberCategory,
      address: newMemberAddress,
      subscriptionStatus: newMemberStatus,
      initialPassword: newMemberPassword,
      initialAmountUsd:
        !Number.isNaN(parsedAmount) && parsedAmount >= 20 ? parsedAmount : undefined,
    });

    if (!res.ok || !res.record) {
      setNewMemberError(res.error || "Impossible d'ajouter ce membre.");
      return;
    }

    setNewMemberFullName('');
    setNewMemberEmail('');
    setNewMemberPhone('+243 ');
    setNewMemberAddress('');
    setNewMemberAmountUsd('20');
    setNewMemberPassword('pmb2026');
    setShowNewMemberForm(false);
    showToast(
      `Membre ${res.record.fullName} ajouté (${res.record.dossierId}). Compte prêt pour ${res.record.email}.`
    );
  };

  const handleSaveActu = (e: FormEvent) => {
    e.preventDefault();
    if (!actuBranchId) {
      showToast('Veuillez sélectionner une branche cible obligatoire.');
      return;
    }
    if (!actuTitle.trim() || !actuSummary.trim()) return;
    const strictId = normalizeBranchId(actuBranchId);
    const strictName = resolveStrictBranchName(strictId);

    if (editingActuId) {
      const existing = cms.newsActus.find((a) => a.id === editingActuId);
      updateNewsActu({
        id: editingActuId,
        branchId: strictId,
        targetBranches: [strictId],
        branchName: strictName,
        type: actuType,
        title: actuTitle.trim(),
        dateLabel: actuDateLabel.trim() || 'Novembre 2026',
        location: actuLocation.trim() || 'Kinshasa, RDC',
        summary: actuSummary.trim(),
        rsvpCount: existing?.rsvpCount ?? 0,
        archived: existing?.archived ?? false,
        createdAt: existing?.createdAt,
      });
      setEditingActuId(null);
      showToast(`Publication mise à jour uniquement dans ${strictName}.`);
    } else {
      addNewsActu({
        branchId: strictId,
        targetBranches: [strictId],
        branchName: strictName,
        type: actuType,
        title: actuTitle.trim(),
        dateLabel: actuDateLabel.trim() || 'Novembre 2026',
        location: actuLocation.trim() || 'Kinshasa, RDC',
        summary: actuSummary.trim(),
      });
      showToast(`Nouvelle publication ajoutée exclusivement dans ${strictName}.`);
    }
    setActuTitle('');
    setActuSummary('');
  };

  const handleSaveSituation = (e: FormEvent) => {
    e.preventDefault();
    if (!sitBranchId) {
      showToast('Veuillez sélectionner une branche cible obligatoire.');
      return;
    }
    if (!sitTitle.trim() || !sitSummary.trim()) return;
    const strictId = normalizeBranchId(sitBranchId);
    const strictName = resolveStrictBranchName(strictId);

    if (editingSitId) {
      const existing = cms.dailySituations.find((s) => s.id === editingSitId);
      updateDailySituation({
        id: editingSitId,
        branchId: strictId,
        targetBranches: [strictId],
        branchName: strictName,
        title: sitTitle.trim(),
        nature: sitClosed ? 'resolved' : sitNature,
        categoryLabel: sitCategoryLabel.trim() || 'Point du jour',
        summary: sitSummary.trim(),
        dateTimeLabel: sitDateTimeLabel.trim() || 'Aujourd’hui',
        closed: sitClosed,
        createdAt: existing?.createdAt || new Date().toISOString(),
      });
      setEditingSitId(null);
      showToast(`Situation du jour mise à jour dans ${strictName}.`);
    } else {
      addDailySituation({
        branchId: strictId,
        targetBranches: [strictId],
        title: sitTitle.trim(),
        nature: sitClosed ? 'resolved' : sitNature,
        categoryLabel: sitCategoryLabel.trim() || 'Point du jour',
        summary: sitSummary.trim(),
        dateTimeLabel: sitDateTimeLabel.trim() || 'Aujourd’hui',
        closed: sitClosed,
      });
      showToast(`Situation du jour publiée exclusivement dans ${strictName}.`);
    }
    setSitTitle('');
    setSitSummary('');
    setSitClosed(false);
  };

  const handleSaveProject = (e: FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim() || !projSummary.trim()) return;
    if (editingProjectId) {
      updateFondationProject({
        id: editingProjectId,
        title: projTitle.trim(),
        location: projLocation.trim() || 'Kinshasa, RDC',
        status: projStatus,
        dateLabel: projDateLabel.trim() || 'Novembre 2026',
        summary: projSummary.trim(),
      });
      setEditingProjectId(null);
      showToast('Projet PMB Fondation mis à jour sur le site.');
    } else {
      addFondationProject({
        title: projTitle.trim(),
        location: projLocation.trim() || 'Kinshasa, RDC',
        status: projStatus,
        dateLabel: projDateLabel.trim() || 'Novembre 2026',
        summary: projSummary.trim(),
      });
      showToast('Nouveau projet ajouté à PMB Fondation.');
    }
    setProjTitle('');
    setProjSummary('');
  };

  const handleSaveArticle = (e: FormEvent) => {
    e.preventDefault();
    if (!artTitle.trim() || !artPrice.trim()) return;
    const artBranchName = artBranchId === 'pmb-shop' ? 'PMB Shop' : 'PMB Store';
    if (editingArticleId) {
      updateCatalogArticle({
        id: editingArticleId,
        branchId: artBranchId,
        branchName: artBranchName,
        title: artTitle.trim(),
        description: artDescription.trim() || 'Disponible au showroom Kinshasa.',
        priceLabel: artPrice.trim(),
        inStock: artInStock,
      });
      setEditingArticleId(null);
      showToast('Article catalogue mis à jour en direct.');
    } else {
      addCatalogArticle({
        branchId: artBranchId,
        branchName: artBranchName,
        title: artTitle.trim(),
        description: artDescription.trim() || 'Disponible au showroom Kinshasa.',
        priceLabel: artPrice.trim(),
        inStock: artInStock,
      });
      showToast('Nouvel article publié dans le catalogue.');
    }
    setArtTitle('');
    setArtDescription('');
    setArtPrice('');
  };

  const handleSaveFaq = (e: FormEvent) => {
    e.preventDefault();
    if (!faqQuestion.trim() || !faqAnswer.trim()) return;
    if (editingFaqId) {
      updateFaqItem({
        id: editingFaqId,
        category: faqCategory.trim() || 'Général',
        question: faqQuestion.trim(),
        answer: faqAnswer.trim(),
      });
      setEditingFaqId(null);
      showToast('Question FAQ mise à jour en direct.');
    } else {
      addFaqItem({
        category: faqCategory.trim() || 'Général',
        question: faqQuestion.trim(),
        answer: faqAnswer.trim(),
      });
      showToast('Nouvelle question ajoutée à la FAQ.');
    }
    setFaqQuestion('');
    setFaqAnswer('');
  };

  const applyBranchScopeFilter = (nextFilter: 'all' | StrictBranchId) => {
    setCmsBranchFilter(nextFilter);
    if (nextFilter !== 'all') {
      setAnnBranchId(nextFilter);
      setPhotoBranchId(nextFilter);
      setVideoBranchId(nextFilter);
      setInfoBranchId(nextFilter);
      setSitBranchId(nextFilter);
      setActuBranchId(nextFilter);
      const legacyMatch = PMB_BRANCHES.find((b) => normalizeBranchId(b.id) === nextFilter);
      if (legacyMatch) {
        setCmsBranchId(legacyMatch.id);
      }
      if (nextFilter === 'pmb-shop' || nextFilter === 'pmb-store') {
        setArtBranchId(nextFilter);
      }
    }
  };

  const handleSaveAnnouncement = (e: FormEvent) => {
    e.preventDefault();
    if (!annBranchId) {
      showToast('Veuillez sélectionner une branche cible obligatoire.');
      return;
    }
    if (!annTitle.trim() || !annDescription.trim()) return;
    const strictId = normalizeBranchId(annBranchId);
    const strictName = resolveStrictBranchName(strictId);

    if (editingAnnId) {
      const existing = cms.branchAnnouncements.find((a) => a.id === editingAnnId);
      updateBranchAnnouncement({
        id: editingAnnId,
        branchId: strictId,
        targetBranches: [strictId],
        branchName: strictName,
        title: annTitle.trim(),
        description: annDescription.trim(),
        badge: annBadge.trim() || 'Annonce',
        dateLabel: annDateLabel.trim() || 'Aujourd’hui',
        active: annActive,
        createdAt: existing?.createdAt || new Date().toISOString(),
      });
      setEditingAnnId(null);
      showToast(`Annonce mise à jour exclusivement dans ${strictName}.`);
    } else {
      addBranchAnnouncement({
        branchId: strictId,
        targetBranches: [strictId],
        title: annTitle.trim(),
        description: annDescription.trim(),
        badge: annBadge.trim() || 'Annonce',
        dateLabel: annDateLabel.trim() || 'Aujourd’hui',
        active: annActive,
      });
      showToast(`Annonce publiée exclusivement dans ${strictName}.`);
    }
    setAnnTitle('');
    setAnnDescription('');
  };

  const handlePhotoFileChange = async (file: File | null) => {
    if (!file) return;
    if (!photoBranchId) {
      setPhotoUploadMsg('Veuillez d’abord sélectionner la branche cible obligatoire.');
      return;
    }
    setPhotoUploading(true);
    setPhotoUploadMsg(null);
    const result = await uploadBranchMediaFile(file, photoBranchId, 'image');
    setPhotoUploading(false);
    if (!result.ok || !result.url) {
      setPhotoUploadMsg(result.error || 'Échec de l’upload image.');
      return;
    }
    setPhotoUrl(result.url);
    setPhotoStorageType(result.storageType || 'local');
    setPhotoUploadMsg(
      result.warning ||
        `Image téléversée avec succès dans uploads/${result.branchFolder || photoBranchId}/. Cliquez sur Publier.`
    );
  };

  const handleSavePhoto = (e: FormEvent) => {
    e.preventDefault();
    if (!photoBranchId) {
      setPhotoUploadMsg('Veuillez sélectionner une branche cible obligatoire.');
      return;
    }
    const safeUrl = sanitizeMediaUrl(photoUrl);
    if (!safeUrl) {
      setPhotoUploadMsg('Veuillez téléverser une image ou fournir une URL valide (https:// ou /uploads/...).');
      return;
    }
    const strictId = normalizeBranchId(photoBranchId);
    const strictName = resolveStrictBranchName(strictId);
    if (editingPhotoId) {
      const existing = cms.branchPhotos.find((p) => p.id === editingPhotoId);
      updateBranchPhoto({
        id: editingPhotoId,
        branchId: strictId,
        branchName: strictName,
        url: safeUrl,
        caption: photoCaption.trim() || 'Visuel officiel de la branche',
        storageType: photoStorageType,
        createdAt: existing?.createdAt || new Date().toISOString(),
      });
      setEditingPhotoId(null);
      showToast(`Photo mise à jour dans ${strictName}.`);
    } else {
      addBranchPhoto({
        branchId: strictId,
        url: safeUrl,
        caption: photoCaption.trim() || 'Visuel officiel de la branche',
        storageType: photoStorageType,
      });
      showToast(`Photo publiée exclusivement pour ${strictName}.`);
    }
    setPhotoUrl('');
    setPhotoCaption('');
    setPhotoStorageType('url');
    setPhotoUploadMsg(null);
  };

  const handleVideoFileChange = async (file: File | null) => {
    if (!file) return;
    if (!videoBranchId) {
      setVideoUploadMsg('Veuillez d’abord sélectionner la branche cible obligatoire.');
      return;
    }
    setVideoUploading(true);
    setVideoUploadMsg(null);
    const result = await uploadBranchMediaFile(file, videoBranchId, 'video');
    setVideoUploading(false);
    if (!result.ok || !result.url) {
      setVideoUploadMsg(result.error || 'Échec de l’upload vidéo.');
      return;
    }
    setVideoUrl(result.url);
    setVideoStorageType(result.storageType || 'local');
    setVideoUploadMsg(
      result.warning ||
        `Vidéo téléversée avec succès dans uploads/${result.branchFolder || videoBranchId}/. Cliquez sur Publier.`
    );
  };

  const handleSaveVideo = (e: FormEvent) => {
    e.preventDefault();
    if (!videoBranchId) {
      setVideoUploadMsg('Veuillez sélectionner une branche cible obligatoire.');
      return;
    }
    const safeUrl = sanitizeMediaUrl(videoUrl);
    if (!safeUrl || !videoTitle.trim()) {
      setVideoUploadMsg('Veuillez renseigner un titre et une vidéo valide (.mp4 / .webm ou URL).');
      return;
    }
    const strictId = normalizeBranchId(videoBranchId);
    const strictName = resolveStrictBranchName(strictId);
    if (editingVideoId) {
      const existing = cms.branchVideos.find((v) => v.id === editingVideoId);
      updateBranchVideo({
        id: editingVideoId,
        branchId: strictId,
        branchName: strictName,
        url: safeUrl,
        title: videoTitle.trim(),
        description: videoDescription.trim(),
        storageType: videoStorageType,
        createdAt: existing?.createdAt || new Date().toISOString(),
      });
      setEditingVideoId(null);
      showToast(`Vidéo mise à jour dans ${strictName}.`);
    } else {
      addBranchVideo({
        branchId: strictId,
        url: safeUrl,
        title: videoTitle.trim(),
        description: videoDescription.trim(),
        storageType: videoStorageType,
      });
      showToast(`Vidéo publiée exclusivement pour ${strictName}.`);
    }
    setVideoUrl('');
    setVideoTitle('');
    setVideoDescription('');
    setVideoStorageType('url');
    setVideoUploadMsg(null);
  };

  const handleSaveBranchExtraInfo = (e: FormEvent) => {
    e.preventDefault();
    const strictId = normalizeBranchId(infoBranchId);
    const nextInfo: BranchExtraInfo = {
      pricingConditions: infoPricing,
      openingHours: infoHours,
      specificContactAddress: infoContactAddress,
      importantNotes: infoNotes,
    };
    saveBranchExtraInfo(strictId, nextInfo);
    showToast(`Informations enregistrées pour ${resolveStrictBranchName(strictId)}.`);
  };

  const branchContentCounts = useMemo(() => {
    const counts: Record<StrictBranchId, number> = {
      'pmb-shop': 0,
      'pmb-event': 0,
      'pmb-fondation': 0,
      'pmb-immo': 0,
      'pmb-store': 0,
      'pmb-transport': 0,
    };
    for (const a of cms.branchAnnouncements) {
      const id = normalizeBranchId(a.branchId);
      counts[id] = (counts[id] || 0) + 1;
    }
    for (const n of cms.newsActus) {
      const id = normalizeBranchId(n.branchId);
      counts[id] = (counts[id] || 0) + 1;
    }
    for (const s of cms.dailySituations) {
      const id = normalizeBranchId(s.branchId);
      counts[id] = (counts[id] || 0) + 1;
    }
    for (const p of cms.branchPhotos) {
      const id = normalizeBranchId(p.branchId);
      counts[id] = (counts[id] || 0) + 1;
    }
    for (const v of cms.branchVideos) {
      const id = normalizeBranchId(v.branchId);
      counts[id] = (counts[id] || 0) + 1;
    }
    for (const l of cms.liveStreams || []) {
      const id = normalizeBranchId(l.branchId);
      counts[id] = (counts[id] || 0) + 1;
    }
    if ((cms.m3uStreams || []).length > 0) {
      counts['pmb-event'] = (counts['pmb-event'] || 0) + (cms.m3uStreams || []).length;
    }
    for (const [bId, extra] of Object.entries(cms.branchExtraInfo)) {
      if (
        extra.pricingConditions ||
        extra.openingHours ||
        extra.specificContactAddress ||
        extra.importantNotes
      ) {
        const id = normalizeBranchId(bId);
        counts[id] = (counts[id] || 0) + 1;
      }
    }
    return counts;
  }, [
    cms.branchAnnouncements,
    cms.newsActus,
    cms.dailySituations,
    cms.branchPhotos,
    cms.branchVideos,
    cms.liveStreams,
    cms.m3uStreams,
    cms.branchExtraInfo,
  ]);

  const filteredAnnouncements = useMemo(
    () =>
      cmsBranchFilter === 'all'
        ? cms.branchAnnouncements
        : cms.branchAnnouncements.filter(
            (a) => normalizeBranchId(a.branchId) === cmsBranchFilter
          ),
    [cms.branchAnnouncements, cmsBranchFilter]
  );

  const filteredPhotos = useMemo(
    () =>
      cmsBranchFilter === 'all'
        ? cms.branchPhotos
        : cms.branchPhotos.filter((p) => normalizeBranchId(p.branchId) === cmsBranchFilter),
    [cms.branchPhotos, cmsBranchFilter]
  );

  const filteredVideos = useMemo(
    () =>
      cmsBranchFilter === 'all'
        ? cms.branchVideos
        : cms.branchVideos.filter((v) => normalizeBranchId(v.branchId) === cmsBranchFilter),
    [cms.branchVideos, cmsBranchFilter]
  );

  const filteredActus = useMemo(
    () =>
      cmsBranchFilter === 'all'
        ? cms.newsActus
        : cms.newsActus.filter((a) => normalizeBranchId(a.branchId) === cmsBranchFilter),
    [cms.newsActus, cmsBranchFilter]
  );

  const filteredSituations = useMemo(
    () =>
      cmsBranchFilter === 'all'
        ? cms.dailySituations
        : cms.dailySituations.filter((s) => normalizeBranchId(s.branchId) === cmsBranchFilter),
    [cms.dailySituations, cmsBranchFilter]
  );

  const likesAnalytics = useMemo(() => {
    const q = likeSearch.trim().toLowerCase();
    const filteredLog = cms.likes.filter((l) => {
      if (cmsBranchFilter !== 'all' && normalizeBranchId(l.branchId) !== cmsBranchFilter) {
        return false;
      }
      if (likeTypeFilter !== 'all' && l.targetType !== likeTypeFilter) return false;
      if (likeUserFilter !== 'all' && l.userType !== likeUserFilter) return false;
      if (!q) return true;
      return (
        l.targetTitle.toLowerCase().includes(q) ||
        l.branchName.toLowerCase().includes(q) ||
        l.userIdentifier.toLowerCase().includes(q)
      );
    });

    const perBranch = STRICT_BRANCH_DEFINITIONS.map((def) => {
      const meta = PMB_BRANCHES.find((b) => normalizeBranchId(b.id) === def.id) || PMB_BRANCHES[0];
      const list = cms.likes.filter((l) => normalizeBranchId(l.branchId) === def.id);
      return {
        id: def.id,
        name: def.name,
        shortName: def.id === 'pmb-immo' ? 'Immo' : meta.shortName,
        logo: meta.logoImage,
        accentColor: meta.accentColor,
        total: list.length,
        members: list.filter((l) => l.userType === 'member').length,
        visitors: list.filter((l) => l.userType === 'visitor').length,
        admins: list.filter((l) => l.userType === 'admin').length,
        announcements: list.filter((l) => l.targetType === 'announcement').length,
        publications: list.filter((l) => l.targetType === 'publication').length,
        situations: list.filter((l) => l.targetType === 'situation').length,
      };
    });

    const perItemMap = new Map<
      string,
      {
        key: string;
        targetType: CmsLikeTargetType;
        targetTitle: string;
        branchName: string;
        total: number;
        members: number;
        visitors: number;
        admins: number;
      }
    >();
    for (const l of cms.likes) {
      if (cmsBranchFilter !== 'all' && normalizeBranchId(l.branchId) !== cmsBranchFilter) {
        continue;
      }
      const key = `${l.targetType}:${l.targetId}`;
      const existing = perItemMap.get(key) || {
        key,
        targetType: l.targetType,
        targetTitle: l.targetTitle,
        branchName: resolveStrictBranchName(l.branchId),
        total: 0,
        members: 0,
        visitors: 0,
        admins: 0,
      };
      existing.total += 1;
      if (l.userType === 'member') existing.members += 1;
      else if (l.userType === 'admin') existing.admins += 1;
      else existing.visitors += 1;
      perItemMap.set(key, existing);
    }

    return {
      total: cms.likes.length,
      memberTotal: cms.likes.filter((l) => l.userType === 'member').length,
      visitorTotal: cms.likes.filter((l) => l.userType === 'visitor').length,
      adminTotal: cms.likes.filter((l) => l.userType === 'admin').length,
      perBranch,
      perItems: Array.from(perItemMap.values()).sort((a, b) => b.total - a.total),
      filteredLog,
    };
  }, [cms.likes, cmsBranchFilter, likeTypeFilter, likeUserFilter, likeSearch]);

  if (!isAuthenticated) {
    return (
      <div className="rounded-xl bg-[#1c1c1e] border border-white/10 p-6 sm:p-8 max-w-2xl mx-auto space-y-6">
        <div className="flex items-start gap-3.5 border-b border-white/[0.08] pb-4">
          <div className="w-11 h-11 rounded-lg bg-[#F59E0B]/15 border border-[#F59E0B]/40 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5 text-[#F59E0B]" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-white tracking-tight">
              Dashboard Admin
            </h3>
          </div>
        </div>

        <form onSubmit={handleAdminLogin} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="adm-email" className="block text-xs font-medium text-zinc-300 mb-1.5">
                E-mail Administrateur
              </label>
              <input
                id="adm-email"
                type="email"
                autoComplete="username"
                disabled={isLocked}
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="E-mail administrateur"
                className="w-full rounded-lg border border-white/15 bg-[#121212] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 font-mono-tabular focus:border-[#F59E0B] focus:outline-none disabled:opacity-50"
              />
            </div>

            <div>
              <label htmlFor="adm-pin" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Code PIN d’accès
              </label>
              <input
                id="adm-pin"
                type="password"
                autoComplete="current-password"
                inputMode="numeric"
                disabled={isLocked}
                value={adminPin}
                onChange={(e) => setAdminPin(e.target.value)}
                placeholder="••••"
                className="w-full rounded-lg border border-white/15 bg-[#121212] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 font-mono-tabular focus:border-[#F59E0B] focus:outline-none disabled:opacity-50"
              />
            </div>
          </div>

          {isLocked ? (
            <p role="alert" className="text-xs text-red-400 font-medium">
              Accès temporairement bloqué après 5 tentatives échouées. Réessayez dans{' '}
              <span className="font-mono-tabular">
                {String(Math.floor(remainingLockSec / 60)).padStart(2, '0')}:
                {String(remainingLockSec % 60).padStart(2, '0')}
              </span>
              .
            </p>
          ) : (
            loginError && (
              <p role="alert" className="text-xs text-red-400">
                {loginError}
              </p>
            )
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="submit"
              disabled={isLocked}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F59E0B] hover:bg-[#d98a07] disabled:opacity-50 disabled:cursor-not-allowed text-[#121212] text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Dashboard Admin</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-[#18181b] border border-white/10 overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr]">
        {/* Sidebar fixe 240px desktop */}
        <aside className="no-print bg-[#121212] border-b lg:border-b-0 lg:border-r border-white/[0.08] p-4 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="px-2 pt-1 pb-3 border-b border-white/[0.08]">
              <p className="text-sm font-bold text-white">Dashboard Admin</p>
              <p className="text-[11px] text-zinc-400 font-mono-tabular mt-0.5 truncate">
                admin@pmb-group.cd
              </p>
            </div>

            <nav aria-label="Modules d'administration" className="space-y-1">
              <button
                type="button"
                onClick={() => setActiveTab('subscribers')}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'subscribers'
                    ? 'bg-[#229ED9] text-white'
                    : 'text-zinc-300 hover:bg-[#1c1c1e] hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Gestion des Membres</span>
                </span>
                <span className="font-mono-tabular text-xs opacity-80">{memberships.length}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'orders'
                    ? 'bg-[#229ED9] text-white'
                    : 'text-zinc-300 hover:bg-[#1c1c1e] hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <ClipboardList className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Commandes & Branches</span>
                </span>
                <span className="font-mono-tabular text-xs opacity-80">{orders.length}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('traffic')}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  activeTab === 'traffic'
                    ? 'bg-[#229ED9] text-white'
                    : 'text-zinc-300 hover:bg-[#1c1c1e] hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 text-left leading-snug">
                  <Activity className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Trafic, Utilisateurs & Abonnés</span>
                </span>
                <span className="font-mono-tabular text-xs opacity-80 shrink-0">
                  {trafficKpis.totalVisits}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('live')}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'live'
                    ? 'bg-rose-600 text-white'
                    : 'text-zinc-300 hover:bg-[#1c1c1e] hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Radio className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Live &amp; Streaming M3U</span>
                </span>
                <span className="font-mono-tabular text-xs opacity-85">
                  {(() => {
                    const liveSocial = (cms.liveStreams || []).filter(
                      (l) => l.enabled && l.status === 'live'
                    ).length;
                    const liveM3u = (cms.m3uStreams || []).filter(
                      (m) => m.isActive && m.status === 'live'
                    ).length;
                    const totalLive = liveSocial + liveM3u;
                    if (totalLive > 0) return `${totalLive} LIVE`;
                    return (cms.liveStreams || []).length + (cms.m3uStreams || []).length;
                  })()}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('cms')}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'cms'
                    ? 'bg-[#229ED9] text-white'
                    : 'text-zinc-300 hover:bg-[#1c1c1e] hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>CMS Contenus Site</span>
                </span>
              </button>
            </nav>
          </div>

          <div className="space-y-2 pt-4 border-t border-white/[0.08]">
            {onOpenQaDashboard && (
              <button
                type="button"
                onClick={onOpenQaDashboard}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-zinc-300 hover:text-[#F59E0B] hover:bg-[#1c1c1e] transition-colors cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Console QA IA</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setIsAuthenticated(false);
                setAdminAuthenticated(false);
                setInspectedRecord(null);
              }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-white hover:bg-[#1c1c1e] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Verrouiller le Dashboard</span>
            </button>
          </div>
        </aside>

        {/* Zone principale du dashboard */}
        <div className="p-5 sm:p-7 space-y-6 min-w-0">
          {/* Top Bar Breadcrumb + Actions */}
          <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
            <div>
              <p className="text-xs text-zinc-400">
                Dashboard Admin /{' '}
                <span className="text-white font-medium">
                  {activeTab === 'subscribers'
                    ? 'Gestion des Membres, Abonnés & Adhésions'
                    : activeTab === 'orders'
                      ? 'Suivi des Commandes & Prestations par Branche'
                      : activeTab === 'traffic'
                        ? 'Trafic, Visiteurs, Connexions & Abonnés'
                        : activeTab === 'live'
                          ? liveSubTab === 'm3u'
                            ? 'Streaming M3U / Playlists (PMB Event)'
                            : 'Live & Directs Réseaux Sociaux (Toutes branches)'
                          : 'CMS Contenus (Services, FAQ, Actus, Projets & Catalogue)'}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {confirmReset ? (
                <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs">
                  <span className="text-amber-200">Confirmer réinitialisation démo ?</span>
                  <button
                    type="button"
                    onClick={() => {
                      resetAllDemoData();
                      setConfirmReset(false);
                      setInspectedRecord(null);
                      showToast('Données de démonstration réinitialisées.');
                    }}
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-[#121212] hover:bg-[#262626] text-xs text-zinc-300 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Réinitialiser démo</span>
                </button>
              )}
            </div>
          </div>

          {adminFeedback && (
            <div
              role="status"
              className="no-print rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-300 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{adminFeedback}</span>
            </div>
          )}

          {/* ==================== MODE MAINTENANCE DU SITE ==================== */}
          <section
            aria-label="Mode Maintenance du site"
            className={`no-print rounded-xl border p-4 sm:p-5 space-y-4 ${
              maintenance.enabled
                ? 'border-red-500/50 bg-red-950/20'
                : 'border-emerald-500/35 bg-[#121212]'
            }`}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Power
                    className={`w-4 h-4 shrink-0 ${
                      maintenance.enabled ? 'text-red-400' : 'text-emerald-400'
                    }`}
                    aria-hidden="true"
                  />
                  <h3 className="text-sm sm:text-base font-bold text-white">
                    Mode Maintenance
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider border ${
                      maintenance.enabled
                        ? 'bg-red-500/15 text-red-300 border-red-500/40'
                        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        maintenance.enabled ? 'bg-red-400' : 'bg-emerald-400'
                      }`}
                    />
                    {maintenance.enabled ? 'Maintenance Active' : 'Site en ligne'}
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  Lorsque le Mode Maintenance est activé, les visiteurs publics voient uniquement
                  l’écran « SITE EN MAINTENANCE ». Ce Dashboard Admin reste toujours accessible.
                </p>
              </div>

              <button
                type="button"
                disabled={maintenanceSaving}
                onClick={async () => {
                  setMaintenanceSaving(true);
                  const nextState = !maintenance.enabled;
                  await setMaintenanceMode(nextState, maintenanceDraftMsg);
                  setMaintenanceSaving(false);
                  showToast(
                    nextState
                      ? 'Mode Maintenance activé : le portail public affiche désormais la page de maintenance.'
                      : 'Mode Maintenance désactivé : le portail public est de nouveau en ligne.'
                  );
                }}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60 ${
                  maintenance.enabled
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : 'bg-red-600 hover:bg-red-500 text-white'
                }`}
              >
                <Power className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {maintenance.enabled
                    ? 'Désactiver le Mode Maintenance'
                    : 'Activer le Mode Maintenance'}
                </span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 pt-2 border-t border-white/[0.08]">
              <div className="flex-1">
                <label
                  htmlFor="adm-maintenance-msg"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Message affiché aux visiteurs pendant la maintenance
                </label>
                <textarea
                  id="adm-maintenance-msg"
                  rows={2}
                  value={maintenanceDraftMsg}
                  onChange={(e) => setMaintenanceDraftMsg(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#18181b] px-3 py-2 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:border-[#C5B358] focus:outline-none"
                />
              </div>

              <button
                type="button"
                disabled={maintenanceSaving || !maintenanceDraftMsg.trim()}
                onClick={async () => {
                  setMaintenanceSaving(true);
                  await setMaintenanceMode(maintenance.enabled, maintenanceDraftMsg);
                  setMaintenanceSaving(false);
                  showToast('Message de maintenance enregistré.');
                }}
                className="px-4 py-2.5 rounded-lg bg-[#229ED9] hover:bg-[#1b86b9] disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Enregistrer le message
              </button>
            </div>
          </section>

          {/* ==================== TAB 1 : GESTION DES MEMBRES ==================== */}
          {activeTab === 'subscribers' && (
            <div className="space-y-6">
              {inspectedSheetPayload && (
                <div className="space-y-3">
                  <div className="no-print flex items-center justify-between gap-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
                      Fiche A4 officielle — {inspectedSheetPayload.branchName}
                    </p>
                    <button
                      type="button"
                      onClick={() => setInspectedRecord(null)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#262626] hover:bg-zinc-700 text-xs text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Fermer l’aperçu A4</span>
                    </button>
                  </div>
                  <MembershipSheetPreview
                    data={inspectedSheetPayload}
                    onEditForm={() => setInspectedRecord(null)}
                    printScope="portal"
                  />
                </div>
              )}

              {/* 4 KPI tabulaires */}
              <div className="no-print grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-lg bg-[#121212] border border-white/10 p-4">
                  <p className="text-xs text-zinc-400">Total Dossiers</p>
                  <p className="text-2xl font-bold text-white font-mono-tabular mt-1">
                    {kpis.total}
                  </p>
                </div>
                <div className="rounded-lg bg-[#121212] border border-white/10 p-4">
                  <p className="text-xs text-zinc-400">Membres effectifs</p>
                  <p className="text-2xl font-bold text-[#229ED9] font-mono-tabular mt-1">
                    {kpis.effectifs}
                  </p>
                </div>
                <div className="rounded-lg bg-[#121212] border border-white/10 p-4">
                  <p className="text-xs text-zinc-400">À renouveler / Expirés</p>
                  <p className="text-2xl font-bold text-[#F59E0B] font-mono-tabular mt-1">
                    {kpis.toRenew}
                  </p>
                </div>
                <div className="rounded-lg bg-[#121212] border border-white/10 p-4">
                  <p className="text-xs text-zinc-400">Visiteurs ponctuels</p>
                  <p className="text-2xl font-bold text-emerald-400 font-mono-tabular mt-1">
                    {kpis.visitors}
                  </p>
                </div>
              </div>

              {/* Filtres, Recherche & Ajout Membre */}
              <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ['all', 'Tous'],
                      ['effectif', 'Membres effectifs'],
                      ['expiring', 'Expire / Expiré'],
                      ['pending', 'En attente'],
                      ['visitor', 'Visiteurs'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSubFilter(id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap ${
                        subFilter === id
                          ? 'bg-[#229ED9] text-white border-[#229ED9]'
                          : 'bg-[#121212] text-zinc-300 border-white/10 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
                  <div className="relative w-full sm:w-64">
                    <Search
                      className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={subSearch}
                      onChange={(e) => setSubSearch(e.target.value)}
                      placeholder="Rechercher nom, dossier, tél..."
                      className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#121212] text-white placeholder:text-zinc-500 border border-white/15 rounded-lg focus:border-[#229ED9] focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setShowNewMemberForm((v) => !v);
                      setNewMemberError(null);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F59E0B] hover:bg-[#d98a07] text-[#121212] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{showNewMemberForm ? 'Fermer le formulaire' : 'Ajouter un membre'}</span>
                  </button>
                </div>
              </div>

              {showNewMemberForm && (
                <form
                  onSubmit={handleCreateMember}
                  noValidate
                  className="no-print rounded-xl bg-[#121212] border border-[#F59E0B]/40 p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
                    <div>
                      <p className="text-sm font-bold text-white">
                        Nouvel enregistrement de membre (avec accès Espace Membre)
                      </p>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Crée le dossier officiel, la carte numérique et les identifiants de
                        connexion du membre.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNewMemberForm(false)}
                      aria-label="Fermer"
                      className="text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    <div>
                      <label
                        htmlFor="adm-mem-branch"
                        className="block text-xs font-medium text-zinc-300 mb-1"
                      >
                        Branche concernée *
                      </label>
                      <select
                        id="adm-mem-branch"
                        value={newMemberBranchId}
                        onChange={(e) => setNewMemberBranchId(e.target.value)}
                        className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs sm:text-sm text-white focus:border-[#229ED9] focus:outline-none"
                      >
                        {PMB_BRANCHES.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="adm-mem-name"
                        className="block text-xs font-medium text-zinc-300 mb-1"
                      >
                        Nom complet *
                      </label>
                      <input
                        id="adm-mem-name"
                        type="text"
                        value={newMemberFullName}
                        onChange={(e) => setNewMemberFullName(e.target.value)}
                        placeholder="Ex. : Grâce Mbuyi"
                        className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:border-[#229ED9] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="adm-mem-gender"
                        className="block text-xs font-medium text-zinc-300 mb-1"
                      >
                        Sexe / Genre
                      </label>
                      <select
                        id="adm-mem-gender"
                        value={newMemberGender}
                        onChange={(e) => setNewMemberGender(e.target.value)}
                        className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs sm:text-sm text-white focus:border-[#229ED9] focus:outline-none"
                      >
                        <option value="Femme">Femme</option>
                        <option value="Homme">Homme</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="adm-mem-email"
                        className="block text-xs font-medium text-zinc-300 mb-1"
                      >
                        E-mail (Identifiant connexion) *
                      </label>
                      <input
                        id="adm-mem-email"
                        type="email"
                        value={newMemberEmail}
                        onChange={(e) => setNewMemberEmail(e.target.value)}
                        placeholder="membre@exemple.cd"
                        className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:border-[#229ED9] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="adm-mem-phone"
                        className="block text-xs font-medium text-zinc-300 mb-1"
                      >
                        Téléphone WhatsApp *
                      </label>
                      <input
                        id="adm-mem-phone"
                        type="tel"
                        value={newMemberPhone}
                        onChange={(e) => setNewMemberPhone(e.target.value)}
                        placeholder="+243 810 000 000"
                        className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs sm:text-sm text-white font-mono-tabular placeholder:text-zinc-500 focus:border-[#229ED9] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="adm-mem-cat"
                        className="block text-xs font-medium text-zinc-300 mb-1"
                      >
                        Catégorie d’adhésion *
                      </label>
                      <select
                        id="adm-mem-cat"
                        value={newMemberCategory}
                        onChange={(e) => setNewMemberCategory(e.target.value)}
                        className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs sm:text-sm text-white focus:border-[#229ED9] focus:outline-none"
                      >
                        {userCategories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="adm-mem-status"
                        className="block text-xs font-medium text-zinc-300 mb-1"
                      >
                        Statut initial
                      </label>
                      <select
                        id="adm-mem-status"
                        value={newMemberStatus}
                        onChange={(e) => setNewMemberStatus(e.target.value as SubscriptionStatus)}
                        className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs sm:text-sm text-white focus:border-[#229ED9] focus:outline-none"
                      >
                        <option value="Actif">Actif (30 jours)</option>
                        <option value="En attente de validation">En attente de validation</option>
                        <option value="Expire bientôt">Expire bientôt (J-5)</option>
                        <option value="Expiré">Expiré</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="adm-mem-amount"
                        className="block text-xs font-medium text-zinc-300 mb-1"
                      >
                        Cotisation versée ($ USD, ≥ 20 ou vide)
                      </label>
                      <input
                        id="adm-mem-amount"
                        type="number"
                        min="0"
                        step="1"
                        value={newMemberAmountUsd}
                        onChange={(e) => setNewMemberAmountUsd(e.target.value)}
                        placeholder="20"
                        className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs sm:text-sm text-white font-mono-tabular placeholder:text-zinc-500 focus:border-[#229ED9] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="adm-mem-pwd"
                        className="block text-xs font-medium text-zinc-300 mb-1"
                      >
                        Mot de passe initial (min. 4 car.)
                      </label>
                      <input
                        id="adm-mem-pwd"
                        type="text"
                        value={newMemberPassword}
                        onChange={(e) => setNewMemberPassword(e.target.value)}
                        placeholder="pmb2026"
                        className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs sm:text-sm text-white font-mono-tabular placeholder:text-zinc-500 focus:border-[#229ED9] focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2 lg:col-span-3">
                      <label
                        htmlFor="adm-mem-addr"
                        className="block text-xs font-medium text-zinc-300 mb-1"
                      >
                        Adresse complète à Kinshasa
                      </label>
                      <input
                        id="adm-mem-addr"
                        type="text"
                        value={newMemberAddress}
                        onChange={(e) => setNewMemberAddress(e.target.value)}
                        placeholder="Ex. : C. Bandalungwa, Q. Synkin, Av. Kisangani N° 1"
                        className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:border-[#229ED9] focus:outline-none"
                      />
                    </div>
                  </div>

                  {newMemberError && (
                    <p role="alert" className="text-xs text-red-400">
                      {newMemberError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowNewMemberForm(false)}
                      className="px-3.5 py-2 rounded-lg border border-white/10 bg-[#1c1c1e] hover:bg-[#262626] text-xs font-medium text-zinc-300 cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#229ED9] hover:bg-[#1b86b9] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Enregistrer le membre</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Table Membres */}
              <div className="no-print overflow-x-auto rounded-xl border border-white/10 bg-[#121212]">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#1c1c1e] text-zinc-300 text-xs border-b border-white/10">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Branche & Dossier</th>
                      <th className="px-4 py-3 font-semibold">Membre / Visiteur</th>
                      <th className="px-4 py-3 font-semibold">Catégorie & Paiement</th>
                      <th className="px-4 py-3 font-semibold">Statut & Échéance</th>
                      <th className="px-4 py-3 font-semibold text-right">Actions Admin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredMemberships.map((rec) => {
                      const branch = PMB_BRANCHES.find((b) => b.id === rec.branchId);
                      return (
                        <tr key={rec.id} className="hover:bg-[#1c1c1e]/60">
                          <td className="px-4 py-3.5 align-top">
                            <div className="flex items-center gap-2.5">
                              {branch && (
                                <MediaImage
                                  src={branch.logoImage}
                                  alt={`Logo ${branch.name}`}
                                  compact
                                  className="w-9 h-9 rounded object-contain bg-white p-0.5 border border-white/15 shrink-0"
                                />
                              )}
                              <div>
                                <p className="font-semibold text-white text-xs">{rec.branchName}</p>
                                <p className="font-mono-tabular text-[11px] text-zinc-400">
                                  {rec.dossierId}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            <p className="font-semibold text-white">{rec.fullName}</p>
                            <p className="text-xs text-zinc-400 font-mono-tabular">{rec.phone}</p>
                            <p className="text-[11px] text-zinc-500">{rec.email}</p>
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            <p className="text-xs font-medium text-zinc-200">{rec.category}</p>
                            {rec.paymentTicket ? (
                              <p className="text-[11px] text-zinc-400 font-mono-tabular mt-0.5">
                                {rec.paymentTicket.amountUsd.toFixed(2)} $ ·{' '}
                                {rec.paymentTicket.ticketNumber}
                              </p>
                            ) : (
                              <p className="text-[11px] text-zinc-500 mt-0.5">Sans cotisation</p>
                            )}
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            <p
                              className={`text-xs font-semibold ${
                                rec.subscriptionStatus === 'Actif' ||
                                rec.subscriptionStatus === 'Don ponctuel confirmé'
                                  ? 'text-emerald-400'
                                  : rec.subscriptionStatus === 'Expiré'
                                    ? 'text-red-400'
                                    : 'text-[#F59E0B]'
                              }`}
                            >
                              {rec.subscriptionStatus}
                            </p>
                            <p className="text-[11px] text-zinc-400 font-mono-tabular mt-0.5">
                              Échéance : {rec.expiresAtLabel}
                            </p>
                            {rec.lastReminderAtLabel && (
                              <p className="text-[11px] text-[#229ED9] font-mono-tabular mt-0.5">
                                Rappel : {rec.lastReminderAtLabel}
                              </p>
                            )}
                          </td>

                          <td className="px-4 py-3.5 align-top text-right">
                            <div className="flex flex-wrap justify-end gap-1.5">
                              {rec.subscriptionStatus !== 'Actif' &&
                                rec.subscriptionStatus !== 'Don ponctuel confirmé' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      validateMembership(rec.id);
                                      showToast(
                                        `Adhésion de ${rec.fullName} validée (statut Actif 30 jours).`
                                      );
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Valider l’adhésion</span>
                                  </button>
                                )}

                              {rec.kind === 'member' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    sendRenewalReminder(rec.id);
                                    showToast(
                                      `Rappel de réabonnement envoyé à ${rec.fullName} (${rec.email}).`
                                    );
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#229ED9]/20 hover:bg-[#229ED9]/30 border border-[#229ED9]/40 text-white text-[11px] font-medium cursor-pointer whitespace-nowrap"
                                >
                                  <Bell className="w-3.5 h-3.5 text-[#229ED9]" aria-hidden="true" />
                                  <span>Envoyer un rappel</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => setInspectedRecord(rec)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#262626] hover:bg-zinc-700 border border-white/10 text-zinc-200 text-[11px] font-medium cursor-pointer whitespace-nowrap"
                              >
                                <FileText className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
                                <span>Fiche A4</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== TAB 2 : SUIVI DES COMMANDES PAR BRANCHE ==================== */}
          {activeTab === 'orders' && (
            <div className="no-print space-y-5">
              {/* Compteur rapide par branche */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {PMB_BRANCHES.map((branch) => {
                  const active = orderBranchFilter === branch.id;
                  return (
                    <button
                      key={branch.id}
                      type="button"
                      onClick={() =>
                        setOrderBranchFilter(active ? 'all' : branch.id)
                      }
                      className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#262626] border-[#229ED9]'
                          : 'bg-[#121212] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <MediaImage
                          src={branch.logoImage}
                          alt={`Logo ${branch.name}`}
                          compact
                          className="w-6 h-6 rounded object-contain bg-white p-0.5 shrink-0"
                        />
                        <span className="text-lg font-bold font-mono-tabular text-white">
                          {branchOrderCounts[branch.id] ?? 0}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-zinc-300 mt-1.5 truncate">
                        {branch.name}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filtrer par branche"
                    value={orderBranchFilter}
                    onChange={(e) => setOrderBranchFilter(e.target.value)}
                    className="rounded-lg border border-white/15 bg-[#121212] px-3 py-2 text-xs text-white focus:border-[#229ED9] focus:outline-none"
                  >
                    <option value="all">Toutes les 6 branches</option>
                    {PMB_BRANCHES.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filtrer par statut"
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                    className="rounded-lg border border-white/15 bg-[#121212] px-3 py-2 text-xs text-white focus:border-[#229ED9] focus:outline-none"
                  >
                    <option value="all">Tous les statuts</option>
                    <option value="En attente">En attente</option>
                    <option value="Confirmée">Confirmée</option>
                    <option value="Livrée / Terminée">Livrée / Terminée</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setShowNewOrderForm((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#229ED9] hover:bg-[#1b86b9] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Nouvelle commande / prestation</span>
                </button>
              </div>

              {showNewOrderForm && (
                <form
                  onSubmit={handleCreateOrder}
                  className="rounded-xl bg-[#121212] border border-white/15 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
                >
                  <select
                    value={newOrderBranchId}
                    onChange={(e) => setNewOrderBranchId(e.target.value)}
                    className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                  >
                    {PMB_BRANCHES.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={newOrderCustomer}
                    onChange={(e) => setNewOrderCustomer(e.target.value)}
                    placeholder="Client / Entreprise *"
                    className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={newOrderContact}
                    onChange={(e) => setNewOrderContact(e.target.value)}
                    placeholder="Téléphone / E-mail"
                    className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    required
                    value={newOrderItem}
                    onChange={(e) => setNewOrderItem(e.target.value)}
                    placeholder="Service ou article *"
                    className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newOrderAmount}
                      onChange={(e) => setNewOrderAmount(e.target.value)}
                      placeholder="Montant ($)"
                      className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 rounded-lg bg-[#F59E0B] text-[#121212] text-xs font-bold cursor-pointer shrink-0"
                    >
                      Ajouter
                    </button>
                  </div>
                </form>
              )}

              <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#121212]">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#1c1c1e] text-zinc-300 text-xs border-b border-white/10">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Branche & Réf.</th>
                      <th className="px-4 py-3 font-semibold">Client</th>
                      <th className="px-4 py-3 font-semibold">Prestation / Article</th>
                      <th className="px-4 py-3 font-semibold">Montant</th>
                      <th className="px-4 py-3 font-semibold">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredOrders.map((ord) => {
                      const branch = PMB_BRANCHES.find((b) => b.id === ord.branchId);
                      return (
                        <tr key={ord.id} className="hover:bg-[#1c1c1e]/60">
                          <td className="px-4 py-3.5 align-top">
                            <div className="flex items-center gap-2.5">
                              {branch && (
                                <MediaImage
                                  src={branch.logoImage}
                                  alt={`Logo ${branch.name}`}
                                  compact
                                  className="w-8 h-8 rounded object-contain bg-white p-0.5 border border-white/15 shrink-0"
                                />
                              )}
                              <div>
                                <p className="font-semibold text-white text-xs">{ord.branchName}</p>
                                <p className="font-mono-tabular text-[11px] text-zinc-400">
                                  {ord.reference}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <p className="font-medium text-white">{ord.customerName}</p>
                            <p className="text-[11px] text-zinc-400 font-mono-tabular">
                              {ord.customerContact}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 align-top text-xs text-zinc-200 max-w-xs">
                            {ord.serviceOrArticle}
                          </td>
                          <td className="px-4 py-3.5 align-top font-mono-tabular text-xs font-semibold text-[#F59E0B] whitespace-nowrap">
                            {ord.amountLabel}
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <select
                              aria-label={`Statut de la commande ${ord.reference}`}
                              value={ord.status}
                              onChange={(e) => {
                                updateOrderStatus(ord.id, e.target.value as OrderStatus);
                                showToast(`Statut de ${ord.reference} passé à « ${e.target.value} ».`);
                              }}
                              className="rounded-md border border-white/15 bg-[#1c1c1e] px-2.5 py-1.5 text-xs text-white focus:border-[#229ED9] focus:outline-none"
                            >
                              <option value="En attente">En attente</option>
                              <option value="Confirmée">Confirmée</option>
                              <option value="Livrée / Terminée">Livrée / Terminée</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== TAB 2B : TRAFIC, UTILISATEURS & ABONNÉS ==================== */}
          {activeTab === 'traffic' && <AdminTrafficPanel onNotify={showToast} />}

          {/* ==================== TAB 2C : STREAMING M3U (PMB EVENT) & LIVE RÉSEAUX SOCIAUX ==================== */}
          {activeTab === 'live' && (
            <div className="space-y-5">
              <div
                role="tablist"
                aria-label="Sous-modules Live et Streaming"
                className="flex flex-wrap items-center gap-2 border-b border-white/[0.08] pb-3"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={liveSubTab === 'm3u'}
                  onClick={() => setLiveSubTab('m3u')}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    liveSubTab === 'm3u'
                      ? 'bg-[#F59E0B] text-[#121212]'
                      : 'bg-[#121212] text-zinc-300 border border-white/10 hover:text-white'
                  }`}
                >
                  <ListVideo className="w-4 h-4" aria-hidden="true" />
                  <span>Streaming M3U / Playlists (PMB Event)</span>
                  <span className="px-1.5 py-0.5 rounded bg-black/20 font-mono-tabular text-[11px]">
                    {(cms.m3uStreams || []).length}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={liveSubTab === 'social'}
                  onClick={() => setLiveSubTab('social')}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    liveSubTab === 'social'
                      ? 'bg-rose-600 text-white'
                      : 'bg-[#121212] text-zinc-300 border border-white/10 hover:text-white'
                  }`}
                >
                  <Radio className="w-4 h-4" aria-hidden="true" />
                  <span>Réseaux Sociaux &amp; Directs (Toutes branches)</span>
                  <span className="px-1.5 py-0.5 rounded bg-black/20 font-mono-tabular text-[11px]">
                    {(cms.liveStreams || []).length}
                  </span>
                </button>
              </div>

              {liveSubTab === 'm3u' ? (
                <AdminM3uPanel onNotify={showToast} />
              ) : (
                <AdminLivePanel onNotify={showToast} />
              )}
            </div>
          )}

          {/* ==================== TAB 3 : CMS CONTENUS PAR BRANCHE ==================== */}
          {activeTab === 'cms' && (
            <div className="no-print space-y-6">
              {storageQuotaWarning && (
                <div
                  role="alert"
                  className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex items-center justify-between gap-3"
                >
                  <span className="inline-flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                    <span>{storageQuotaWarning}</span>
                  </span>
                  <button
                    type="button"
                    onClick={clearStorageQuotaWarning}
                    className="p-1 text-amber-200 hover:text-white cursor-pointer"
                    aria-label="Fermer l’alerte stockage"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Sélecteur / Filtre strict par branche (6 branches exactes) */}
              <div className="rounded-xl bg-[#121212] border border-white/10 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-zinc-200">
                    Filtrer par branche (isolation stricte des 6 branches)
                  </p>
                  <span className="text-[11px] text-zinc-400">
                    Chaque élément s’affiche uniquement dans sa branche cible
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => applyBranchScopeFilter('all')}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      cmsBranchFilter === 'all'
                        ? 'bg-[#229ED9] text-white border-[#229ED9]'
                        : 'bg-[#1c1c1e] text-zinc-300 border-white/10 hover:text-white'
                    }`}
                  >
                    Toutes les branches (Admin)
                  </button>
                  {STRICT_BRANCH_DEFINITIONS.map((def) => {
                    const meta =
                      PMB_BRANCHES.find((b) => normalizeBranchId(b.id) === def.id) ||
                      PMB_BRANCHES[0];
                    return (
                      <button
                        key={def.id}
                        type="button"
                        onClick={() => applyBranchScopeFilter(def.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap ${
                          cmsBranchFilter === def.id
                            ? 'bg-[#262626] text-white border-[#229ED9]'
                            : 'bg-[#1c1c1e] text-zinc-400 border-white/10 hover:text-white'
                        }`}
                      >
                        <MediaImage
                          src={meta.logoImage}
                          alt={`Logo ${def.name}`}
                          compact
                          className="w-4 h-4 rounded object-contain bg-white p-0.5"
                        />
                        <span>{def.name}</span>
                        <span className="font-mono-tabular text-[11px] opacity-75">
                          ({branchContentCounts[def.id] || 0})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Barre d'export Admin CMS */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#121212] border border-white/10 px-4 py-3">
                <p className="text-xs font-semibold text-zinc-200">
                  Sauvegarde & Exports CMS / Engagement
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      exportCmsBundleAsJson(cms);
                      showToast('Export JSON complet du CMS téléchargé.');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1c1c1e] hover:bg-[#262626] border border-white/15 text-[11px] font-semibold text-zinc-200 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#229ED9]" aria-hidden="true" />
                    <span>Export JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportCmsOverviewAsCsv({
                        announcements: cms.branchAnnouncements,
                        situations: cms.dailySituations,
                        likes: cms.likes,
                      });
                      showToast('Export CSV des annonces & situations téléchargé.');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1c1c1e] hover:bg-[#262626] border border-white/15 text-[11px] font-semibold text-zinc-200 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
                    <span>Export CSV Contenus</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportLikesAsCsv(cms.likes);
                      showToast('Export CSV du suivi des Likes téléchargé.');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1c1c1e] hover:bg-[#262626] border border-rose-500/35 text-[11px] font-semibold text-rose-200 cursor-pointer"
                  >
                    <Heart className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
                    <span>Export CSV Likes ({cms.likes.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportLikesAsPdf({
                        likes: cms.likes,
                        perBranch: likesAnalytics.perBranch,
                        totals: {
                          total: likesAnalytics.total,
                          members: likesAnalytics.memberTotal,
                          visitors: likesAnalytics.visitorTotal,
                        },
                      });
                      showToast('Rapport PDF du suivi des Likes téléchargé.');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1c1c1e] hover:bg-[#262626] border border-[#F59E0B]/40 text-[11px] font-semibold text-[#F59E0B] cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Export PDF Likes</span>
                  </button>
                </div>
              </div>

              {/* Sous-onglets CMS */}
              <div className="flex flex-wrap items-center gap-1.5 border-b border-white/[0.08] pb-3">
                {(
                  [
                    ['announcements', `Annonces (${filteredAnnouncements.length})`],
                    ['actus', `Publications & Actus (${filteredActus.length})`],
                    ['situations', `Situations du jour (${filteredSituations.length})`],
                    ['likes', `Suivi Likes (${cms.likes.length})`],
                    ['photos', `Photos (${filteredPhotos.length})`],
                    ['videos', `Vidéos (${filteredVideos.length})`],
                    ['branchInfo', 'Infos branche'],
                    ['services', 'Services par branche'],
                    ['projects', 'Projets Fondation'],
                    ['articles', 'Articles Shop & Store'],
                    ['faqs', 'Questions FAQ'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCmsSubTab(id)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                      cmsSubTab === id
                        ? id === 'likes'
                          ? 'bg-rose-500 text-white border-rose-500'
                          : 'bg-[#F59E0B] text-[#121212] border-[#F59E0B]'
                        : 'bg-[#121212] text-zinc-300 border-white/10 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* CMS A : Annonces & Offres (Multi-branches + Archivage + Likes) */}
              {cmsSubTab === 'announcements' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleSaveAnnouncement}
                    className="rounded-xl bg-[#121212] border border-white/10 p-4 space-y-3"
                  >
                    <p className="text-xs font-semibold text-white flex items-center gap-2">
                      <Megaphone className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                      <span>
                        {editingAnnId
                          ? 'Modifier l’annonce sélectionnée'
                          : 'Publier une annonce (ciblage strict sur une branche)'}
                      </span>
                    </p>

                    {/* Sélecteur obligatoire de branche cible (6 branches exactes) */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="adm-ann-branch"
                        className="block text-[11px] font-semibold text-zinc-200"
                      >
                        Branche cible * (obligatoire)
                      </label>
                      <select
                        id="adm-ann-branch"
                        required
                        value={annBranchId}
                        onChange={(e) => setAnnBranchId(e.target.value as StrictBranchId | '')}
                        className="w-full sm:max-w-xs rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      >
                        <option value="">-- Sélectionner une branche cible --</option>
                        {STRICT_BRANCH_DEFINITIONS.map((def) => (
                          <option key={def.id} value={def.id}>
                            {def.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        value={annTitle}
                        onChange={(e) => setAnnTitle(e.target.value)}
                        placeholder="Titre de l’annonce / offre *"
                        className="sm:col-span-2 rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={annBadge}
                        onChange={(e) => setAnnBadge(e.target.value)}
                        placeholder="Badge (ex. : -20%, Promo, Nouveau)"
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
                      <input
                        type="text"
                        value={annDateLabel}
                        onChange={(e) => setAnnDateLabel(e.target.value)}
                        placeholder="Date / validité"
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        required
                        value={annDescription}
                        onChange={(e) => setAnnDescription(e.target.value)}
                        placeholder="Description détaillée de l’offre ou annonce *"
                        className="sm:col-span-2 rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                      <label className="inline-flex items-center gap-2 text-xs text-zinc-200 cursor-pointer px-2">
                        <input
                          type="checkbox"
                          checked={annActive}
                          onChange={(e) => setAnnActive(e.target.checked)}
                          className="rounded border-white/20"
                        />
                        <span>Statut actif (visible)</span>
                      </label>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#229ED9] hover:bg-[#1b86b9] text-white text-xs font-semibold cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{editingAnnId ? 'Mettre à jour l’annonce' : 'Publier l’annonce'}</span>
                      </button>
                      {editingAnnId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAnnId(null);
                            setAnnTitle('');
                            setAnnDescription('');
                          }}
                          className="px-3 py-2 rounded-lg border border-white/15 text-xs text-zinc-300 hover:text-white cursor-pointer"
                        >
                          Annuler
                        </button>
                      )}
                    </div>
                  </form>

                  {filteredAnnouncements.length === 0 ? (
                    <p className="rounded-lg border border-white/10 bg-[#121212] p-5 text-xs text-zinc-400 text-center">
                      Aucune annonce enregistrée pour ce filtre. Utilisez le formulaire ci-dessus pour publier une offre ou annonce.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredAnnouncements.map((ann) => {
                        const likeSummary = getLikesSummary('announcement', ann.id);
                        const recency = isRecentlyCreatedOrUpdated(ann.createdAt, ann.updatedAt);
                        return (
                          <div
                            key={ann.id}
                            className="rounded-lg bg-[#121212] border border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                <span className="font-semibold text-[#229ED9]">{ann.branchName}</span>
                                <span className="px-2 py-0.5 rounded bg-[#F59E0B]/15 text-[#F59E0B] font-semibold border border-[#F59E0B]/30">
                                  {ann.badge}
                                </span>
                                <span className="font-mono-tabular text-zinc-400">{ann.dateLabel}</span>
                                <span
                                  className={`px-2 py-0.5 rounded font-semibold ${
                                    ann.active
                                      ? 'bg-emerald-500/15 text-emerald-300'
                                      : 'bg-zinc-700/40 text-zinc-400'
                                  }`}
                                >
                                  {ann.active ? 'Actif' : 'Archivé / Masqué'}
                                </span>
                                {recency && (
                                  <span className="px-2 py-0.5 rounded bg-[#C5B358]/20 text-[#C5B358] font-bold">
                                    {recency === 'updated' ? 'Mis à jour' : 'Nouveau'}
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-1 text-rose-300 font-mono-tabular">
                                  <Heart className="w-3 h-3 fill-rose-400 text-rose-400" aria-hidden="true" />
                                  {likeSummary.total}
                                </span>
                              </div>
                              <p className="text-sm font-semibold text-white">{ann.title}</p>
                              <p className="text-xs text-zinc-400">{ann.description}</p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  updateBranchAnnouncement({ ...ann, active: !ann.active });
                                  showToast(
                                    ann.active
                                      ? 'Annonce archivée et masquée du site.'
                                      : 'Annonce réactivée sur le site.'
                                  );
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#262626] hover:bg-zinc-700 text-[11px] font-medium text-zinc-200 cursor-pointer"
                              >
                                <Archive className="w-3 h-3" aria-hidden="true" />
                                <span>{ann.active ? 'Archiver' : 'Publier'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAnnId(ann.id);
                                  setAnnBranchId(normalizeBranchId(ann.branchId));
                                  setAnnTitle(ann.title);
                                  setAnnDescription(ann.description);
                                  setAnnBadge(ann.badge);
                                  setAnnDateLabel(ann.dateLabel);
                                  setAnnActive(ann.active);
                                }}
                                className="p-1.5 rounded bg-[#262626] hover:bg-zinc-700 text-zinc-300 cursor-pointer"
                                aria-label="Modifier annonce"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  deleteBranchAnnouncement(ann.id);
                                  showToast('Annonce supprimée définitivement.');
                                }}
                                className="p-1.5 rounded bg-[#262626] hover:bg-red-600/80 text-zinc-300 hover:text-white cursor-pointer"
                                aria-label="Supprimer annonce"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* CMS S : Situations du jour (Branche cible obligatoire + Clôturer/Réouvrir) */}
              {cmsSubTab === 'situations' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleSaveSituation}
                    className="rounded-xl bg-[#121212] border border-white/10 p-4 space-y-3"
                  >
                    <p className="text-xs font-semibold text-white flex items-center gap-2">
                      <Activity className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                      <span>
                        {editingSitId
                          ? 'Modifier la situation du jour'
                          : 'Publier une Situation du jour (ciblage strict sur une branche)'}
                      </span>
                    </p>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="adm-sit-branch"
                        className="block text-[11px] font-semibold text-zinc-200"
                      >
                        Branche cible * (obligatoire)
                      </label>
                      <select
                        id="adm-sit-branch"
                        required
                        value={sitBranchId}
                        onChange={(e) => setSitBranchId(e.target.value as StrictBranchId | '')}
                        className="w-full sm:max-w-xs rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      >
                        <option value="">-- Sélectionner une branche cible --</option>
                        {STRICT_BRANCH_DEFINITIONS.map((def) => (
                          <option key={def.id} value={def.id}>
                            {def.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <input
                        type="text"
                        required
                        value={sitTitle}
                        onChange={(e) => setSitTitle(e.target.value)}
                        placeholder="Titre de la situation *"
                        className="sm:col-span-2 rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                      <select
                        aria-label="Nature de la situation"
                        value={sitNature}
                        onChange={(e) => setSitNature(e.target.value as SituationNature)}
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      >
                        <option value="info">Info du jour</option>
                        <option value="ongoing">En cours</option>
                        <option value="urgent">Important / Urgent</option>
                        <option value="resolved">Résolu / Clôturé</option>
                      </select>
                      <input
                        type="text"
                        value={sitCategoryLabel}
                        onChange={(e) => setSitCategoryLabel(e.target.value)}
                        placeholder="Catégorie (ex. : Logistique, Terrain)"
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
                      <input
                        type="text"
                        value={sitDateTimeLabel}
                        onChange={(e) => setSitDateTimeLabel(e.target.value)}
                        placeholder="Date / heure (Kinshasa)"
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        required
                        value={sitSummary}
                        onChange={(e) => setSitSummary(e.target.value)}
                        placeholder="Résumé court & action en cours *"
                        className="sm:col-span-2 rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                      <label className="inline-flex items-center gap-2 text-xs text-zinc-200 cursor-pointer px-2">
                        <input
                          type="checkbox"
                          checked={sitClosed}
                          onChange={(e) => setSitClosed(e.target.checked)}
                          className="rounded border-white/20"
                        />
                        <span>Marquer clôturée</span>
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F59E0B] hover:bg-[#d98a07] text-[#121212] text-xs font-bold cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {editingSitId ? 'Mettre à jour la situation' : 'Publier la situation'}
                        </span>
                      </button>
                      {editingSitId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSitId(null);
                            setSitTitle('');
                            setSitSummary('');
                            setSitClosed(false);
                          }}
                          className="px-3 py-2 rounded-lg border border-white/15 text-xs text-zinc-300 cursor-pointer"
                        >
                          Annuler
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="space-y-2.5">
                    {filteredSituations.map((sit) => {
                      const likeSummary = getLikesSummary('situation', sit.id);
                      const recency = isRecentlyCreatedOrUpdated(sit.createdAt, sit.updatedAt);
                      return (
                        <div
                          key={sit.id}
                          className="rounded-lg bg-[#121212] border border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                              <span className="font-semibold text-[#229ED9]">{sit.branchName}</span>
                              <span className="px-2 py-0.5 rounded bg-white/[0.08] text-zinc-200 font-semibold">
                                {sit.nature === 'urgent'
                                  ? 'Urgent'
                                  : sit.nature === 'ongoing'
                                    ? 'En cours'
                                    : sit.nature === 'resolved'
                                      ? 'Résolu'
                                      : 'Info du jour'}
                              </span>
                              <span className="text-zinc-400">{sit.categoryLabel}</span>
                              <span className="font-mono-tabular text-zinc-400">
                                {sit.dateTimeLabel}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded font-semibold ${
                                  sit.closed
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : 'bg-amber-500/15 text-amber-300'
                                }`}
                              >
                                {sit.closed ? 'Clôturée' : 'Ouverte'}
                              </span>
                              {recency && (
                                <span className="px-2 py-0.5 rounded bg-[#C5B358]/20 text-[#C5B358] font-bold">
                                  {recency === 'updated' ? 'Mis à jour' : 'Nouveau'}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 text-rose-300 font-mono-tabular">
                                <Heart className="w-3 h-3 fill-rose-400 text-rose-400" aria-hidden="true" />
                                {likeSummary.total}
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-white">{sit.title}</p>
                            <p className="text-xs text-zinc-400">{sit.summary}</p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                toggleDailySituationClosed(sit.id);
                                showToast(
                                  sit.closed
                                    ? 'Situation réouverte en suivi actif.'
                                    : 'Situation clôturée.'
                                );
                              }}
                              className="px-2.5 py-1.5 rounded bg-[#262626] hover:bg-zinc-700 text-[11px] font-medium text-zinc-200 cursor-pointer"
                            >
                              {sit.closed ? 'Réouvrir' : 'Clôturer'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSitId(sit.id);
                                setSitBranchId(normalizeBranchId(sit.branchId));
                                setSitTitle(sit.title);
                                setSitNature(sit.nature);
                                setSitCategoryLabel(sit.categoryLabel);
                                setSitDateTimeLabel(sit.dateTimeLabel);
                                setSitSummary(sit.summary);
                                setSitClosed(sit.closed);
                              }}
                              className="p-1.5 rounded bg-[#262626] hover:bg-zinc-700 text-zinc-300 cursor-pointer"
                              aria-label="Modifier situation"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                deleteDailySituation(sit.id);
                                showToast('Situation supprimée.');
                              }}
                              className="p-1.5 rounded bg-[#262626] hover:bg-red-600/80 text-zinc-300 hover:text-white cursor-pointer"
                              aria-label="Supprimer situation"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* CMS L : Suivi des Likes & Engagement (Membres & Visiteurs) */}
              {cmsSubTab === 'likes' && (
                <div className="space-y-6">
                  {/* Synthèse globale */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="rounded-xl bg-[#121212] border border-white/10 p-4">
                      <p className="text-xs text-zinc-400">Total Likes enregistrés</p>
                      <p className="text-2xl font-bold font-mono-tabular text-white mt-1">
                        {likesAnalytics.total}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#121212] border border-emerald-500/30 p-4">
                      <p className="text-xs text-emerald-300">Likes Membres connectés</p>
                      <p className="text-2xl font-bold font-mono-tabular text-white mt-1">
                        {likesAnalytics.memberTotal}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#121212] border border-[#229ED9]/35 p-4">
                      <p className="text-xs text-[#60C6F7]">Likes Non-membres / Visiteurs</p>
                      <p className="text-2xl font-bold font-mono-tabular text-white mt-1">
                        {likesAnalytics.visitorTotal}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#121212] border border-[#F59E0B]/35 p-4">
                      <p className="text-xs text-[#F59E0B]">Likes Administrateur</p>
                      <p className="text-2xl font-bold font-mono-tabular text-white mt-1">
                        {likesAnalytics.adminTotal}
                      </p>
                    </div>
                  </div>

                  {/* Graphique récapitulatif des interactions par branche */}
                  <BranchEngagementChart
                    data={likesAnalytics.perBranch}
                    groupLikesCount={0}
                    selectedBranchFilter={cmsBranchFilter}
                    onSelectBranchFilter={(branchId) =>
                      setCmsBranchFilter(branchId === 'all' ? 'all' : normalizeBranchId(branchId))
                    }
                  />

                  {/* Répartition par branche (1 à 6) */}
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-zinc-200">
                      Répartition détaillée des Likes par branche (1 à 6)
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                      {likesAnalytics.perBranch.map((b) => {
                        const isSelected = cmsBranchFilter === b.id;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() =>
                              setCmsBranchFilter(isSelected ? 'all' : (b.id as StrictBranchId))
                            }
                            className={`text-left rounded-lg bg-[#121212] border p-3 space-y-1.5 transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-[#F59E0B] bg-[#F59E0B]/10'
                                : 'border-white/10 hover:border-white/25'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <MediaImage
                                src={b.logo}
                                alt={`Logo ${b.name}`}
                                compact
                                className="w-6 h-6 rounded object-contain bg-white p-0.5 shrink-0"
                              />
                              <span className="text-lg font-bold font-mono-tabular text-rose-300">
                                {b.total}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-white truncate">{b.name}</p>
                            <p className="text-[10px] text-zinc-400 font-mono-tabular">
                              Membres: {b.members} · Visiteurs: {b.visitors}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Total des likes par contenu */}
                  {likesAnalytics.perItems.length > 0 && (
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-zinc-200">
                        Classement par annonce, publication et situation
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {likesAnalytics.perItems.map((item) => (
                          <div
                            key={item.key}
                            className="rounded-lg bg-[#121212] border border-white/10 p-3 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-[10px] font-semibold text-[#F59E0B] uppercase">
                                {item.targetType === 'announcement'
                                  ? 'Annonce'
                                  : item.targetType === 'publication'
                                    ? 'Publication'
                                    : item.targetType === 'live'
                                      ? 'Live / Direct'
                                      : item.targetType === 'm3u'
                                        ? 'Streaming M3U'
                                        : 'Situation du jour'}{' '}
                                · {item.branchName}
                              </p>
                              <p className="text-xs font-semibold text-white truncate mt-0.5">
                                {item.targetTitle}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-sm font-bold font-mono-tabular text-rose-300">
                                {item.total} ♥
                              </p>
                              <p className="text-[10px] text-zinc-400 font-mono-tabular">
                                {item.members}M / {item.visitors}V / {item.admins}A
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Filtres + Journal détaillé des interactions */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Filtrer les likes par type"
                          value={likeTypeFilter}
                          onChange={(e) =>
                            setLikeTypeFilter(e.target.value as 'all' | CmsLikeTargetType)
                          }
                          className="rounded-lg border border-white/15 bg-[#121212] px-3 py-1.5 text-xs text-white"
                        >
                          <option value="all">Tous types de contenus</option>
                          <option value="announcement">Annonces</option>
                          <option value="publication">Publications</option>
                          <option value="situation">Situations du jour</option>
                          <option value="live">Lives &amp; Directs</option>
                          <option value="m3u">Streaming M3U (PMB Event)</option>
                        </select>

                        <select
                          aria-label="Filtrer par statut utilisateur"
                          value={likeUserFilter}
                          onChange={(e) =>
                            setLikeUserFilter(
                              e.target.value as 'all' | 'member' | 'visitor' | 'admin'
                            )
                          }
                          className="rounded-lg border border-white/15 bg-[#121212] px-3 py-1.5 text-xs text-white"
                        >
                          <option value="all">Tous les profils</option>
                          <option value="member">Membres connectés</option>
                          <option value="visitor">Non-membres / Visiteurs</option>
                          <option value="admin">Administrateur</option>
                        </select>

                        <input
                          type="search"
                          value={likeSearch}
                          onChange={(e) => setLikeSearch(e.target.value)}
                          placeholder="Rechercher titre, profil, branche..."
                          className="rounded-lg border border-white/15 bg-[#121212] px-3 py-1.5 text-xs text-white placeholder:text-zinc-500"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            exportLikesAsCsv(likesAnalytics.filteredLog);
                            showToast('Journal des Likes exporté en CSV.');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#229ED9] hover:bg-[#1b86b9] text-white text-xs font-semibold cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Exporter en CSV</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const branchLabel =
                              cmsBranchFilter === 'all'
                                ? 'Toutes les branches'
                                : resolveStrictBranchName(cmsBranchFilter);
                            const typeLabel =
                              likeTypeFilter === 'all' ? 'Tous types' : likeTypeFilter;
                            const userLabel =
                              likeUserFilter === 'all' ? 'Membres + Visiteurs' : likeUserFilter;
                            exportLikesAsPdf({
                              likes: likesAnalytics.filteredLog,
                              perBranch: likesAnalytics.perBranch,
                              totals: {
                                total: likesAnalytics.total,
                                members: likesAnalytics.memberTotal,
                                visitors: likesAnalytics.visitorTotal,
                              },
                              filterSummary: `${branchLabel} · ${typeLabel} · ${userLabel}`,
                            });
                            showToast('Rapport Suivi des Likes & Interactions exporté en PDF.');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F59E0B] hover:bg-[#d98a07] text-[#121212] text-xs font-bold cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Exporter en PDF</span>
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#121212]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#1c1c1e] text-zinc-300 border-b border-white/10">
                          <tr>
                            <th className="px-3.5 py-2.5 font-semibold">Type</th>
                            <th className="px-3.5 py-2.5 font-semibold">Titre</th>
                            <th className="px-3.5 py-2.5 font-semibold">Branche</th>
                            <th className="px-3.5 py-2.5 font-semibold">Statut utilisateur</th>
                            <th className="px-3.5 py-2.5 font-semibold">Identifiant / Profil</th>
                            <th className="px-3.5 py-2.5 font-semibold">Horodatage</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06]">
                          {likesAnalytics.filteredLog.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="px-4 py-6 text-center text-zinc-400">
                                Aucune interaction Like pour ce filtre.
                              </td>
                            </tr>
                          ) : (
                            likesAnalytics.filteredLog.map((l) => (
                              <tr key={l.id} className="hover:bg-[#1c1c1e]/60">
                                <td className="px-3.5 py-2.5 font-semibold text-[#F59E0B] whitespace-nowrap">
                                  {l.targetType === 'announcement'
                                    ? 'Annonce'
                                    : l.targetType === 'publication'
                                      ? 'Publication'
                                      : l.targetType === 'live'
                                        ? 'Live / Direct'
                                        : l.targetType === 'm3u'
                                          ? 'Streaming M3U'
                                          : 'Situation du jour'}
                                </td>
                                <td className="px-3.5 py-2.5 text-white max-w-[220px] truncate">
                                  {l.targetTitle}
                                </td>
                                <td className="px-3.5 py-2.5 text-zinc-300 whitespace-nowrap">
                                  {l.branchName}
                                </td>
                                <td className="px-3.5 py-2.5 whitespace-nowrap">
                                  <span
                                    className={`px-2 py-0.5 rounded font-semibold ${
                                      l.userType === 'member'
                                        ? 'bg-emerald-500/15 text-emerald-300'
                                        : l.userType === 'admin'
                                          ? 'bg-[#F59E0B]/15 text-[#F59E0B]'
                                          : 'bg-[#229ED9]/15 text-[#60C6F7]'
                                    }`}
                                  >
                                    {l.userType === 'member'
                                      ? 'Membre'
                                      : l.userType === 'admin'
                                        ? 'Administrateur'
                                        : 'Non-membre / Visiteur'}
                                  </span>
                                </td>
                                <td className="px-3.5 py-2.5 text-zinc-200 font-mono-tabular">
                                  {l.userIdentifier}
                                </td>
                                <td className="px-3.5 py-2.5 text-zinc-400 font-mono-tabular whitespace-nowrap">
                                  {l.createdAtLabel}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* CMS B : Photos & Visuels par branche */}
              {cmsSubTab === 'photos' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleSavePhoto}
                    className="rounded-xl bg-[#121212] border border-white/10 p-4 space-y-3"
                  >
                    <p className="text-xs font-semibold text-white flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-[#229ED9]" aria-hidden="true" />
                      <span>
                        {editingPhotoId
                          ? 'Modifier la photo sélectionnée'
                          : 'Uploader ou lier une photo / visuel par branche'}
                      </span>
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        aria-label="Branche cible de la photo"
                        required
                        value={photoBranchId}
                        onChange={(e) => setPhotoBranchId(e.target.value as StrictBranchId | '')}
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      >
                        <option value="">-- Branche cible * --</option>
                        {STRICT_BRANCH_DEFINITIONS.map((def) => (
                          <option key={def.id} value={def.id}>
                            {def.name}
                          </option>
                        ))}
                      </select>

                      <label className="inline-flex items-center justify-center gap-2 rounded-lg border border-dashed border-[#229ED9]/60 bg-[#1c1c1e] hover:bg-[#262626] px-3 py-2 text-xs font-semibold text-[#229ED9] cursor-pointer">
                        <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{photoUploading ? 'Envoi en cours...' : 'Choisir image (JPG, PNG, WEBP)'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          disabled={photoUploading}
                          onChange={(e) => {
                            const file = e.target.files?.[0] || null;
                            void handlePhotoFileChange(file);
                            e.target.value = '';
                          }}
                          className="sr-only"
                        />
                      </label>

                      <input
                        type="text"
                        value={photoUrl}
                        onChange={(e) => {
                          setPhotoUrl(e.target.value);
                          setPhotoStorageType('url');
                        }}
                        placeholder="Ou coller un lien image (https://...)"
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        value={photoCaption}
                        onChange={(e) => setPhotoCaption(e.target.value)}
                        placeholder="Légende / description de la photo"
                        className="flex-1 rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                      <button
                        type="submit"
                        disabled={photoUploading}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#229ED9] hover:bg-[#1b86b9] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        <span>{editingPhotoId ? 'Mettre à jour' : 'Publier la photo'}</span>
                      </button>
                      {editingPhotoId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPhotoId(null);
                            setPhotoUrl('');
                            setPhotoCaption('');
                          }}
                          className="px-3 py-2 rounded-lg border border-white/15 text-xs text-zinc-300 cursor-pointer"
                        >
                          Annuler
                        </button>
                      )}
                    </div>

                    {photoUploadMsg && (
                      <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
                        {photoUploadMsg}
                      </p>
                    )}

                    {sanitizeMediaUrl(photoUrl) && (
                      <div className="flex items-center gap-3 pt-1">
                        <MediaImage
                          src={sanitizeMediaUrl(photoUrl) || ''}
                          alt={photoCaption || 'Prévisualisation'}
                          compact
                          className="w-24 h-16 rounded-lg object-cover border border-white/15 bg-black"
                        />
                        <span className="text-[11px] text-zinc-400">
                          Prévisualisation prête pour {photoBranchId ? resolveStrictBranchName(photoBranchId) : 'la branche sélectionnée'}.
                        </span>
                      </div>
                    )}
                  </form>

                  {filteredPhotos.length === 0 ? (
                    <p className="rounded-lg border border-white/10 bg-[#121212] p-5 text-xs text-zinc-400 text-center">
                      Aucune photo ajoutée pour ce filtre. Uploadez un visuel depuis votre appareil ou via un lien ci-dessus.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredPhotos.map((photo) => (
                        <div
                          key={photo.id}
                          className="rounded-xl bg-[#121212] border border-white/10 overflow-hidden flex flex-col justify-between"
                        >
                          <div className="relative h-40 bg-black">
                            <MediaImage
                              src={sanitizeMediaUrl(photo.url) || ''}
                              alt={photo.caption}
                              fallbackTitle={photo.branchName}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 text-[10px] font-semibold text-white border border-white/15">
                              {photo.branchName}
                            </span>
                          </div>
                          <div className="p-3 flex items-center justify-between gap-2">
                            <p className="text-xs text-zinc-200 line-clamp-2">{photo.caption}</p>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPhotoId(photo.id);
                                  setPhotoBranchId(normalizeBranchId(photo.branchId));
                                  setPhotoUrl(photo.url);
                                  setPhotoCaption(photo.caption);
                                  setPhotoStorageType(photo.storageType);
                                }}
                                className="p-1.5 rounded bg-[#262626] hover:bg-zinc-700 text-zinc-300 cursor-pointer"
                                aria-label="Modifier photo"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  deleteBranchPhoto(photo.id);
                                  showToast('Photo supprimée.');
                                }}
                                className="p-1.5 rounded bg-[#262626] hover:bg-red-600/80 text-zinc-300 hover:text-white cursor-pointer"
                                aria-label="Supprimer photo"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* CMS C : Vidéos par branche */}
              {cmsSubTab === 'videos' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleSaveVideo}
                    className="rounded-xl bg-[#121212] border border-white/10 p-4 space-y-3"
                  >
                    <p className="text-xs font-semibold text-white flex items-center gap-2">
                      <Film className="w-4 h-4 text-[#A855F7]" aria-hidden="true" />
                      <span>
                        {editingVideoId
                          ? 'Modifier la vidéo sélectionnée'
                          : 'Uploader ou lier une vidéo (.mp4 / .webm) par branche'}
                      </span>
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        aria-label="Branche cible de la vidéo"
                        required
                        value={videoBranchId}
                        onChange={(e) => setVideoBranchId(e.target.value as StrictBranchId | '')}
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      >
                        <option value="">-- Branche cible * --</option>
                        {STRICT_BRANCH_DEFINITIONS.map((def) => (
                          <option key={def.id} value={def.id}>
                            {def.name}
                          </option>
                        ))}
                      </select>

                      <label className="inline-flex items-center justify-center gap-2 rounded-lg border border-dashed border-purple-400/60 bg-[#1c1c1e] hover:bg-[#262626] px-3 py-2 text-xs font-semibold text-purple-300 cursor-pointer">
                        <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{videoUploading ? 'Upload vidéo...' : 'Uploader vidéo (.mp4 / .webm)'}</span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm"
                          disabled={videoUploading}
                          onChange={(e) => {
                            const file = e.target.files?.[0] || null;
                            void handleVideoFileChange(file);
                            e.target.value = '';
                          }}
                          className="sr-only"
                        />
                      </label>

                      <input
                        type="text"
                        value={videoUrl}
                        onChange={(e) => {
                          setVideoUrl(e.target.value);
                          setVideoStorageType('url');
                        }}
                        placeholder="Ou lien vidéo .mp4/.webm (https://...)"
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        value={videoTitle}
                        onChange={(e) => setVideoTitle(e.target.value)}
                        placeholder="Titre de la vidéo *"
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={videoDescription}
                        onChange={(e) => setVideoDescription(e.target.value)}
                        placeholder="Description courte de la vidéo"
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={videoUploading}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#229ED9] hover:bg-[#1b86b9] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                        >
                          <Plus className="w-4 h-4" aria-hidden="true" />
                          <span>{editingVideoId ? 'Mettre à jour' : 'Publier la vidéo'}</span>
                        </button>
                        {editingVideoId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingVideoId(null);
                              setVideoUrl('');
                              setVideoTitle('');
                              setVideoDescription('');
                            }}
                            className="px-3 py-2 rounded-lg border border-white/15 text-xs text-zinc-300 cursor-pointer"
                          >
                            Annuler
                          </button>
                        )}
                      </div>
                    </div>

                    {videoUploadMsg && (
                      <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
                        {videoUploadMsg}
                      </p>
                    )}

                    {sanitizeMediaUrl(videoUrl) && (
                      <div className="pt-1 max-w-sm">
                        <video
                          controls
                          preload="metadata"
                          src={sanitizeMediaUrl(videoUrl) || ''}
                          className="w-full rounded-lg border border-white/15 bg-black max-h-48"
                        />
                      </div>
                    )}
                  </form>

                  {filteredVideos.length === 0 ? (
                    <p className="rounded-lg border border-white/10 bg-[#121212] p-5 text-xs text-zinc-400 text-center">
                      Aucune vidéo ajoutée pour ce filtre. Uploadez un fichier .mp4/.webm ou collez un lien vidéo ci-dessus.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredVideos.map((vid) => (
                        <div
                          key={vid.id}
                          className="rounded-xl bg-[#121212] border border-white/10 overflow-hidden flex flex-col justify-between"
                        >
                          <video
                            controls
                            preload="metadata"
                            src={sanitizeMediaUrl(vid.url) || ''}
                            className="w-full h-48 bg-black object-cover"
                          />
                          <div className="p-3.5 flex items-start justify-between gap-2">
                            <div>
                              <span className="text-[11px] font-semibold text-[#A855F7]">
                                {vid.branchName}
                              </span>
                              <p className="text-sm font-semibold text-white mt-0.5">{vid.title}</p>
                              {vid.description && (
                                <p className="text-xs text-zinc-400 mt-1">{vid.description}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingVideoId(vid.id);
                                  setVideoBranchId(vid.branchId);
                                  setVideoUrl(vid.url);
                                  setVideoTitle(vid.title);
                                  setVideoDescription(vid.description);
                                  setVideoStorageType(vid.storageType);
                                }}
                                className="p-1.5 rounded bg-[#262626] hover:bg-zinc-700 text-zinc-300 cursor-pointer"
                                aria-label="Modifier vidéo"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  deleteBranchVideo(vid.id);
                                  showToast('Vidéo supprimée.');
                                }}
                                className="p-1.5 rounded bg-[#262626] hover:bg-red-600/80 text-zinc-300 hover:text-white cursor-pointer"
                                aria-label="Supprimer vidéo"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* CMS D : Autres informations par branche */}
              {cmsSubTab === 'branchInfo' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleSaveBranchExtraInfo}
                    className="rounded-xl bg-[#121212] border border-white/10 p-4 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs font-semibold text-white flex items-center gap-2">
                        <Info className="w-4 h-4 text-[#229ED9]" aria-hidden="true" />
                        <span>Tarifs, horaires, contacts et notes par branche</span>
                      </p>
                      <select
                        aria-label="Branche à configurer"
                        required
                        value={infoBranchId}
                        onChange={(e) => setInfoBranchId(e.target.value as StrictBranchId)}
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      >
                        {STRICT_BRANCH_DEFINITIONS.map((def) => (
                          <option key={def.id} value={def.id}>
                            {def.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-zinc-300 mb-1">
                          Tarifs / Conditions commerciales
                        </label>
                        <textarea
                          rows={2}
                          value={infoPricing}
                          onChange={(e) => setInfoPricing(e.target.value)}
                          placeholder="Ex. : Livraison gratuite dès 100 $ USD, tarifs dégressifs revendeurs..."
                          className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-zinc-300 mb-1">
                          Horaires d’ouverture spécifiques
                        </label>
                        <textarea
                          rows={2}
                          value={infoHours}
                          onChange={(e) => setInfoHours(e.target.value)}
                          placeholder="Ex. : Lun – Sam : 08h00 – 18h00 (Kinshasa)"
                          className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-zinc-300 mb-1">
                          Contacts / Adresse spécifique
                        </label>
                        <textarea
                          rows={2}
                          value={infoContactAddress}
                          onChange={(e) => setInfoContactAddress(e.target.value)}
                          placeholder="Ex. : Guichet Bandal Synkin · +243 89 66 60 558"
                          className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-zinc-300 mb-1">
                          Notes importantes & modalités
                        </label>
                        <textarea
                          rows={2}
                          value={infoNotes}
                          onChange={(e) => setInfoNotes(e.target.value)}
                          placeholder="Ex. : Documents requis, délais de traitement, garanties..."
                          className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F59E0B] hover:bg-[#d98a07] text-[#121212] text-xs font-bold cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>Enregistrer les informations de la branche</span>
                    </button>
                  </form>

                  {/* Aperçu des informations configurées par branche */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {Object.entries(cms.branchExtraInfo)
                      .filter(
                        ([bId, info]) =>
                          (cmsBranchFilter === 'all' ||
                            normalizeBranchId(bId) === cmsBranchFilter) &&
                          (info.pricingConditions ||
                            info.openingHours ||
                            info.specificContactAddress ||
                            info.importantNotes)
                      )
                      .map(([bId, info]) => {
                        const strictId = normalizeBranchId(bId);
                        const bLabel = resolveStrictBranchName(strictId);
                        return (
                          <div
                            key={bId}
                            className="rounded-lg bg-[#121212] border border-white/10 p-3.5 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#229ED9]">{bLabel}</span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setInfoBranchId(strictId)}
                                  className="px-2 py-1 rounded bg-[#262626] hover:bg-zinc-700 text-[11px] text-zinc-200 cursor-pointer"
                                >
                                  Modifier
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    saveBranchExtraInfo(bId, {
                                      pricingConditions: '',
                                      openingHours: '',
                                      specificContactAddress: '',
                                      importantNotes: '',
                                    });
                                    showToast(`Informations effacées pour ${bLabel}.`);
                                  }}
                                  className="px-2 py-1 rounded bg-[#262626] hover:bg-red-600/80 text-[11px] text-zinc-300 hover:text-white cursor-pointer"
                                >
                                  Effacer
                                </button>
                              </div>
                            </div>
                            {info.pricingConditions && (
                              <p className="text-[11px] text-zinc-300">
                                <strong className="text-[#F59E0B]">Tarifs :</strong>{' '}
                                {info.pricingConditions}
                              </p>
                            )}
                            {info.openingHours && (
                              <p className="text-[11px] text-zinc-300">
                                <strong className="text-[#229ED9]">Horaires :</strong>{' '}
                                {info.openingHours}
                              </p>
                            )}
                            {info.specificContactAddress && (
                              <p className="text-[11px] text-zinc-300">
                                <strong className="text-emerald-400">Contact :</strong>{' '}
                                {info.specificContactAddress}
                              </p>
                            )}
                            {info.importantNotes && (
                              <p className="text-[11px] text-zinc-400">
                                <strong className="text-zinc-200">Notes :</strong>{' '}
                                {info.importantNotes}
                              </p>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* CMS 1 : Services par branche */}
              {cmsSubTab === 'services' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {PMB_BRANCHES.map((branch) => (
                      <button
                        key={branch.id}
                        type="button"
                        onClick={() => {
                          setCmsBranchId(branch.id);
                          setEditingServiceIdx(null);
                        }}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                          cmsBranchId === branch.id
                            ? 'bg-[#262626] text-white border-[#229ED9]'
                            : 'bg-[#121212] text-zinc-400 border-white/10 hover:text-white'
                        }`}
                      >
                        <MediaImage
                          src={branch.logoImage}
                          alt={`Logo ${branch.name}`}
                          compact
                          className="w-5 h-5 rounded object-contain bg-white p-0.5"
                        />
                        <span>{branch.name}</span>
                      </button>
                    ))}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newServiceText.trim()) return;
                      addBranchService(cmsBranchId, newServiceText);
                      setNewServiceText('');
                      showToast('Service ajouté et visible immédiatement sur le site.');
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={newServiceText}
                      onChange={(e) => setNewServiceText(e.target.value)}
                      placeholder="Ajouter une nouvelle prestation à cette branche..."
                      className="flex-1 rounded-lg border border-white/15 bg-[#121212] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#229ED9] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#229ED9] hover:bg-[#1b86b9] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Publier</span>
                    </button>
                  </form>

                  <ul className="space-y-2">
                    {(cms.branchServices[cmsBranchId] || []).map((srv, idx) => (
                      <li
                        key={`${cmsBranchId}-${idx}`}
                        className="rounded-lg bg-[#121212] border border-white/10 p-3 flex items-center justify-between gap-3"
                      >
                        {editingServiceIdx === idx ? (
                          <div className="flex-1 flex items-center gap-2">
                            <input
                              type="text"
                              value={editingServiceText}
                              onChange={(e) => setEditingServiceText(e.target.value)}
                              className="flex-1 rounded border border-[#229ED9] bg-[#1c1c1e] px-3 py-1.5 text-xs text-white"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                updateBranchService(cmsBranchId, idx, editingServiceText);
                                setEditingServiceIdx(null);
                                showToast('Prestation modifiée en direct.');
                              }}
                              className="px-3 py-1.5 rounded bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              Enregistrer
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="text-xs sm:text-sm text-zinc-200">{srv}</span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingServiceIdx(idx);
                                  setEditingServiceText(srv);
                                }}
                                aria-label="Modifier"
                                className="p-1.5 rounded bg-[#262626] hover:bg-zinc-700 text-zinc-300 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  deleteBranchService(cmsBranchId, idx);
                                  showToast('Prestation supprimée.');
                                }}
                                aria-label="Supprimer"
                                className="p-1.5 rounded bg-[#262626] hover:bg-red-600/80 text-zinc-300 hover:text-white cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* CMS 2 : FAQ */}
              {cmsSubTab === 'faqs' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleSaveFaq}
                    className="rounded-xl bg-[#121212] border border-white/10 p-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={faqCategory}
                        onChange={(e) => setFaqCategory(e.target.value)}
                        placeholder="Catégorie (ex. : PMB Fondation)"
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        required
                        value={faqQuestion}
                        onChange={(e) => setFaqQuestion(e.target.value)}
                        placeholder="Question FAQ *"
                        className="sm:col-span-2 rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        required
                        value={faqAnswer}
                        onChange={(e) => setFaqAnswer(e.target.value)}
                        placeholder="Réponse officielle *"
                        className="flex-1 rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#229ED9] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{editingFaqId ? 'Mettre à jour FAQ' : 'Publier FAQ'}</span>
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2.5">
                    {cms.faqs.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg bg-[#121212] border border-white/10 p-3.5 flex items-start justify-between gap-3"
                      >
                        <div>
                          <p className="text-[11px] font-semibold text-[#229ED9]">{item.category}</p>
                          <p className="text-xs sm:text-sm font-semibold text-white mt-0.5">
                            {item.question}
                          </p>
                          <p className="text-xs text-zinc-400 mt-1">{item.answer}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingFaqId(item.id);
                              setFaqCategory(item.category);
                              setFaqQuestion(item.question);
                              setFaqAnswer(item.answer);
                            }}
                            className="p-1.5 rounded bg-[#262626] hover:bg-zinc-700 text-zinc-300 cursor-pointer"
                            aria-label="Modifier FAQ"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteFaqItem(item.id);
                              showToast('Question supprimée de la FAQ.');
                            }}
                            className="p-1.5 rounded bg-[#262626] hover:bg-red-600/80 text-zinc-300 hover:text-white cursor-pointer"
                            aria-label="Supprimer FAQ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* CMS 3 : Publications & Actus des 6 branches (Isolation stricte + Archivage + Likes) */}
              {cmsSubTab === 'actus' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleSaveActu}
                    className="rounded-xl bg-[#121212] border border-white/10 p-4 space-y-3"
                  >
                    <p className="text-xs font-semibold text-white flex items-center gap-2">
                      <Newspaper className="w-4 h-4 text-[#229ED9]" aria-hidden="true" />
                      <span>
                        {editingActuId
                          ? 'Modifier la publication sélectionnée'
                          : 'Ajouter une publication (ciblage strict sur une branche)'}
                      </span>
                    </p>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="adm-actu-branch"
                        className="block text-[11px] font-semibold text-zinc-200"
                      >
                        Branche cible * (obligatoire)
                      </label>
                      <select
                        id="adm-actu-branch"
                        required
                        value={actuBranchId}
                        onChange={(e) => setActuBranchId(e.target.value as StrictBranchId | '')}
                        className="w-full sm:max-w-xs rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      >
                        <option value="">-- Sélectionner une branche cible --</option>
                        {STRICT_BRANCH_DEFINITIONS.map((def) => (
                          <option key={def.id} value={def.id}>
                            {def.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <select
                        value={actuType}
                        onChange={(e) => setActuType(e.target.value as NewsActuItem['type'])}
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      >
                        <option value="Actualité">Actualité</option>
                        <option value="Événement">Événement</option>
                        <option value="Webinaire">Webinaire</option>
                        <option value="Action Sociale">Action Sociale</option>
                        <option value="Logistique">Logistique</option>
                      </select>
                      <input
                        type="text"
                        required
                        value={actuTitle}
                        onChange={(e) => setActuTitle(e.target.value)}
                        placeholder="Titre de la publication *"
                        className="sm:col-span-3 rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <input
                        type="text"
                        value={actuDateLabel}
                        onChange={(e) => setActuDateLabel(e.target.value)}
                        placeholder="Date (ex. : 25 Nov 2026 · 10h00)"
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={actuLocation}
                        onChange={(e) => setActuLocation(e.target.value)}
                        placeholder="Lieu (ex. : Bandal Synkin)"
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        required
                        value={actuSummary}
                        onChange={(e) => setActuSummary(e.target.value)}
                        placeholder="Résumé / Contenu *"
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          className="flex-1 px-4 py-2 rounded-lg bg-[#229ED9] hover:bg-[#1b86b9] text-white text-xs font-semibold cursor-pointer"
                        >
                          {editingActuId ? 'Mettre à jour' : 'Publier'}
                        </button>
                        {editingActuId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingActuId(null);
                              setActuTitle('');
                              setActuSummary('');
                            }}
                            className="px-3 py-2 rounded-lg border border-white/15 text-xs text-zinc-300 cursor-pointer"
                          >
                            Annuler
                          </button>
                        )}
                      </div>
                    </div>
                  </form>

                  <div className="space-y-2.5">
                    {filteredActus.map((actu) => {
                      const likeSummary = getLikesSummary('publication', actu.id);
                      const recency = isRecentlyCreatedOrUpdated(actu.createdAt, actu.updatedAt);
                      return (
                        <div
                          key={actu.id}
                          className="rounded-lg bg-[#121212] border border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                              <span className="font-semibold text-[#F59E0B]">{actu.type}</span>
                              <span className="font-semibold text-[#229ED9]">{actu.branchName}</span>
                              <span className="font-mono-tabular text-zinc-400">
                                {actu.dateLabel}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded font-semibold ${
                                  actu.archived
                                    ? 'bg-zinc-700/40 text-zinc-400'
                                    : 'bg-emerald-500/15 text-emerald-300'
                                }`}
                              >
                                {actu.archived ? 'Archivé / Masqué' : 'Publié'}
                              </span>
                              {recency && (
                                <span className="px-2 py-0.5 rounded bg-[#C5B358]/20 text-[#C5B358] font-bold">
                                  {recency === 'updated' ? 'Mis à jour' : 'Nouveau'}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 text-rose-300 font-mono-tabular">
                                <Heart className="w-3 h-3 fill-rose-400 text-rose-400" aria-hidden="true" />
                                {likeSummary.total}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm font-semibold text-white">
                              {actu.title}
                            </p>
                            <p className="text-xs text-zinc-400">
                              {actu.location} — {actu.summary}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                toggleNewsActuArchive(actu.id);
                                showToast(
                                  actu.archived
                                    ? 'Publication restaurée sur le site.'
                                    : 'Publication archivée et masquée du site.'
                                );
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#262626] hover:bg-zinc-700 text-[11px] font-medium text-zinc-200 cursor-pointer"
                            >
                              <Archive className="w-3 h-3" aria-hidden="true" />
                              <span>{actu.archived ? 'Publier' : 'Archiver'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingActuId(actu.id);
                                setActuBranchId(normalizeBranchId(actu.branchId));
                                setActuType(actu.type);
                                setActuTitle(actu.title);
                                setActuDateLabel(actu.dateLabel);
                                setActuLocation(actu.location);
                                setActuSummary(actu.summary);
                              }}
                              className="p-1.5 rounded bg-[#262626] hover:bg-zinc-700 text-zinc-300 cursor-pointer"
                              aria-label="Modifier publication"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                deleteNewsActu(actu.id);
                                showToast('Publication supprimée du fil public.');
                              }}
                              className="p-1.5 rounded bg-[#262626] hover:bg-red-600/80 text-zinc-300 hover:text-white cursor-pointer"
                              aria-label="Supprimer publication"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* CMS 4 : Projets PMB Fondation */}
              {cmsSubTab === 'projects' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleSaveProject}
                    className="rounded-xl bg-[#121212] border border-white/10 p-4 space-y-3"
                  >
                    <p className="text-xs font-semibold text-white">
                      {editingProjectId
                        ? 'Modifier le projet sélectionné'
                        : 'Ajouter un nouveau projet social (PMB Fondation)'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <input
                        type="text"
                        required
                        value={projTitle}
                        onChange={(e) => setProjTitle(e.target.value)}
                        placeholder="Titre du projet *"
                        className="sm:col-span-2 rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={projLocation}
                        onChange={(e) => setProjLocation(e.target.value)}
                        placeholder="Lieu (ex. : Matete, Kinshasa)"
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                      <select
                        value={projStatus}
                        onChange={(e) =>
                          setProjStatus(e.target.value as FondationProjectItem['status'])
                        }
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      >
                        <option value="En cours">En cours</option>
                        <option value="Planifié">Planifié</option>
                        <option value="Réalisé">Réalisé</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <input
                        type="text"
                        value={projDateLabel}
                        onChange={(e) => setProjDateLabel(e.target.value)}
                        placeholder="Période (ex. : Décembre 2026)"
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        required
                        value={projSummary}
                        onChange={(e) => setProjSummary(e.target.value)}
                        placeholder="Description courte du projet *"
                        className="sm:col-span-2 rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-[#F59E0B] text-[#121212] text-xs font-bold cursor-pointer"
                      >
                        {editingProjectId ? 'Mettre à jour' : 'Publier le projet'}
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2.5">
                    {cms.fondationProjects.map((proj) => (
                      <div
                        key={proj.id}
                        className="rounded-lg bg-[#121212] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {proj.title}{' '}
                            <span className="text-xs font-mono-tabular text-[#F59E0B]">
                              · {proj.status} · {proj.dateLabel}
                            </span>
                          </p>
                          <p className="text-xs text-zinc-400 mt-0.5">
                            {proj.location} — {proj.summary}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProjectId(proj.id);
                              setProjTitle(proj.title);
                              setProjLocation(proj.location);
                              setProjStatus(proj.status);
                              setProjDateLabel(proj.dateLabel);
                              setProjSummary(proj.summary);
                            }}
                            className="p-1.5 rounded bg-[#262626] hover:bg-zinc-700 text-zinc-300 cursor-pointer"
                            aria-label="Modifier projet"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteFondationProject(proj.id);
                              showToast('Projet supprimé.');
                            }}
                            className="p-1.5 rounded bg-[#262626] hover:bg-red-600/80 text-zinc-300 hover:text-white cursor-pointer"
                            aria-label="Supprimer projet"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* CMS 5 : Articles Shop & Store */}
              {cmsSubTab === 'articles' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleSaveArticle}
                    className="rounded-xl bg-[#121212] border border-white/10 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
                  >
                    <select
                      value={artBranchId}
                      onChange={(e) =>
                        setArtBranchId(e.target.value as CatalogArticleItem['branchId'])
                      }
                      className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                    >
                      <option value="pmb-shop">PMB Shop</option>
                      <option value="pmb-store">PMB Store</option>
                    </select>
                    <input
                      type="text"
                      required
                      value={artTitle}
                      onChange={(e) => setArtTitle(e.target.value)}
                      placeholder="Nom de l’article *"
                      className="lg:col-span-2 rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={artDescription}
                      onChange={(e) => setArtDescription(e.target.value)}
                      placeholder="Description courte"
                      className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      required
                      value={artPrice}
                      onChange={(e) => setArtPrice(e.target.value)}
                      placeholder="Prix (ex. : 25 $ USD) *"
                      className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
                    />
                    <div className="flex gap-2">
                      <select
                        value={artInStock ? 'true' : 'false'}
                        onChange={(e) => setArtInStock(e.target.value === 'true')}
                        className="rounded-lg border border-white/15 bg-[#1c1c1e] px-2 py-2 text-xs text-white"
                      >
                        <option value="true">Disponible</option>
                        <option value="false">Sur commande</option>
                      </select>
                      <button
                        type="submit"
                        className="px-3.5 py-2 rounded-lg bg-[#229ED9] text-white text-xs font-semibold cursor-pointer shrink-0"
                      >
                        {editingArticleId ? 'MAJ' : 'Ajouter'}
                      </button>
                    </div>
                  </form>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {cms.catalogArticles.map((art) => (
                      <div
                        key={art.id}
                        className="rounded-lg bg-[#121212] border border-white/10 p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs text-zinc-400">
                            <ShoppingBag className="w-3.5 h-3.5 text-[#229ED9]" aria-hidden="true" />
                            <span>{art.branchName}</span>
                            <span>·</span>
                            <span className="truncate">{art.description}</span>
                          </div>
                          <p className="text-sm font-semibold text-white truncate mt-0.5">
                            {art.title}
                          </p>
                          <p className="text-xs font-mono-tabular text-[#F59E0B] mt-0.5">
                            {art.priceLabel} · {art.inStock ? 'Disponible' : 'Sur commande'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingArticleId(art.id);
                              setArtBranchId(art.branchId);
                              setArtTitle(art.title);
                              setArtDescription(art.description);
                              setArtPrice(art.priceLabel);
                              setArtInStock(art.inStock);
                            }}
                            className="p-1.5 rounded bg-[#262626] hover:bg-zinc-700 text-zinc-300 cursor-pointer"
                            aria-label="Modifier article"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteCatalogArticle(art.id);
                              showToast('Article supprimé du catalogue.');
                            }}
                            className="p-1.5 rounded bg-[#262626] hover:bg-red-600/80 text-zinc-300 hover:text-white cursor-pointer"
                            aria-label="Supprimer article"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
