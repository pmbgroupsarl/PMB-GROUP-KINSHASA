import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import {
  CatalogArticleItem,
  DEFAULT_CATALOG_ARTICLES,
  DEFAULT_FONDATION_PROJECTS,
  FAQItem,
  FondationProjectItem,
  PMB_BRANCHES,
  pmbFaqData,
} from '../data/pmbData';
import { getHolidayPhase } from './holidayPhase';
import { MembershipPaymentTicket } from './membershipPayment';
import { monitoredFetch } from './selfHealingMonitor';
import type {
  BranchAnnouncementItem,
  BranchExtraInfo,
  BranchPhotoItem,
  BranchVideoItem,
  CmsBranchScope,
  CmsLikeRecord,
  CmsLikeTargetType,
  DailySituationItem,
  SituationNature,
  StrictBranchId,
} from '../types/cms';
import type {
  BranchSocialPages,
  LivePlatform,
  LiveStatus,
  LiveStreamItem,
  SocialPageScope,
} from '../types/live';
import { validateDirectStreamUrl, validateLiveSocialUrl } from '../types/live';
import type { M3uStreamItem, StreamStatus } from '../types/m3u';
import { isValidStreamUrl } from '../utils/m3uParser';
import {
  getOrCreateVisitorSession,
  normalizeBranchId,
  resolveStrictBranchName,
} from '../services/cmsService';

export type {
  BranchAnnouncementItem,
  BranchExtraInfo,
  BranchPhotoItem,
  BranchSocialPages,
  BranchVideoItem,
  CmsBranchScope,
  CmsLikeRecord,
  CmsLikeTargetType,
  DailySituationItem,
  LivePlatform,
  LiveStatus,
  LiveStreamItem,
  M3uStreamItem,
  SituationNature,
  SocialPageScope,
  StreamStatus,
  StrictBranchId,
};

export type PmbTheme = 'dark' | 'eco' | 'light' | 'festive';

export interface MaintenanceState {
  enabled: boolean;
  message: string;
  updatedAt: string;
}

export const DEFAULT_MAINTENANCE_MESSAGE =
  "Site en cours de maintenance. L'équipe de PMB GROUP SARL optimise vos services. Nous revenons très vite !";

export type SubscriptionStatus =
  | 'En attente de validation'
  | 'Actif'
  | 'Expire bientôt'
  | 'Expiré'
  | 'Don ponctuel confirmé';

export type OrderStatus = 'En attente' | 'Confirmée' | 'Livrée / Terminée';

export interface MemberAccount {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  password: string;
  createdAt: string;
}

export interface MembershipSubscriberRecord {
  id: string;
  dossierId: string;
  kind: 'member' | 'visitor';
  accountEmail?: string;
  branchId: string;
  branchName: string;
  fullName: string;
  gender: string;
  birthDate: string;
  birthPlace: string;
  address: string;
  phone: string;
  email: string;
  category: string;
  subscriptionStatus: SubscriptionStatus;
  expiresAtIso: string | null;
  expiresAtLabel: string;
  lastReminderAtLabel: string | null;
  paymentTicket: MembershipPaymentTicket | null;
  createdAtLabel: string;
  extraRows?: Array<{ label: string; value: string }>;
  commitmentText?: string;
  photoDataUrl?: string | null;
}

export interface MemberNotification {
  id: string;
  memberEmail: string;
  memberName: string;
  branchName: string;
  title: string;
  message: string;
  type: 'renewal_auto' | 'admin_reminder' | 'validation';
  createdAtLabel: string;
  read: boolean;
}

export interface BranchOrderRecord {
  id: string;
  reference: string;
  branchId: string;
  branchName: string;
  customerName: string;
  customerContact: string;
  serviceOrArticle: string;
  amountLabel: string;
  status: OrderStatus;
  createdAtLabel: string;
}

export interface NewsActuItem {
  id: string;
  branchId: StrictBranchId;
  targetBranches?: StrictBranchId[];
  branchName: string;
  type: 'Actualité' | 'Webinaire' | 'Événement' | 'Logistique' | 'Action Sociale';
  title: string;
  dateLabel: string;
  location: string;
  summary: string;
  rsvpCount: number;
  archived?: boolean;
  isUpdated?: boolean;
  updatedAt?: string;
  createdAt?: string;
}

export interface CmsContentState {
  branchServices: Record<string, string[]>;
  fondationProjects: FondationProjectItem[];
  catalogArticles: CatalogArticleItem[];
  faqs: FAQItem[];
  newsActus: NewsActuItem[];
  branchAnnouncements: BranchAnnouncementItem[];
  branchPhotos: BranchPhotoItem[];
  branchVideos: BranchVideoItem[];
  branchExtraInfo: Record<string, BranchExtraInfo>;
  dailySituations: DailySituationItem[];
  likes: CmsLikeRecord[];
  liveStreams: LiveStreamItem[];
  m3uStreams: M3uStreamItem[];
  socialPages: Partial<Record<SocialPageScope, BranchSocialPages>>;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  preferredBranch: string;
  createdAtLabel: string;
}

const STORAGE_KEYS = {
  accounts: 'pmb_member_accounts_v2',
  currentEmail: 'pmb_current_member_email_v2',
  memberships: 'pmb_memberships_records_v2',
  notifications: 'pmb_member_notifications_v2',
  orders: 'pmb_branch_orders_v2',
  cms: 'pmb_cms_content_v2',
  newsletter: 'pmb_newsletter_subscribers_v2',
  theme: 'pmb_portal_theme_v1',
  maintenance: 'pmb_maintenance_mode_v1',
} as const;

function buildDefaultBranchServices(): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const branch of PMB_BRANCHES) {
    map[branch.id] = [...branch.services];
  }
  return map;
}

function isoDaysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function formatFrDateFromIso(iso: string | null): string {
  if (!iso) return 'Ponctuel';
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

const DEFAULT_ACCOUNTS: MemberAccount[] = [
  {
    id: 'acc-1',
    fullName: 'MBOZI BELOTI PRISCA',
    email: 'mboziprisca37@gmail.com',
    phone: '+243 896 660 558',
    password: 'pmb2026',
    createdAt: '2026-11-19T12:00:00.000Z',
  },
  {
    id: 'acc-2',
    fullName: 'Patrick Kabasele',
    email: 'patrick.kabasele@pmb-demo.cd',
    phone: '+243 812 345 678',
    password: 'pmb2026',
    createdAt: '2026-10-25T09:30:00.000Z',
  },
  {
    id: 'acc-3',
    fullName: 'Sarah Ngalula',
    email: 'sarah.ngalula@pmb-demo.cd',
    phone: '+243 998 112 233',
    password: 'pmb2026',
    createdAt: '2026-10-01T14:00:00.000Z',
  },
];

function createDefaultMemberships(): MembershipSubscriberRecord[] {
  const expSoonIso = isoDaysFromNow(5);
  const expiredIso = isoDaysFromNow(-4);
  const validLongIso = isoDaysFromNow(28);

  return [
    {
      id: 'mem-1',
      dossierId: 'PMB-FOND-2026-1119-45',
      kind: 'member',
      accountEmail: 'mboziprisca37@gmail.com',
      branchId: 'pmb-fondation',
      branchName: 'PMB Fondation',
      fullName: 'MBOZI BELOTI PRISCA',
      gender: 'Féminin',
      birthDate: '1996-05-22',
      birthPlace: 'Q. Kwenge, C. Matete, Kinshasa, République Démocratique du Congo, Afrique',
      address: 'C. Matete, Q. Kwenge, Avenue Sous-Région, N° 33',
      phone: '+243 896 660 558',
      email: 'mboziprisca37@gmail.com',
      category: 'Membre effectif',
      subscriptionStatus: 'En attente de validation',
      expiresAtIso: validLongIso,
      expiresAtLabel: formatFrDateFromIso(validLongIso),
      lastReminderAtLabel: null,
      createdAtLabel: '19/11/2026',
      commitmentText:
        'Je soussigné(e), certifie que les renseignements fournis dans cette fiche sont exacts. Je sollicite mon adhésion à PMB Fondation et m’engage à respecter ses statuts, son règlement d’ordre intérieur, ses valeurs ainsi que les décisions régulièrement prises par ses organes. Fait à Kinshasa, le 19/11/2026.',
      extraRows: [
        { label: 'État civil', value: 'Célibataire' },
        { label: 'Nationalité', value: 'Congolaise (RDC)' },
        { label: 'Profession', value: 'Libérale' },
        { label: 'E-mail', value: 'mboziprisca37@gmail.com' },
        { label: "Contact d'urgence", value: '+243 833 993 994' },
        { label: 'Domaine / Commission', value: 'Logistique, sensibilisation & appui de terrain' },
        { label: "Motif d'adhésion", value: 'Aider les enfants dans le besoin' },
      ],
      paymentTicket: {
        ticketNumber: 'TKT-PMB-20261119-6UAX',
        issuedAt: '2026-11-19T13:05:00.000Z',
        issuedAtLabel: '19/11/2026 13:05',
        candidateName: 'MBOZI BELOTI PRISCA',
        category: 'Membre effectif',
        paymentMethod: 'mobile_money',
        paymentMethodLabel: 'Mobile Money',
        channelUsedLabel: 'Orange Money — +243 896 660 558',
        destinationAccount: '+243 896 660 558',
        amountUsd: 50,
        transactionRef: 'Mbozi Prisca',
        proofFileName: null,
        status:
          'Preuve de paiement enregistrée (en attente de validation par les organes compétents)',
      },
    },
    {
      id: 'mem-2',
      dossierId: 'PMB-FOND-2026-1025-12',
      kind: 'member',
      accountEmail: 'patrick.kabasele@pmb-demo.cd',
      branchId: 'pmb-fondation',
      branchName: 'PMB Fondation',
      fullName: 'Patrick Kabasele',
      gender: 'Masculin',
      birthDate: '1989-03-14',
      birthPlace: 'C. Kalamu, Kinshasa, République Démocratique du Congo, Afrique',
      address: 'C. Bandalungwa, Q. Synkin, Av. Kisangani, N° 18',
      phone: '+243 812 345 678',
      email: 'patrick.kabasele@pmb-demo.cd',
      category: 'Membre effectif',
      subscriptionStatus: 'Expire bientôt',
      expiresAtIso: expSoonIso,
      expiresAtLabel: formatFrDateFromIso(expSoonIso),
      lastReminderAtLabel: '18/11/2026 09:30',
      createdAtLabel: '25/10/2026',
      paymentTicket: {
        ticketNumber: 'TKT-PMB-20261025-4K9B',
        issuedAt: '2026-10-25T09:35:00.000Z',
        issuedAtLabel: '25/10/2026 09:35',
        candidateName: 'Patrick Kabasele',
        category: 'Membre effectif',
        paymentMethod: 'mobile_money',
        paymentMethodLabel: 'Mobile Money',
        channelUsedLabel: 'M-Pesa — +243 83 39 93 994',
        destinationAccount: '+243 83 39 93 994',
        amountUsd: 25,
        transactionRef: 'MP-261025-8841',
        proofFileName: null,
        status:
          'Preuve de paiement enregistrée (en attente de validation par les organes compétents)',
      },
    },
    {
      id: 'mem-3',
      dossierId: 'PMB-EVT-2026-1001-09',
      kind: 'member',
      accountEmail: 'sarah.ngalula@pmb-demo.cd',
      branchId: 'pmb-event',
      branchName: 'PMB Event',
      fullName: 'Sarah Ngalula',
      gender: 'Féminin',
      birthDate: '1993-08-19',
      birthPlace: 'C. Gombe, Kinshasa, République Démocratique du Congo, Afrique',
      address: 'C. Ngaliema, Q. Joli Parc, Av. des Flamboyants, N° 07',
      phone: '+243 998 112 233',
      email: 'sarah.ngalula@pmb-demo.cd',
      category: 'Membre effectif',
      subscriptionStatus: 'Expiré',
      expiresAtIso: expiredIso,
      expiresAtLabel: formatFrDateFromIso(expiredIso),
      lastReminderAtLabel: '16/11/2026 14:15',
      createdAtLabel: '01/10/2026',
      paymentTicket: {
        ticketNumber: 'TKT-PMB-20261001-9Z2P',
        issuedAt: '2026-10-01T14:10:00.000Z',
        issuedAtLabel: '01/10/2026 14:10',
        candidateName: 'Sarah Ngalula',
        category: 'Membre effectif',
        paymentMethod: 'card_visa_mastercard',
        paymentMethodLabel: 'Mastercard / Visa',
        channelUsedLabel: 'Mastercard / Visa (•••• 4491)',
        destinationAccount: 'Mastercard / Visa •••• 4491 (PMB GROUP SARL)',
        amountUsd: 30,
        transactionRef: 'AUTH-99104E',
        proofFileName: null,
        status:
          'Preuve de paiement enregistrée (en attente de validation par les organes compétents)',
      },
    },
    {
      id: 'mem-4',
      dossierId: 'PMB-VIS-2026-1118-31',
      kind: 'visitor',
      branchId: 'pmb-fondation',
      branchName: 'PMB Fondation',
      fullName: 'Jean-Luc Tshibangu',
      gender: 'Non précisé',
      birthDate: '—',
      birthPlace: 'Kinshasa, RDC',
      address: 'C. Limete, Q. Résidentiel, Kinshasa',
      phone: '+243 834 551 090',
      email: 'jltshibangu@exemple.cd',
      category: 'Visiteur — Aide ponctuelle',
      subscriptionStatus: 'Don ponctuel confirmé',
      expiresAtIso: null,
      expiresAtLabel: 'Contribution unique',
      lastReminderAtLabel: null,
      createdAtLabel: '18/11/2026',
      paymentTicket: {
        ticketNumber: 'TKT-PMB-20261118-VIS1',
        issuedAt: '2026-11-18T16:45:00.000Z',
        issuedAtLabel: '18/11/2026 16:45',
        candidateName: 'Jean-Luc Tshibangu',
        category: 'Visiteur — Aide ponctuelle',
        paymentMethod: 'mobile_money',
        paymentMethodLabel: 'Mobile Money',
        channelUsedLabel: 'Airtel Money — +243 962 300 003',
        destinationAccount: '+243 962 300 003',
        amountUsd: 30,
        transactionRef: 'AM-261118-3302',
        proofFileName: null,
        status:
          'Preuve de paiement enregistrée (en attente de validation par les organes compétents)',
      },
    },
    {
      id: 'mem-5',
      dossierId: 'PMB-FOND-2026-1115-04',
      kind: 'member',
      branchId: 'pmb-fondation',
      branchName: 'PMB Fondation',
      fullName: 'Aline Mukendi',
      gender: 'Féminin',
      birthDate: '1986-11-04',
      birthPlace: 'Lubumbashi, République Démocratique du Congo, Afrique',
      address: 'C. Gombe, Q. Golf, Av. Batetela, N° 22',
      phone: '+243 897 220 441',
      email: 'aline.mukendi@exemple.cd',
      category: 'Membre bienfaiteur',
      subscriptionStatus: 'Actif',
      expiresAtIso: validLongIso,
      expiresAtLabel: formatFrDateFromIso(validLongIso),
      lastReminderAtLabel: null,
      createdAtLabel: '15/11/2026',
      paymentTicket: {
        ticketNumber: 'TKT-PMB-20261115-BNF2',
        issuedAt: '2026-11-15T11:20:00.000Z',
        issuedAtLabel: '15/11/2026 11:20',
        candidateName: 'Aline Mukendi',
        category: 'Membre bienfaiteur',
        paymentMethod: 'bank_transfer',
        paymentMethodLabel: 'Virement Bancaire',
        channelUsedLabel:
          'Virement Bancaire — Compte 700200168688373 / Bénéficiaire : Mbozi Beloti Prisca',
        destinationAccount: '700200168688373 — Mbozi Beloti Prisca',
        amountUsd: 100,
        transactionRef: 'VIR-20261115-088',
        proofFileName: null,
        status:
          'Preuve de paiement enregistrée (en attente de validation par les organes compétents)',
      },
    },
  ];
}

const DEFAULT_NOTIFICATIONS: MemberNotification[] = [
  {
    id: 'notif-1',
    memberEmail: 'patrick.kabasele@pmb-demo.cd',
    memberName: 'Patrick Kabasele',
    branchName: 'PMB Fondation',
    title: 'Rappel automatique de réabonnement (J-5)',
    message:
      'Votre cotisation de Membre effectif arrive à échéance dans 5 jours. Renouvelez dès maintenant (à partir de 20 $ USD) pour conserver vos droits actifs.',
    type: 'renewal_auto',
    createdAtLabel: '19/11/2026 08:00',
    read: false,
  },
  {
    id: 'notif-2',
    memberEmail: 'sarah.ngalula@pmb-demo.cd',
    memberName: 'Sarah Ngalula',
    branchName: 'PMB Event',
    title: 'Abonnement expiré — Renouvellement requis',
    message:
      'Votre période de cotisation Membre effectif est arrivée à échéance. Effectuez votre réabonnement via Mobile Money, Carte ou Virement.',
    type: 'renewal_auto',
    createdAtLabel: '18/11/2026 09:15',
    read: false,
  },
  {
    id: 'notif-3',
    memberEmail: 'mboziprisca37@gmail.com',
    memberName: 'MBOZI BELOTI PRISCA',
    branchName: 'PMB Fondation',
    title: 'Dossier PMB-FOND-2026-1119-45 enregistré',
    message:
      'Votre fiche d’adhésion et votre preuve de paiement (50.00 $ USD via Orange Money) sont en cours de vérification par le secrétariat.',
    type: 'validation',
    createdAtLabel: '19/11/2026 13:06',
    read: false,
  },
];

const DEFAULT_ORDERS: BranchOrderRecord[] = [
  {
    id: 'ord-1',
    reference: 'CMD-EVT-2026-014',
    branchId: 'pmb-event',
    branchName: 'PMB Event',
    customerName: 'Église Nouvelle Alliance Gombe',
    customerContact: '+243 815 440 210',
    serviceOrArticle: 'Location écran géant LED P4.81 + Sonorisation Line Array (3 jours)',
    amountLabel: '1 850 $ USD',
    status: 'Confirmée',
    createdAtLabel: '18/11/2026',
  },
  {
    id: 'ord-2',
    reference: 'CMD-STR-2026-089',
    branchId: 'pmb-store',
    branchName: 'PMB Store',
    customerName: 'Hôtel Fleuve Congo Services',
    customerContact: '+243 894 112 700',
    serviceOrArticle: '40 Packs Eau Vive + 15 Cartons Jus Naturels Frais',
    amountLabel: '320 $ USD',
    status: 'En attente',
    createdAtLabel: '19/11/2026',
  },
  {
    id: 'ord-3',
    reference: 'CMD-TRS-2026-052',
    branchId: 'pmb-transport',
    branchName: 'PMB Transport',
    customerName: 'Établissements Kongo Négoce',
    customerContact: '+243 833 009 112',
    serviceOrArticle: 'Fret Aérien Express + Dédouanement Kinshasa (Colis 85 kg)',
    amountLabel: '540 $ USD',
    status: 'En attente',
    createdAtLabel: '19/11/2026',
  },
  {
    id: 'ord-4',
    reference: 'CMD-SHP-2026-103',
    branchId: 'pmb-shop',
    branchName: 'PMB Shop',
    customerName: 'Kiosque Bandal Centre',
    customerContact: '+243 971 224 890',
    serviceOrArticle: 'Pack Revendeur Unités Multi-Opérateurs (Vodacom / Orange / Airtel)',
    amountLabel: '250 $ USD',
    status: 'Livrée / Terminée',
    createdAtLabel: '17/11/2026',
  },
  {
    id: 'ord-5',
    reference: 'CMD-IMM-2026-019',
    branchId: 'pmb-immobilier',
    branchName: 'PMB Immo',
    customerName: 'Dr. Kabongo Lukusa',
    customerContact: '+243 821 778 901',
    serviceOrArticle: 'Rénovation complète toiture, électricité et staff — Villa Ngaliema',
    amountLabel: 'Sur devis validé',
    status: 'Confirmée',
    createdAtLabel: '16/11/2026',
  },
];

const DEFAULT_NEWS_ACTUS: NewsActuItem[] = [
  {
    id: 'ag-1',
    branchId: 'pmb-transport',
    branchName: 'PMB Transport',
    type: 'Webinaire',
    title: 'Webinaire Import-Export : Liaisons Paquebot Matadi & Fret Aérien Kinshasa',
    dateLabel: '28 Nov 2026 · 14h00 (Kinshasa)',
    location: 'En ligne & Siège Bandal Synkin',
    summary:
      'Présentation des corridors maritimes par paquebot, dédouanement et expéditions aériennes express pour les importateurs congolais.',
    rsvpCount: 34,
  },
  {
    id: 'ag-2',
    branchId: 'pmb-event',
    branchName: 'PMB Event',
    type: 'Événement',
    title: 'Démonstration Technique Écrans Géants LED Outdoor & Régie Scénique',
    dateLabel: '05 Déc 2026 · 16h30',
    location: 'Bandal Synkin — Arrêt Station Tshibangu',
    summary:
      'Session ouverte aux organisateurs de concerts, conférences et églises : calibrage LED haute luminosité, sonorisation et structures.',
    rsvpCount: 51,
  },
  {
    id: 'ag-3',
    branchId: 'pmb-fondation',
    branchName: 'PMB Fondation',
    type: 'Action Sociale',
    title: 'Campagne d’Adhésion & Dotation Scolaire de Fin d’Année',
    dateLabel: '12 Déc 2026 · 09h30',
    location: 'Kinshasa — Communes partenaires',
    summary:
      'Accueil des nouveaux membres effectifs, bienfaiteurs, d’honneur et bénévoles selon les Conditions Générales d’Adhésion PMB Fondation.',
    rsvpCount: 68,
  },
  {
    id: 'ag-4',
    branchId: 'pmb-store',
    branchName: 'PMB Store',
    type: 'Logistique',
    title: 'Ouverture des Contrats Grossistes Eau Vive & Jus Naturels (Fin d’Année)',
    dateLabel: '18 Déc 2026 · 08h30',
    location: 'Entrepôt PMB Store, Kinshasa',
    summary:
      'Tarification préférentielle pour hôtels, supermarchés, salles de fête et revendeurs sur les packs Eau Vive et denrées de base.',
    rsvpCount: 27,
  },
];

const DEFAULT_BRANCH_ANNOUNCEMENTS: BranchAnnouncementItem[] = [
  {
    id: 'ann-seed-1',
    branchId: 'pmb-shop',
    targetBranches: ['pmb-shop'],
    branchName: 'PMB Shop',
    title: 'Offre Pack Connectivité Fin d’Année à Kinshasa',
    description:
      'Tarifs préférentiels revendeurs et particuliers sur les forfaits multi-réseaux Vodacom/Airtel/Orange et terminaux mobiles au guichet Bandal Synkin.',
    badge: 'Promo Fin d’Année',
    dateLabel: 'Valable jusqu’au 05 Jan 2027',
    active: true,
    createdAt: '2026-12-15T09:00:00.000Z',
  },
  {
    id: 'ann-seed-2',
    branchId: 'pmb-event',
    targetBranches: ['pmb-event'],
    branchName: 'PMB Event',
    title: 'Pack Scène LED P4.81 Clé en Main',
    description:
      'Réservez votre régie son Line Array, écran géant LED outdoor et scénographie dédiée pour conférences, concerts et cérémonies à Kinshasa.',
    badge: 'Nouveau Pack',
    dateLabel: 'Décembre 2026',
    active: true,
    createdAt: '2026-12-16T10:30:00.000Z',
  },
];

const DEFAULT_DAILY_SITUATIONS: DailySituationItem[] = [
  {
    id: 'sit-seed-1',
    branchId: 'pmb-transport',
    targetBranches: ['pmb-transport'],
    branchName: 'PMB Transport',
    title: 'Corridor Matadi – Kinshasa & Fret Aérien Express opérationnels',
    nature: 'ongoing',
    categoryLabel: 'Logistique & Fret',
    summary:
      'Départs quotidiens des camions semi-remorques depuis Matadi et enregistrement des colis fret aérien jusqu’à 16h30 au bureau Bandal Synkin.',
    dateTimeLabel: 'Aujourd’hui · 08h30 (Kinshasa)',
    closed: false,
    createdAt: '2026-12-17T07:30:00.000Z',
  },
  {
    id: 'sit-seed-2',
    branchId: 'pmb-store',
    targetBranches: ['pmb-store'],
    branchName: 'PMB Store',
    title: 'Approvisionnement complet Eau Vive & Jus Naturels en entrepôt',
    nature: 'info',
    categoryLabel: 'Point du jour',
    summary:
      'Stocks complets disponibles en gros et détail pour hôtels, supermarchés et ménages à Kinshasa.',
    dateTimeLabel: 'Aujourd’hui · 09h15 (Kinshasa)',
    closed: false,
    createdAt: '2026-12-17T08:15:00.000Z',
  },
  {
    id: 'sit-seed-3',
    branchId: 'pmb-event',
    targetBranches: ['pmb-event'],
    branchName: 'PMB Event',
    title: 'Disponibilité urgente régie LED pour cérémonies de fin d’année',
    nature: 'urgent',
    categoryLabel: 'Urgence / Disponibilité',
    summary:
      'Deux modules d’écrans géants LED P4.81 restent réservables pour les 24–31 décembre. Confirmation technique sous 24h.',
    dateTimeLabel: 'Aujourd’hui · 10h00 (Kinshasa)',
    closed: false,
    createdAt: '2026-12-17T09:00:00.000Z',
  },
  {
    id: 'sit-seed-4',
    branchId: 'pmb-fondation',
    targetBranches: ['pmb-fondation'],
    branchName: 'PMB Fondation',
    title: 'Validation des dossiers d’adhésion de fin d’année',
    nature: 'resolved',
    categoryLabel: 'Terrain & Adhésions',
    summary:
      'Session de contrôle des fiches d’adhésion de la semaine clôturée avec succès à Kinshasa.',
    dateTimeLabel: 'Hier · 17h00 (Kinshasa)',
    closed: true,
    createdAt: '2026-12-16T16:00:00.000Z',
  },
];

const DEFAULT_CMS_LIKES: CmsLikeRecord[] = [
  {
    id: 'like-seed-1',
    targetType: 'announcement',
    targetId: 'ann-seed-1',
    targetTitle: 'Offre Pack Connectivité & Eau Vive Fin d’Année à Kinshasa',
    branchId: 'pmb-shop',
    branchName: 'PMB Shop',
    userType: 'member',
    userIdentifier: 'MBOZI BELOTI PRISCA (mboziprisca37@gmail.com)',
    visitorSessionId: 'member:mboziprisca37@gmail.com',
    createdAt: '2026-12-16T11:20:00.000Z',
    createdAtLabel: '16/12/2026 11:20',
  },
  {
    id: 'like-seed-2',
    targetType: 'publication',
    targetId: 'ag-2',
    targetTitle: 'Démonstration Technique Écrans Géants LED Outdoor & Régie Scénique',
    branchId: 'pmb-event',
    branchName: 'PMB Event',
    userType: 'visitor',
    userIdentifier: 'Visiteur #7K4P',
    visitorSessionId: 'VIS-SEED-7K4P',
    createdAt: '2026-12-16T14:05:00.000Z',
    createdAtLabel: '16/12/2026 14:05',
  },
  {
    id: 'like-seed-3',
    targetType: 'situation',
    targetId: 'sit-seed-1',
    targetTitle: 'Corridor Matadi – Kinshasa & Fret Aérien Express opérationnels',
    branchId: 'pmb-transport',
    branchName: 'PMB Transport',
    userType: 'member',
    userIdentifier: 'Patrick Kabasele (patrick.kabasele@pmb-demo.cd)',
    visitorSessionId: 'member:patrick.kabasele@pmb-demo.cd',
    createdAt: '2026-12-17T08:45:00.000Z',
    createdAtLabel: '17/12/2026 08:45',
  },
];

const DEFAULT_CMS: CmsContentState = {
  branchServices: buildDefaultBranchServices(),
  fondationProjects: DEFAULT_FONDATION_PROJECTS,
  catalogArticles: DEFAULT_CATALOG_ARTICLES,
  faqs: pmbFaqData,
  newsActus: DEFAULT_NEWS_ACTUS,
  branchAnnouncements: DEFAULT_BRANCH_ANNOUNCEMENTS,
  branchPhotos: [],
  branchVideos: [],
  branchExtraInfo: {},
  dailySituations: DEFAULT_DAILY_SITUATIONS,
  likes: DEFAULT_CMS_LIKES,
  liveStreams: [],
  m3uStreams: [],
  socialPages: {},
};

export function resolveCmsBranchName(branchId: string): string {
  return resolveStrictBranchName(branchId);
}

function normalizeStrictCmsData(raw: Partial<CmsContentState>): CmsContentState {
  const newsActus = (Array.isArray(raw.newsActus) ? raw.newsActus : DEFAULT_CMS.newsActus).map(
    (item) => {
      const branchId = normalizeBranchId(item.branchId);
      return {
        ...item,
        branchId,
        targetBranches: [branchId] as StrictBranchId[],
        branchName: resolveStrictBranchName(branchId),
      };
    }
  );
  const branchAnnouncements = (
    Array.isArray(raw.branchAnnouncements)
      ? raw.branchAnnouncements
      : DEFAULT_CMS.branchAnnouncements
  ).map((item) => {
    const branchId = normalizeBranchId(item.branchId);
    return {
      ...item,
      branchId,
      targetBranches: [branchId] as StrictBranchId[],
      branchName: resolveStrictBranchName(branchId),
    };
  });
  const dailySituations = (
    Array.isArray(raw.dailySituations) ? raw.dailySituations : DEFAULT_CMS.dailySituations
  ).map((item) => {
    const branchId = normalizeBranchId(item.branchId);
    return {
      ...item,
      branchId,
      targetBranches: [branchId] as StrictBranchId[],
      branchName: resolveStrictBranchName(branchId),
    };
  });
  const branchPhotos = (Array.isArray(raw.branchPhotos) ? raw.branchPhotos : []).map((item) => {
    const branchId = normalizeBranchId(item.branchId);
    return {
      ...item,
      branchId,
      branchName: resolveStrictBranchName(branchId),
    };
  });
  const branchVideos = (Array.isArray(raw.branchVideos) ? raw.branchVideos : []).map((item) => {
    const branchId = normalizeBranchId(item.branchId);
    return {
      ...item,
      branchId,
      branchName: resolveStrictBranchName(branchId),
    };
  });
  const likes = (Array.isArray(raw.likes) ? raw.likes : DEFAULT_CMS.likes).map((item) => {
    const branchId = normalizeBranchId(item.branchId);
    return {
      ...item,
      branchId,
      branchName: resolveStrictBranchName(branchId),
    };
  });

  const liveStreams: LiveStreamItem[] = (Array.isArray(raw.liveStreams) ? raw.liveStreams : [])
    .map((item) => {
      const branchId = normalizeBranchId(item.branchId);
      const platform: LivePlatform =
        item.platform === 'facebook' ||
        item.platform === 'instagram' ||
        item.platform === 'tiktok'
          ? item.platform
          : 'youtube';
      const status: LiveStatus =
        item.status === 'live' ||
        item.status === 'scheduled' ||
        item.status === 'replay' ||
        item.status === 'ended'
          ? item.status
          : 'scheduled';
      const check = validateLiveSocialUrl(item.url, platform);
      if (!check.valid || !check.normalizedUrl) return null;
      const cleanThumb =
        typeof item.thumbnailUrl === 'string' && item.thumbnailUrl.trim().startsWith('https://')
          ? item.thumbnailUrl.trim()
          : undefined;
      const directCheck = validateDirectStreamUrl(item.directStreamUrl);
      return {
        id: item.id,
        branchId,
        branchName: resolveStrictBranchName(branchId),
        platform,
        title: String(item.title || '').trim(),
        description: item.description ? String(item.description).trim() : undefined,
        url: check.normalizedUrl,
        status,
        enabled: item.enabled !== false,
        createdAt: item.createdAt || new Date().toISOString(),
        updatedAt: item.updatedAt,
        watchClicks: typeof item.watchClicks === 'number' && item.watchClicks >= 0 ? item.watchClicks : 0,
        thumbnailUrl: cleanThumb,
        directStreamUrl: directCheck.valid ? directCheck.normalizedUrl : undefined,
      } as LiveStreamItem;
    })
    .filter((v): v is LiveStreamItem => Boolean(v && v.title));

  const socialPages: Partial<Record<SocialPageScope, BranchSocialPages>> = {};
  if (raw.socialPages && typeof raw.socialPages === 'object') {
    for (const [scopeKey, rawPages] of Object.entries(raw.socialPages)) {
      if (!rawPages || typeof rawPages !== 'object') continue;
      const scope: SocialPageScope = scopeKey === 'group' ? 'group' : normalizeBranchId(scopeKey);
      const cleanPages: BranchSocialPages = {};
      (['youtube', 'facebook', 'instagram', 'tiktok'] as const).forEach((plat) => {
        const candidate = (rawPages as BranchSocialPages)[plat];
        if (typeof candidate === 'string' && candidate.trim()) {
          const check = validateLiveSocialUrl(candidate, plat);
          if (check.valid && check.normalizedUrl) {
            cleanPages[plat] = check.normalizedUrl;
          }
        }
      });
      socialPages[scope] = cleanPages;
    }
  }

  const m3uStreams: M3uStreamItem[] = (Array.isArray(raw.m3uStreams) ? raw.m3uStreams : [])
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const rawUrl = String((item as M3uStreamItem).url || '').trim();
      if (!isValidStreamUrl(rawUrl)) return null;
      const rawTitle = String((item as M3uStreamItem).title || '').trim();
      if (!rawTitle) return null;
      const status: StreamStatus =
        item.status === 'scheduled' || item.status === 'replay' || item.status === 'offline'
          ? item.status
          : 'live';
      const rawLogo = (item as M3uStreamItem).logoUrl;
      const cleanLogo =
        typeof rawLogo === 'string' && isValidStreamUrl(rawLogo) ? rawLogo.trim() : undefined;
      return {
        id: String((item as M3uStreamItem).id || `m3u-${Date.now()}-${idx}`),
        branchId: 'pmb-event' as const,
        title: rawTitle,
        group: (item as M3uStreamItem).group ? String((item as M3uStreamItem).group).trim() : undefined,
        logoUrl: cleanLogo,
        url: new URL(rawUrl).toString(),
        status,
        order: typeof (item as M3uStreamItem).order === 'number' ? (item as M3uStreamItem).order : idx,
        createdAt: (item as M3uStreamItem).createdAt || new Date().toISOString(),
        updatedAt: (item as M3uStreamItem).updatedAt,
        isActive: (item as M3uStreamItem).isActive !== false,
      } as M3uStreamItem;
    })
    .filter((v): v is M3uStreamItem => Boolean(v))
    .sort((a, b) => a.order - b.order);

  return {
    branchServices: raw.branchServices ?? DEFAULT_CMS.branchServices,
    fondationProjects: raw.fondationProjects ?? DEFAULT_CMS.fondationProjects,
    catalogArticles: raw.catalogArticles ?? DEFAULT_CMS.catalogArticles,
    faqs: raw.faqs ?? DEFAULT_CMS.faqs,
    newsActus,
    branchAnnouncements,
    branchPhotos,
    branchVideos,
    branchExtraInfo:
      raw.branchExtraInfo && typeof raw.branchExtraInfo === 'object' ? raw.branchExtraInfo : {},
    dailySituations,
    likes,
    liveStreams,
    m3uStreams,
    socialPages,
  };
}

function readJsonStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonStorage<T>(key: string, value: T): boolean {
  if (typeof window === 'undefined') return true;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

interface PmbStoreContextValue {
  accounts: MemberAccount[];
  currentMember: MemberAccount | null;
  memberships: MembershipSubscriberRecord[];
  notifications: MemberNotification[];
  orders: BranchOrderRecord[];
  activeQuotesCount: number;
  cms: CmsContentState;
  newsletterSubscribers: NewsletterSubscriber[];
  theme: PmbTheme;
  setTheme: (theme: PmbTheme) => void;
  maintenance: MaintenanceState;
  setMaintenanceMode: (enabled: boolean, message?: string) => Promise<void>;

  subscribeNewsletter: (
    email: string,
    preferredBranch?: string
  ) => { ok: boolean; error?: string; subscriber?: NewsletterSubscriber };

  loginMember: (identifier: string, password: string) => { ok: boolean; error?: string };
  quickLoginDemoMember: (email: string) => void;
  registerMemberAccount: (params: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
  }) => { ok: boolean; error?: string; account?: MemberAccount };
  changeMemberPassword: (
    currentPassword: string,
    newPassword: string
  ) => { ok: boolean; error?: string };
  logoutMember: () => void;

  addMembershipRecord: (
    record: Omit<MembershipSubscriberRecord, 'id' | 'lastReminderAtLabel'>
  ) => MembershipSubscriberRecord;
  adminCreateMember: (params: {
    branchId: string;
    fullName: string;
    gender: string;
    email: string;
    phone: string;
    category: string;
    address: string;
    birthDate?: string;
    birthPlace?: string;
    subscriptionStatus: SubscriptionStatus;
    initialPassword?: string;
    initialAmountUsd?: number;
  }) => { ok: boolean; error?: string; record?: MembershipSubscriberRecord };
  validateMembership: (id: string) => void;
  sendRenewalReminder: (id: string) => void;
  renewMemberSubscription: (
    membershipId: string,
    ticket: MembershipPaymentTicket
  ) => void;
  markNotificationRead: (notifId: string) => void;

  addOrder: (order: Omit<BranchOrderRecord, 'id' | 'reference' | 'createdAtLabel'>) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;

  addBranchService: (branchId: string, serviceText: string) => void;
  updateBranchService: (branchId: string, index: number, nextText: string) => void;
  deleteBranchService: (branchId: string, index: number) => void;

  addFondationProject: (project: Omit<FondationProjectItem, 'id'>) => void;
  updateFondationProject: (project: FondationProjectItem) => void;
  deleteFondationProject: (id: string) => void;

  addCatalogArticle: (article: Omit<CatalogArticleItem, 'id'>) => void;
  updateCatalogArticle: (article: CatalogArticleItem) => void;
  deleteCatalogArticle: (id: string) => void;

  addFaqItem: (faq: Omit<FAQItem, 'id'>) => void;
  updateFaqItem: (faq: FAQItem) => void;
  deleteFaqItem: (id: string) => void;

  addNewsActu: (actu: Omit<NewsActuItem, 'id' | 'rsvpCount'>) => void;
  updateNewsActu: (actu: NewsActuItem) => void;
  deleteNewsActu: (id: string) => void;
  toggleNewsActuArchive: (id: string) => void;
  incrementNewsRsvp: (id: string) => void;

  storageQuotaWarning: string | null;
  clearStorageQuotaWarning: () => void;

  addBranchAnnouncement: (
    item: Omit<BranchAnnouncementItem, 'id' | 'branchName' | 'createdAt'>
  ) => void;
  updateBranchAnnouncement: (item: BranchAnnouncementItem) => void;
  deleteBranchAnnouncement: (id: string) => void;

  addBranchPhoto: (item: Omit<BranchPhotoItem, 'id' | 'branchName' | 'createdAt'>) => void;
  updateBranchPhoto: (item: BranchPhotoItem) => void;
  deleteBranchPhoto: (id: string) => void;

  addBranchVideo: (item: Omit<BranchVideoItem, 'id' | 'branchName' | 'createdAt'>) => void;
  updateBranchVideo: (item: BranchVideoItem) => void;
  deleteBranchVideo: (id: string) => void;

  saveBranchExtraInfo: (branchId: string, info: BranchExtraInfo) => void;

  addDailySituation: (
    item: Omit<DailySituationItem, 'id' | 'branchName' | 'createdAt'>
  ) => void;
  updateDailySituation: (item: DailySituationItem) => void;
  deleteDailySituation: (id: string) => void;
  toggleDailySituationClosed: (id: string) => void;

  addLiveStream: (
    item: Omit<LiveStreamItem, 'id' | 'branchName' | 'createdAt' | 'watchClicks'>
  ) => { ok: boolean; error?: string };
  updateLiveStream: (item: LiveStreamItem) => { ok: boolean; error?: string };
  deleteLiveStream: (id: string) => void;
  toggleLiveStreamEnabled: (id: string) => void;
  setLiveStreamStatus: (id: string, status: LiveStatus) => void;
  incrementLiveWatchClick: (id: string) => void;
  saveBranchSocialPages: (
    scope: SocialPageScope,
    pages: BranchSocialPages
  ) => { ok: boolean; error?: string };

  isAdminAuthenticated: boolean;
  setAdminAuthenticated: (active: boolean) => void;

  addM3uStream: (
    item: Omit<M3uStreamItem, 'id' | 'branchId' | 'createdAt' | 'order'>
  ) => { ok: boolean; error?: string };
  importM3uStreams: (
    items: M3uStreamItem[],
    mode: 'append' | 'replace'
  ) => { ok: boolean; count: number; error?: string };
  updateM3uStream: (item: M3uStreamItem) => { ok: boolean; error?: string };
  deleteM3uStream: (id: string) => void;
  toggleM3uStreamActive: (id: string) => void;
  setM3uStreamStatus: (id: string, status: StreamStatus) => void;
  reorderM3uStream: (id: string, direction: 'up' | 'down') => void;
  clearM3uStreams: () => void;

  toggleCmsLike: (params: {
    targetType: CmsLikeTargetType;
    targetId: string;
    targetTitle: string;
    branchId: CmsBranchScope;
    branchName: string;
  }) => { liked: boolean; total: number };
  getLikesSummary: (
    targetType: CmsLikeTargetType,
    targetId: string
  ) => {
    total: number;
    likedByCurrent: boolean;
    memberCount: number;
    visitorCount: number;
    adminCount: number;
  };

  resetAllDemoData: () => void;
}

const PmbStoreContext = createContext<PmbStoreContextValue | null>(null);

export function PmbStoreProvider({ children }: { children: ReactNode }) {
  const [accounts, setAccounts] = useState<MemberAccount[]>(() =>
    readJsonStorage(STORAGE_KEYS.accounts, DEFAULT_ACCOUNTS)
  );
  const [currentEmail, setCurrentEmail] = useState<string | null>(() =>
    readJsonStorage<string | null>(STORAGE_KEYS.currentEmail, null)
  );
  const [memberships, setMemberships] = useState<MembershipSubscriberRecord[]>(() =>
    readJsonStorage(STORAGE_KEYS.memberships, createDefaultMemberships())
  );
  const [notifications, setNotifications] = useState<MemberNotification[]>(() =>
    readJsonStorage(STORAGE_KEYS.notifications, DEFAULT_NOTIFICATIONS)
  );
  const [orders, setOrders] = useState<BranchOrderRecord[]>(() =>
    readJsonStorage(STORAGE_KEYS.orders, DEFAULT_ORDERS)
  );
  const [cms, setCms] = useState<CmsContentState>(() => {
    const stored = readJsonStorage<Partial<CmsContentState>>(STORAGE_KEYS.cms, DEFAULT_CMS);
    return normalizeStrictCmsData(stored);
  });
  const [isAdminAuthenticated, setIsAdminAuthenticatedState] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem('pmb_admin_session_active_v1') === '1';
    } catch {
      return false;
    }
  });
  const setAdminAuthenticated = (active: boolean) => {
    setIsAdminAuthenticatedState(active);
    if (typeof window === 'undefined') return;
    try {
      if (active) {
        window.sessionStorage.setItem('pmb_admin_session_active_v1', '1');
      } else {
        window.sessionStorage.removeItem('pmb_admin_session_active_v1');
      }
    } catch {
      // Ignorer erreur sessionStorage
    }
  };
  const [storageQuotaWarning, setStorageQuotaWarning] = useState<string | null>(null);
  const [newsletterSubscribers, setNewsletterSubscribers] = useState<NewsletterSubscriber[]>(() =>
    readJsonStorage(STORAGE_KEYS.newsletter, [])
  );
  const [theme, setThemeState] = useState<PmbTheme>(() => {
    const defaultTheme: PmbTheme = getHolidayPhase() === 'ended' ? 'dark' : 'festive';
    const saved = readJsonStorage<string>(STORAGE_KEYS.theme, defaultTheme);
    if (saved === 'dark' || saved === 'eco' || saved === 'light' || saved === 'festive') {
      return saved;
    }
    return defaultTheme;
  });
  const [maintenance, setMaintenance] = useState<MaintenanceState>(() => {
    const saved = readJsonStorage<Partial<MaintenanceState>>(STORAGE_KEYS.maintenance, {
      enabled: false,
      message: DEFAULT_MAINTENANCE_MESSAGE,
      updatedAt: '2026-12-01T00:00:00.000Z',
    });
    return {
      enabled: Boolean(saved.enabled),
      message:
        typeof saved.message === 'string' && saved.message.trim().length > 0
          ? saved.message.trim()
          : DEFAULT_MAINTENANCE_MESSAGE,
      updatedAt:
        typeof saved.updatedAt === 'string' ? saved.updatedAt : '2026-12-01T00:00:00.000Z',
    };
  });

  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.accounts, accounts);
  }, [accounts]);
  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.currentEmail, currentEmail);
  }, [currentEmail]);
  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.memberships, memberships);
  }, [memberships]);
  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.notifications, notifications);
  }, [notifications]);
  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.orders, orders);
  }, [orders]);
  useEffect(() => {
    const savedOk = writeJsonStorage(STORAGE_KEYS.cms, cms);
    if (!savedOk) {
      setStorageQuotaWarning(
        'Espace de stockage local saturé : utilisez le serveur d’upload (/api/upload ou upload.php) ou des liens médias externes pour vos fichiers lourds.'
      );
    }
  }, [cms]);
  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.newsletter, newsletterSubscribers);
  }, [newsletterSubscribers]);
  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.theme, theme);
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = theme;
    }
  }, [theme]);
  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.maintenance, maintenance);
  }, [maintenance]);

  useEffect(() => {
    let active = true;
    fetch('/api/cms')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { cms?: Partial<CmsContentState> | null } | null) => {
        if (!active || !data?.cms) return;
        const remote = data.cms;
        setCms((prev) =>
          normalizeStrictCmsData({
            ...prev,
            branchServices:
              remote.branchServices && Object.keys(remote.branchServices).length > 0
                ? (remote.branchServices as Record<string, string[]>)
                : prev.branchServices,
            branchAnnouncements: Array.isArray(remote.branchAnnouncements)
              ? remote.branchAnnouncements
              : prev.branchAnnouncements,
            branchPhotos: Array.isArray(remote.branchPhotos)
              ? remote.branchPhotos
              : prev.branchPhotos,
            branchVideos: Array.isArray(remote.branchVideos)
              ? remote.branchVideos
              : prev.branchVideos,
            branchExtraInfo:
              remote.branchExtraInfo && typeof remote.branchExtraInfo === 'object'
                ? (remote.branchExtraInfo as Record<string, BranchExtraInfo>)
                : prev.branchExtraInfo,
            newsActus:
              Array.isArray(remote.newsActus) && remote.newsActus.length > 0
                ? remote.newsActus
                : prev.newsActus,
            dailySituations:
              Array.isArray(remote.dailySituations)
                ? remote.dailySituations
                : prev.dailySituations,
            likes: Array.isArray(remote.likes) ? remote.likes : prev.likes,
            liveStreams: Array.isArray(remote.liveStreams)
              ? remote.liveStreams
              : prev.liveStreams,
            m3uStreams: Array.isArray(remote.m3uStreams)
              ? remote.m3uStreams
              : prev.m3uStreams,
            socialPages:
              remote.socialPages && typeof remote.socialPages === 'object'
                ? remote.socialPages
                : prev.socialPages,
          })
        );
      })
      .catch(() => {
        // Fallback localStorage conservé en mode hors ligne
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/maintenance')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { maintenance?: MaintenanceState } | null) => {
        if (!active || !data?.maintenance) return;
        setMaintenance({
          enabled: Boolean(data.maintenance.enabled),
          message:
            data.maintenance.message?.trim() || DEFAULT_MAINTENANCE_MESSAGE,
          updatedAt: data.maintenance.updatedAt || new Date().toISOString(),
        });
      })
      .catch(() => {
        // Fallback localStorage conservé en mode hors ligne
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleStorage = (event: StorageEvent) => {
      if (!event.key) return;
      try {
        switch (event.key) {
          case STORAGE_KEYS.orders:
            setOrders(event.newValue ? (JSON.parse(event.newValue) as BranchOrderRecord[]) : DEFAULT_ORDERS);
            break;
          case STORAGE_KEYS.memberships:
            setMemberships(
              event.newValue
                ? (JSON.parse(event.newValue) as MembershipSubscriberRecord[])
                : createDefaultMemberships()
            );
            break;
          case STORAGE_KEYS.accounts:
            setAccounts(event.newValue ? (JSON.parse(event.newValue) as MemberAccount[]) : DEFAULT_ACCOUNTS);
            break;
          case STORAGE_KEYS.notifications:
            setNotifications(
              event.newValue ? (JSON.parse(event.newValue) as MemberNotification[]) : DEFAULT_NOTIFICATIONS
            );
            break;
          case STORAGE_KEYS.cms: {
            const parsed = event.newValue ? (JSON.parse(event.newValue) as Partial<CmsContentState>) : {};
            setCms(normalizeStrictCmsData(parsed));
            break;
          }
          case STORAGE_KEYS.newsletter:
            setNewsletterSubscribers(
              event.newValue ? (JSON.parse(event.newValue) as NewsletterSubscriber[]) : []
            );
            break;
          case STORAGE_KEYS.currentEmail:
            setCurrentEmail(event.newValue ? (JSON.parse(event.newValue) as string | null) : null);
            break;
          case STORAGE_KEYS.theme: {
            const parsedTheme = event.newValue ? (JSON.parse(event.newValue) as string) : '';
            if (
              parsedTheme === 'dark' ||
              parsedTheme === 'eco' ||
              parsedTheme === 'light' ||
              parsedTheme === 'festive'
            ) {
              setThemeState(parsedTheme);
            }
            break;
          }
          case STORAGE_KEYS.maintenance: {
            const parsedMaint = event.newValue
              ? (JSON.parse(event.newValue) as Partial<MaintenanceState>)
              : {};
            setMaintenance({
              enabled: Boolean(parsedMaint.enabled),
              message:
                typeof parsedMaint.message === 'string' && parsedMaint.message.trim().length > 0
                  ? parsedMaint.message.trim()
                  : DEFAULT_MAINTENANCE_MESSAGE,
              updatedAt:
                typeof parsedMaint.updatedAt === 'string'
                  ? parsedMaint.updatedAt
                  : '2026-12-01T00:00:00.000Z',
            });
            break;
          }
        }
      } catch {
        // Ignorer un JSON invalide venant d'un autre onglet
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const activeQuotesCount = orders.filter((o) => o.status !== 'Livrée / Terminée').length;

  const setTheme = (nextTheme: PmbTheme) => {
    setThemeState(nextTheme);
  };

  const setMaintenanceMode = async (enabled: boolean, message?: string) => {
    const cleanMsg =
      typeof message === 'string' && message.trim().length > 0
        ? message.trim().slice(0, 600)
        : maintenance.message || DEFAULT_MAINTENANCE_MESSAGE;
    const optimistic: MaintenanceState = {
      enabled,
      message: cleanMsg,
      updatedAt: new Date().toISOString(),
    };
    setMaintenance(optimistic);
    writeJsonStorage(STORAGE_KEYS.maintenance, optimistic);

    try {
      const res = await fetch('/api/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled, message: cleanMsg }),
      });
      if (res.ok) {
        const data = (await res.json()) as { maintenance?: MaintenanceState };
        if (data.maintenance) {
          setMaintenance(data.maintenance);
        }
      }
    } catch {
      // Déjà persisté dans localStorage
    }
  };

  const subscribeNewsletter = (email: string, preferredBranch = 'Toutes les branches') => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: 'Veuillez saisir une adresse e-mail valide.' };
    }
    const exists = newsletterSubscribers.some(
      (item) => item.email.toLowerCase() === cleanEmail
    );
    if (exists) {
      return {
        ok: false,
        error: 'Cette adresse e-mail est déjà inscrite aux actualités de PMB Group.',
      };
    }
    const created: NewsletterSubscriber = {
      id: `news-${Date.now()}`,
      email: cleanEmail,
      preferredBranch: preferredBranch.trim() || 'Toutes les branches',
      createdAtLabel: new Date().toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }),
    };
    setNewsletterSubscribers((prev) => [created, ...prev]);
    return { ok: true, subscriber: created };
  };

  const currentMember = currentEmail
    ? accounts.find((a) => a.email.toLowerCase() === currentEmail.toLowerCase()) ?? null
    : null;

  const loginMember = (identifier: string, password: string) => {
    const cleanId = identifier.trim().toLowerCase();
    const cleanDigits = identifier.replace(/\D/g, '');
    const found = accounts.find(
      (a) =>
        a.email.toLowerCase() === cleanId ||
        (cleanDigits.length >= 8 && a.phone.replace(/\D/g, '').endsWith(cleanDigits.slice(-9)))
    );
    if (!found) {
      return { ok: false, error: 'Aucun compte trouvé avec cet e-mail ou numéro.' };
    }
    if (found.password !== password) {
      return { ok: false, error: 'Mot de passe incorrect.' };
    }
    setCurrentEmail(found.email);
    return { ok: true };
  };

  const quickLoginDemoMember = (email: string) => {
    setCurrentEmail(email);
  };

  const registerMemberAccount = (params: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
  }) => {
    const cleanEmail = params.email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: 'Adresse e-mail invalide.' };
    }
    if (params.fullName.trim().length < 2) {
      return { ok: false, error: 'Veuillez saisir votre nom complet.' };
    }
    if (params.password.length < 4) {
      return { ok: false, error: 'Le mot de passe doit comporter au moins 4 caractères.' };
    }
    const exists = accounts.some((a) => a.email.toLowerCase() === cleanEmail);
    if (exists) {
      return { ok: false, error: 'Un compte existe déjà avec cet e-mail. Connectez-vous.' };
    }
    const newAcc: MemberAccount = {
      id: `acc-${Date.now()}`,
      fullName: params.fullName.trim(),
      email: cleanEmail,
      phone: params.phone.trim() || '+243',
      password: params.password,
      createdAt: new Date().toISOString(),
    };
    setAccounts((prev) => [newAcc, ...prev]);
    setCurrentEmail(newAcc.email);
    return { ok: true, account: newAcc };
  };

  const changeMemberPassword = (currentPassword: string, newPassword: string) => {
    if (!currentMember) {
      return { ok: false, error: 'Aucune session membre active.' };
    }
    if (currentPassword !== currentMember.password) {
      return { ok: false, error: 'Le mot de passe actuel est incorrect.' };
    }
    if (newPassword.length < 4) {
      return {
        ok: false,
        error: 'Le nouveau mot de passe doit contenir au moins 4 caractères.',
      };
    }
    if (newPassword === currentPassword) {
      return {
        ok: false,
        error: 'Le nouveau mot de passe doit être différent de l’actuel.',
      };
    }
    setAccounts((prev) =>
      prev.map((acc) => (acc.id === currentMember.id ? { ...acc, password: newPassword } : acc))
    );
    return { ok: true };
  };

  const logoutMember = () => setCurrentEmail(null);

  const addMembershipRecord = (
    record: Omit<MembershipSubscriberRecord, 'id' | 'lastReminderAtLabel'>
  ): MembershipSubscriberRecord => {
    const created: MembershipSubscriberRecord = {
      ...record,
      id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      lastReminderAtLabel: null,
    };
    setMemberships((prev) => [created, ...prev]);

    if (created.kind === 'member' && created.accountEmail) {
      const nowLabel = new Date().toLocaleString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          memberEmail: created.accountEmail!,
          memberName: created.fullName,
          branchName: created.branchName,
          title: `Dossier ${created.dossierId} enregistré (${created.category})`,
          message: created.paymentTicket
            ? `Votre preuve de paiement de ${created.paymentTicket.amountUsd.toFixed(
                2
              )} $ USD (${created.paymentTicket.channelUsedLabel}) a été enregistrée. Un rappel automatique sera émis avant la date d'échéance.`
            : `Votre adhésion (${created.category}) pour ${created.branchName} a bien été enregistrée.`,
          type: 'validation',
          createdAtLabel: nowLabel,
          read: false,
        },
        ...prev,
      ]);
    }
    return created;
  };

  const adminCreateMember = (params: {
    branchId: string;
    fullName: string;
    gender: string;
    email: string;
    phone: string;
    category: string;
    address: string;
    birthDate?: string;
    birthPlace?: string;
    subscriptionStatus: SubscriptionStatus;
    initialPassword?: string;
    initialAmountUsd?: number;
  }) => {
    const cleanName = params.fullName.trim();
    const cleanEmail = params.email.trim().toLowerCase();
    const cleanPhone = params.phone.trim();

    if (cleanName.length < 2) {
      return { ok: false, error: 'Le nom complet doit contenir au moins 2 caractères.' };
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: 'Veuillez saisir une adresse e-mail valide.' };
    }
    if (cleanPhone.length < 6) {
      return { ok: false, error: 'Veuillez saisir un numéro de téléphone valide.' };
    }

    const branch = PMB_BRANCHES.find((b) => b.id === params.branchId) ?? PMB_BRANCHES[0];
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const sec = String(now.getSeconds()).padStart(2, '0');
    const branchCodeMap: Record<string, string> = {
      'pmb-fondation': 'FOND',
      'pmb-shop': 'SHOP',
      'pmb-event': 'EVT',
      'pmb-immobilier': 'IMM',
      'pmb-store': 'STR',
      'pmb-transport': 'TRS',
    };
    const branchCode = branchCodeMap[branch.id] ?? 'PMB';
    const dossierId = `PMB-${branchCode}-${y}-${m}${d}-${sec}`;

    let expIso: string | null = isoDaysFromNow(30);
    if (params.subscriptionStatus === 'Expire bientôt') {
      expIso = isoDaysFromNow(5);
    } else if (params.subscriptionStatus === 'Expiré') {
      expIso = isoDaysFromNow(-3);
    } else if (params.subscriptionStatus === 'Don ponctuel confirmé') {
      expIso = null;
    }

    const createdAtLabel = now.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    const nowTimeLabel = now.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const amountUsd =
      typeof params.initialAmountUsd === 'number' && params.initialAmountUsd >= 20
        ? Math.round(params.initialAmountUsd * 100) / 100
        : null;

    const paymentTicket: MembershipPaymentTicket | null = amountUsd
      ? {
          ticketNumber: `TKT-ADM-${y}${m}${d}-${sec}`,
          issuedAt: now.toISOString(),
          issuedAtLabel: nowTimeLabel,
          candidateName: cleanName,
          category: params.category,
          paymentMethod: 'mobile_money',
          paymentMethodLabel: 'Enregistrement Administrateur',
          channelUsedLabel: 'Guichet Administration PMB',
          destinationAccount: branch.name,
          amountUsd,
          transactionRef: `ADM-${Date.now().toString().slice(-6)}`,
          proofFileName: null,
          status:
            'Preuve de paiement enregistrée (en attente de validation par les organes compétents)',
        }
      : null;

    const accountPassword =
      params.initialPassword && params.initialPassword.trim().length >= 4
        ? params.initialPassword.trim()
        : 'pmb2026';

    const existingAccount = accounts.find((a) => a.email.toLowerCase() === cleanEmail);
    if (!existingAccount) {
      const newAcc: MemberAccount = {
        id: `acc-${Date.now()}`,
        fullName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        password: accountPassword,
        createdAt: now.toISOString(),
      };
      setAccounts((prev) => [newAcc, ...prev]);
    }

    const createdRecord: MembershipSubscriberRecord = {
      id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      dossierId,
      kind: 'member',
      accountEmail: cleanEmail,
      branchId: branch.id,
      branchName: branch.name,
      fullName: cleanName,
      gender: params.gender || 'Non précisé',
      birthDate: params.birthDate?.trim() || '—',
      birthPlace: params.birthPlace?.trim() || 'Kinshasa, RDC',
      address: params.address.trim() || 'Kinshasa, RDC',
      phone: cleanPhone,
      email: cleanEmail,
      category: params.category,
      subscriptionStatus: params.subscriptionStatus,
      expiresAtIso: expIso,
      expiresAtLabel: formatFrDateFromIso(expIso),
      lastReminderAtLabel: null,
      paymentTicket,
      createdAtLabel,
    };

    setMemberships((prev) => [createdRecord, ...prev]);

    setNotifications((prev) => [
      {
        id: `notif-adm-${Date.now()}`,
        memberEmail: cleanEmail,
        memberName: cleanName,
        branchName: branch.name,
        title: `Compte & dossier ${dossierId} créés par l'administration`,
        message: `Votre adhésion (${params.category}) pour ${branch.name} est enregistrée avec le statut « ${params.subscriptionStatus} ».${
          !existingAccount
            ? ` Mot de passe initial : ${accountPassword} (modifiable dans votre Espace Membre).`
            : ''
        }`,
        type:
          params.subscriptionStatus === 'Expire bientôt' || params.subscriptionStatus === 'Expiré'
            ? 'renewal_auto'
            : 'validation',
        createdAtLabel: nowTimeLabel,
        read: false,
      },
      ...prev,
    ]);

    return { ok: true, record: createdRecord };
  };

  const validateMembership = (id: string) => {
    const target = memberships.find((m) => m.id === id);
    if (!target) return;

    const nextExpIso = isoDaysFromNow(30);
    const nextExpLabel = formatFrDateFromIso(nextExpIso);
    const nowLabel = new Date().toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    setMemberships((prev) =>
      prev.map((m) =>
        m.id !== id
          ? m
          : {
              ...m,
              subscriptionStatus: m.kind === 'visitor' ? 'Don ponctuel confirmé' : 'Actif',
              expiresAtIso: m.kind === 'visitor' ? null : nextExpIso,
              expiresAtLabel: m.kind === 'visitor' ? 'Contribution unique' : nextExpLabel,
            }
      )
    );

    const targetEmail = (target.accountEmail || target.email || '').toLowerCase();
    if (targetEmail) {
      setNotifications((nPrev) => [
        {
          id: `notif-val-${Date.now()}`,
          memberEmail: targetEmail,
          memberName: target.fullName,
          branchName: target.branchName,
          title: `Adhésion validée — ${target.branchName}`,
          message: `Votre dossier ${target.dossierId} (${target.category}) a été officiellement validé par l'administration. Échéance active : ${nextExpLabel}.`,
          type: 'validation',
          createdAtLabel: nowLabel,
          read: false,
        },
        ...nPrev,
      ]);
    }
  };

  const sendRenewalReminder = (id: string) => {
    const target = memberships.find((m) => m.id === id);
    if (!target) return;

    const nowLabel = new Date().toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    setMemberships((prev) =>
      prev.map((m) =>
        m.id !== id
          ? m
          : {
              ...m,
              lastReminderAtLabel: nowLabel,
            }
      )
    );

    const targetEmail = (target.accountEmail || target.email || '').toLowerCase();
    if (targetEmail) {
      setNotifications((nPrev) => [
        {
          id: `notif-rem-${Date.now()}`,
          memberEmail: targetEmail,
          memberName: target.fullName,
          branchName: target.branchName,
          title: `Rappel officiel de réabonnement — ${target.branchName}`,
          message: `Bonjour ${target.fullName}, l'administration de ${target.branchName} vous invite à renouveler votre cotisation (${target.category}) à partir de 20 $ USD depuis votre espace personnel.`,
          type: 'admin_reminder',
          createdAtLabel: nowLabel,
          read: false,
        },
        ...nPrev,
      ]);
    }
  };

  const renewMemberSubscription = (membershipId: string, ticket: MembershipPaymentTicket) => {
    const target = memberships.find((m) => m.id === membershipId);
    if (!target) return;

    const nextExpIso = isoDaysFromNow(30);
    const nextExpLabel = formatFrDateFromIso(nextExpIso);
    const nowLabel = new Date().toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    setMemberships((prev) =>
      prev.map((m) =>
        m.id !== membershipId
          ? m
          : {
              ...m,
              subscriptionStatus: 'Actif',
              expiresAtIso: nextExpIso,
              expiresAtLabel: nextExpLabel,
              paymentTicket: ticket,
            }
      )
    );

    const targetEmail = (target.accountEmail || target.email || '').toLowerCase();
    if (targetEmail) {
      setNotifications((nPrev) => [
        {
          id: `notif-ren-${Date.now()}`,
          memberEmail: targetEmail,
          memberName: target.fullName,
          branchName: target.branchName,
          title: `Réabonnement enregistré (${ticket.amountUsd.toFixed(2)} $ USD)`,
          message: `Ticket ${ticket.ticketNumber} via ${ticket.channelUsedLabel}. Prochaine échéance : ${nextExpLabel}.`,
          type: 'validation',
          createdAtLabel: nowLabel,
          read: false,
        },
        ...nPrev,
      ]);
    }
  };

  const markNotificationRead = (notifId: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, read: true } : n)));
  };

  const addOrder = (order: Omit<BranchOrderRecord, 'id' | 'reference' | 'createdAtLabel'>) => {
    const now = new Date();
    const created: BranchOrderRecord = {
      ...order,
      id: `ord-${Date.now()}`,
      reference: `CMD-${now.getFullYear()}-${String(now.getHours()).padStart(2, '0')}${String(
        now.getMinutes()
      ).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`,
      createdAtLabel: now.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }),
    };
    setOrders((prev) => [created, ...prev]);
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
  };

  const addBranchService = (branchId: string, serviceText: string) => {
    const clean = serviceText.trim();
    if (!clean) return;
    updateCmsAndSync((prev) => ({
      ...prev,
      branchServices: {
        ...prev.branchServices,
        [branchId]: [...(prev.branchServices[branchId] || []), clean],
      },
    }));
  };

  const updateBranchService = (branchId: string, index: number, nextText: string) => {
    const clean = nextText.trim();
    if (!clean) return;
    updateCmsAndSync((prev) => ({
      ...prev,
      branchServices: {
        ...prev.branchServices,
        [branchId]: (prev.branchServices[branchId] || []).map((item, idx) =>
          idx === index ? clean : item
        ),
      },
    }));
  };

  const deleteBranchService = (branchId: string, index: number) => {
    updateCmsAndSync((prev) => ({
      ...prev,
      branchServices: {
        ...prev.branchServices,
        [branchId]: (prev.branchServices[branchId] || []).filter((_, idx) => idx !== index),
      },
    }));
  };

  const addFondationProject = (project: Omit<FondationProjectItem, 'id'>) => {
    setCms((prev) => ({
      ...prev,
      fondationProjects: [{ ...project, id: `proj-${Date.now()}` }, ...prev.fondationProjects],
    }));
  };

  const updateFondationProject = (project: FondationProjectItem) => {
    setCms((prev) => ({
      ...prev,
      fondationProjects: prev.fondationProjects.map((p) => (p.id === project.id ? project : p)),
    }));
  };

  const deleteFondationProject = (id: string) => {
    setCms((prev) => ({
      ...prev,
      fondationProjects: prev.fondationProjects.filter((p) => p.id !== id),
    }));
  };

  const addCatalogArticle = (article: Omit<CatalogArticleItem, 'id'>) => {
    setCms((prev) => ({
      ...prev,
      catalogArticles: [{ ...article, id: `art-${Date.now()}` }, ...prev.catalogArticles],
    }));
  };

  const updateCatalogArticle = (article: CatalogArticleItem) => {
    setCms((prev) => ({
      ...prev,
      catalogArticles: prev.catalogArticles.map((a) => (a.id === article.id ? article : a)),
    }));
  };

  const deleteCatalogArticle = (id: string) => {
    setCms((prev) => ({
      ...prev,
      catalogArticles: prev.catalogArticles.filter((a) => a.id !== id),
    }));
  };

  const addFaqItem = (faq: Omit<FAQItem, 'id'>) => {
    setCms((prev) => ({
      ...prev,
      faqs: [...prev.faqs, { ...faq, id: `faq-${Date.now()}` }],
    }));
  };

  const updateFaqItem = (faq: FAQItem) => {
    setCms((prev) => ({
      ...prev,
      faqs: prev.faqs.map((f) => (f.id === faq.id ? faq : f)),
    }));
  };

  const deleteFaqItem = (id: string) => {
    setCms((prev) => ({
      ...prev,
      faqs: prev.faqs.filter((f) => f.id !== id),
    }));
  };

  const addNewsActu = (actu: Omit<NewsActuItem, 'id' | 'rsvpCount'>) => {
    const strictBranchId = normalizeBranchId(actu.branchId);
    const nowIso = new Date().toISOString();
    updateCmsAndSync((prev) => ({
      ...prev,
      newsActus: [
        {
          ...actu,
          branchId: strictBranchId,
          targetBranches: [strictBranchId],
          branchName: resolveStrictBranchName(strictBranchId),
          id: `actu-${Date.now()}`,
          rsvpCount: 0,
          archived: Boolean(actu.archived),
          createdAt: nowIso,
        },
        ...prev.newsActus,
      ],
    }));
  };

  const updateNewsActu = (actu: NewsActuItem) => {
    const strictBranchId = normalizeBranchId(actu.branchId);
    const nowIso = new Date().toISOString();
    updateCmsAndSync((prev) => ({
      ...prev,
      newsActus: prev.newsActus.map((a) =>
        a.id === actu.id
          ? {
              ...actu,
              branchId: strictBranchId,
              targetBranches: [strictBranchId],
              branchName: resolveStrictBranchName(strictBranchId),
              isUpdated: true,
              updatedAt: nowIso,
            }
          : a
      ),
    }));
  };

  const deleteNewsActu = (id: string) => {
    updateCmsAndSync((prev) => ({
      ...prev,
      newsActus: prev.newsActus.filter((a) => a.id !== id),
    }));
  };

  const toggleNewsActuArchive = (id: string) => {
    updateCmsAndSync((prev) => ({
      ...prev,
      newsActus: prev.newsActus.map((a) =>
        a.id === id ? { ...a, archived: !a.archived, updatedAt: new Date().toISOString() } : a
      ),
    }));
  };

  const incrementNewsRsvp = (id: string) => {
    updateCmsAndSync((prev) => ({
      ...prev,
      newsActus: prev.newsActus.map((a) =>
        a.id === id ? { ...a, rsvpCount: a.rsvpCount + 1 } : a
      ),
    }));
  };

  const syncCmsToServer = (nextCms: CmsContentState) => {
    const apiBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
    const url = apiBase ? `${apiBase}/api/cms` : '/api/cms';
    void monitoredFetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        branchServices: nextCms.branchServices,
        branchAnnouncements: nextCms.branchAnnouncements,
        branchPhotos: nextCms.branchPhotos,
        branchVideos: nextCms.branchVideos,
        branchExtraInfo: nextCms.branchExtraInfo,
        newsActus: nextCms.newsActus,
        dailySituations: nextCms.dailySituations,
        likes: nextCms.likes,
        liveStreams: nextCms.liveStreams,
        m3uStreams: nextCms.m3uStreams,
        socialPages: nextCms.socialPages,
      }),
    }).catch(() => {
      // Déjà persisté dans localStorage
    });
  };

  const updateCmsAndSync = (updater: (prev: CmsContentState) => CmsContentState) => {
    setCms((prev) => {
      const next = updater(prev);
      syncCmsToServer(next);
      return next;
    });
  };

  const clearStorageQuotaWarning = () => setStorageQuotaWarning(null);

  const addBranchAnnouncement = (
    item: Omit<BranchAnnouncementItem, 'id' | 'branchName' | 'createdAt'>
  ) => {
    const strictBranchId = normalizeBranchId(item.branchId);
    const created: BranchAnnouncementItem = {
      ...item,
      branchId: strictBranchId,
      targetBranches: [strictBranchId],
      id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      branchName: resolveStrictBranchName(strictBranchId),
      createdAt: new Date().toISOString(),
    };
    updateCmsAndSync((prev) => ({
      ...prev,
      branchAnnouncements: [created, ...prev.branchAnnouncements],
    }));
  };

  const updateBranchAnnouncement = (item: BranchAnnouncementItem) => {
    const strictBranchId = normalizeBranchId(item.branchId);
    updateCmsAndSync((prev) => ({
      ...prev,
      branchAnnouncements: prev.branchAnnouncements.map((a) =>
        a.id === item.id
          ? {
              ...item,
              branchId: strictBranchId,
              targetBranches: [strictBranchId],
              branchName: resolveStrictBranchName(strictBranchId),
              isUpdated: true,
              updatedAt: new Date().toISOString(),
            }
          : a
      ),
    }));
  };

  const deleteBranchAnnouncement = (id: string) => {
    updateCmsAndSync((prev) => ({
      ...prev,
      branchAnnouncements: prev.branchAnnouncements.filter((a) => a.id !== id),
    }));
  };

  const addBranchPhoto = (item: Omit<BranchPhotoItem, 'id' | 'branchName' | 'createdAt'>) => {
    const strictBranchId = normalizeBranchId(item.branchId);
    const created: BranchPhotoItem = {
      ...item,
      branchId: strictBranchId,
      id: `pho-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      branchName: resolveStrictBranchName(strictBranchId),
      createdAt: new Date().toISOString(),
    };
    updateCmsAndSync((prev) => ({
      ...prev,
      branchPhotos: [created, ...prev.branchPhotos],
    }));
  };

  const updateBranchPhoto = (item: BranchPhotoItem) => {
    const strictBranchId = normalizeBranchId(item.branchId);
    updateCmsAndSync((prev) => ({
      ...prev,
      branchPhotos: prev.branchPhotos.map((p) =>
        p.id === item.id
          ? { ...item, branchId: strictBranchId, branchName: resolveStrictBranchName(strictBranchId) }
          : p
      ),
    }));
  };

  const deleteBranchPhoto = (id: string) => {
    updateCmsAndSync((prev) => ({
      ...prev,
      branchPhotos: prev.branchPhotos.filter((p) => p.id !== id),
    }));
  };

  const addBranchVideo = (item: Omit<BranchVideoItem, 'id' | 'branchName' | 'createdAt'>) => {
    const strictBranchId = normalizeBranchId(item.branchId);
    const created: BranchVideoItem = {
      ...item,
      branchId: strictBranchId,
      id: `vid-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      branchName: resolveStrictBranchName(strictBranchId),
      createdAt: new Date().toISOString(),
    };
    updateCmsAndSync((prev) => ({
      ...prev,
      branchVideos: [created, ...prev.branchVideos],
    }));
  };

  const updateBranchVideo = (item: BranchVideoItem) => {
    const strictBranchId = normalizeBranchId(item.branchId);
    updateCmsAndSync((prev) => ({
      ...prev,
      branchVideos: prev.branchVideos.map((v) =>
        v.id === item.id
          ? { ...item, branchId: strictBranchId, branchName: resolveStrictBranchName(strictBranchId) }
          : v
      ),
    }));
  };

  const deleteBranchVideo = (id: string) => {
    updateCmsAndSync((prev) => ({
      ...prev,
      branchVideos: prev.branchVideos.filter((v) => v.id !== id),
    }));
  };

  const saveBranchExtraInfo = (branchId: string, info: BranchExtraInfo) => {
    const strictBranchId = normalizeBranchId(branchId);
    updateCmsAndSync((prev) => ({
      ...prev,
      branchExtraInfo: {
        ...prev.branchExtraInfo,
        [strictBranchId]: {
          pricingConditions: info.pricingConditions.trim(),
          openingHours: info.openingHours.trim(),
          specificContactAddress: info.specificContactAddress.trim(),
          importantNotes: info.importantNotes.trim(),
        },
      },
    }));
  };

  const addDailySituation = (
    item: Omit<DailySituationItem, 'id' | 'branchName' | 'createdAt'>
  ) => {
    const strictBranchId = normalizeBranchId(item.branchId);
    const created: DailySituationItem = {
      ...item,
      branchId: strictBranchId,
      targetBranches: [strictBranchId],
      id: `sit-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      branchName: resolveStrictBranchName(strictBranchId),
      createdAt: new Date().toISOString(),
    };
    updateCmsAndSync((prev) => ({
      ...prev,
      dailySituations: [created, ...prev.dailySituations],
    }));
  };

  const updateDailySituation = (item: DailySituationItem) => {
    const strictBranchId = normalizeBranchId(item.branchId);
    updateCmsAndSync((prev) => ({
      ...prev,
      dailySituations: prev.dailySituations.map((s) =>
        s.id === item.id
          ? {
              ...item,
              branchId: strictBranchId,
              targetBranches: [strictBranchId],
              branchName: resolveStrictBranchName(strictBranchId),
              isUpdated: true,
              updatedAt: new Date().toISOString(),
            }
          : s
      ),
    }));
  };

  const deleteDailySituation = (id: string) => {
    updateCmsAndSync((prev) => ({
      ...prev,
      dailySituations: prev.dailySituations.filter((s) => s.id !== id),
    }));
  };

  const toggleDailySituationClosed = (id: string) => {
    updateCmsAndSync((prev) => ({
      ...prev,
      dailySituations: prev.dailySituations.map((s) =>
        s.id === id
          ? {
              ...s,
              closed: !s.closed,
              nature: !s.closed ? 'resolved' : s.nature === 'resolved' ? 'info' : s.nature,
              isUpdated: true,
              updatedAt: new Date().toISOString(),
            }
          : s
      ),
    }));
  };

  const addLiveStream = (
    item: Omit<LiveStreamItem, 'id' | 'branchName' | 'createdAt' | 'watchClicks'>
  ): { ok: boolean; error?: string } => {
    const check = validateLiveSocialUrl(item.url, item.platform);
    if (!check.valid || !check.normalizedUrl) {
      return { ok: false, error: check.error || 'Lien de live invalide.' };
    }
    const cleanTitle = item.title.trim();
    if (!cleanTitle) {
      return { ok: false, error: 'Veuillez saisir un titre pour le live.' };
    }
    const directCheck = validateDirectStreamUrl(item.directStreamUrl);
    if (!directCheck.valid) {
      return { ok: false, error: directCheck.error || 'Lien de flux direct invalide.' };
    }
    const strictBranchId = normalizeBranchId(item.branchId);
    const cleanThumb =
      item.thumbnailUrl && item.thumbnailUrl.trim().startsWith('https://')
        ? item.thumbnailUrl.trim()
        : undefined;
    const created: LiveStreamItem = {
      id: `live-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      branchId: strictBranchId,
      branchName: resolveStrictBranchName(strictBranchId),
      platform: item.platform,
      title: cleanTitle,
      description: item.description?.trim() || undefined,
      url: check.normalizedUrl,
      status: item.status,
      enabled: item.enabled !== false,
      createdAt: new Date().toISOString(),
      watchClicks: 0,
      thumbnailUrl: cleanThumb,
      directStreamUrl: directCheck.normalizedUrl,
    };
    updateCmsAndSync((prev) => ({
      ...prev,
      liveStreams: [created, ...prev.liveStreams],
    }));
    return { ok: true };
  };

  const updateLiveStream = (item: LiveStreamItem): { ok: boolean; error?: string } => {
    const check = validateLiveSocialUrl(item.url, item.platform);
    if (!check.valid || !check.normalizedUrl) {
      return { ok: false, error: check.error || 'Lien de live invalide.' };
    }
    const cleanTitle = item.title.trim();
    if (!cleanTitle) {
      return { ok: false, error: 'Veuillez saisir un titre pour le live.' };
    }
    const directCheck = validateDirectStreamUrl(item.directStreamUrl);
    if (!directCheck.valid) {
      return { ok: false, error: directCheck.error || 'Lien de flux direct invalide.' };
    }
    const strictBranchId = normalizeBranchId(item.branchId);
    const cleanThumb =
      item.thumbnailUrl && item.thumbnailUrl.trim().startsWith('https://')
        ? item.thumbnailUrl.trim()
        : undefined;
    updateCmsAndSync((prev) => ({
      ...prev,
      liveStreams: prev.liveStreams.map((live) =>
        live.id === item.id
          ? {
              ...live,
              branchId: strictBranchId,
              branchName: resolveStrictBranchName(strictBranchId),
              platform: item.platform,
              title: cleanTitle,
              description: item.description?.trim() || undefined,
              url: check.normalizedUrl!,
              status: item.status,
              enabled: item.enabled,
              thumbnailUrl: cleanThumb,
              directStreamUrl: directCheck.normalizedUrl,
              updatedAt: new Date().toISOString(),
            }
          : live
      ),
    }));
    return { ok: true };
  };

  const deleteLiveStream = (id: string) => {
    updateCmsAndSync((prev) => ({
      ...prev,
      liveStreams: prev.liveStreams.filter((live) => live.id !== id),
    }));
  };

  const toggleLiveStreamEnabled = (id: string) => {
    updateCmsAndSync((prev) => ({
      ...prev,
      liveStreams: prev.liveStreams.map((live) =>
        live.id === id
          ? { ...live, enabled: !live.enabled, updatedAt: new Date().toISOString() }
          : live
      ),
    }));
  };

  const setLiveStreamStatus = (id: string, status: LiveStatus) => {
    updateCmsAndSync((prev) => ({
      ...prev,
      liveStreams: prev.liveStreams.map((live) =>
        live.id === id
          ? { ...live, status, updatedAt: new Date().toISOString() }
          : live
      ),
    }));
  };

  const incrementLiveWatchClick = (id: string) => {
    updateCmsAndSync((prev) => ({
      ...prev,
      liveStreams: prev.liveStreams.map((live) =>
        live.id === id ? { ...live, watchClicks: (live.watchClicks || 0) + 1 } : live
      ),
    }));
  };

  const saveBranchSocialPages = (
    scope: SocialPageScope,
    pages: BranchSocialPages
  ): { ok: boolean; error?: string } => {
    const normalizedScope: SocialPageScope =
      scope === 'group' ? 'group' : normalizeBranchId(scope);
    const cleaned: BranchSocialPages = {};

    for (const platform of ['youtube', 'facebook', 'instagram', 'tiktok'] as const) {
      const rawValue = pages[platform]?.trim();
      if (!rawValue) continue;
      const check = validateLiveSocialUrl(rawValue, platform);
      if (!check.valid || !check.normalizedUrl) {
        return {
          ok: false,
          error: check.error || `Lien ${platform} invalide.`,
        };
      }
      cleaned[platform] = check.normalizedUrl;
    }

    updateCmsAndSync((prev) => ({
      ...prev,
      socialPages: {
        ...prev.socialPages,
        [normalizedScope]: cleaned,
      },
    }));
    return { ok: true };
  };

  const addM3uStream = (
    item: Omit<M3uStreamItem, 'id' | 'branchId' | 'createdAt' | 'order'>
  ): { ok: boolean; error?: string } => {
    const rawUrl = String(item.url || '').trim();
    if (!isValidStreamUrl(rawUrl)) {
      return {
        ok: false,
        error: 'URL de flux invalide. Utilisez un lien http:// ou https:// (.m3u8, .m3u, .mp4).',
      };
    }
    const cleanTitle = item.title.trim();
    if (!cleanTitle) {
      return { ok: false, error: 'Veuillez saisir un titre pour ce flux.' };
    }
    const cleanLogo =
      item.logoUrl && isValidStreamUrl(item.logoUrl) ? item.logoUrl.trim() : undefined;
    updateCmsAndSync((prev) => {
      const nextOrder = prev.m3uStreams.length;
      const created: M3uStreamItem = {
        id: `m3u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        branchId: 'pmb-event',
        title: cleanTitle,
        group: item.group?.trim() || 'Direct',
        logoUrl: cleanLogo,
        url: new URL(rawUrl).toString(),
        status: item.status,
        order: nextOrder,
        createdAt: new Date().toISOString(),
        isActive: item.isActive !== false,
      };
      return {
        ...prev,
        m3uStreams: [...prev.m3uStreams, created],
      };
    });
    return { ok: true };
  };

  const importM3uStreams = (
    items: M3uStreamItem[],
    mode: 'append' | 'replace'
  ): { ok: boolean; count: number; error?: string } => {
    const validItems = items.filter((item) => isValidStreamUrl(item.url) && item.title.trim());
    if (validItems.length === 0) {
      return {
        ok: false,
        count: 0,
        error: 'Aucun flux valide (#EXTINF + URL) trouvé dans la playlist.',
      };
    }
    updateCmsAndSync((prev) => {
      const base = mode === 'replace' ? [] : prev.m3uStreams;
      const offset = base.length;
      const normalized = validItems.map((item, idx) => ({
        ...item,
        branchId: 'pmb-event' as const,
        order: offset + idx,
      }));
      return {
        ...prev,
        m3uStreams: [...base, ...normalized],
      };
    });
    return { ok: true, count: validItems.length };
  };

  const updateM3uStream = (item: M3uStreamItem): { ok: boolean; error?: string } => {
    const rawUrl = String(item.url || '').trim();
    if (!isValidStreamUrl(rawUrl)) {
      return { ok: false, error: 'URL de flux invalide (http:// ou https:// requis).' };
    }
    const cleanTitle = item.title.trim();
    if (!cleanTitle) {
      return { ok: false, error: 'Le titre du flux est requis.' };
    }
    const cleanLogo =
      item.logoUrl && isValidStreamUrl(item.logoUrl) ? item.logoUrl.trim() : undefined;
    updateCmsAndSync((prev) => ({
      ...prev,
      m3uStreams: prev.m3uStreams.map((s) =>
        s.id === item.id
          ? {
              ...s,
              branchId: 'pmb-event',
              title: cleanTitle,
              group: item.group?.trim() || 'Direct',
              logoUrl: cleanLogo,
              url: new URL(rawUrl).toString(),
              status: item.status,
              isActive: item.isActive,
              order: typeof item.order === 'number' ? item.order : s.order,
              updatedAt: new Date().toISOString(),
            }
          : s
      ),
    }));
    return { ok: true };
  };

  const deleteM3uStream = (id: string) => {
    updateCmsAndSync((prev) => ({
      ...prev,
      m3uStreams: prev.m3uStreams
        .filter((s) => s.id !== id)
        .map((s, idx) => ({ ...s, order: idx })),
    }));
  };

  const toggleM3uStreamActive = (id: string) => {
    updateCmsAndSync((prev) => ({
      ...prev,
      m3uStreams: prev.m3uStreams.map((s) =>
        s.id === id ? { ...s, isActive: !s.isActive, updatedAt: new Date().toISOString() } : s
      ),
    }));
  };

  const setM3uStreamStatus = (id: string, status: StreamStatus) => {
    updateCmsAndSync((prev) => ({
      ...prev,
      m3uStreams: prev.m3uStreams.map((s) =>
        s.id === id ? { ...s, status, updatedAt: new Date().toISOString() } : s
      ),
    }));
  };

  const reorderM3uStream = (id: string, direction: 'up' | 'down') => {
    updateCmsAndSync((prev) => {
      const sorted = [...prev.m3uStreams].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((s) => s.id === id);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= sorted.length) return prev;
      const swapped = [...sorted];
      const temp = swapped[idx];
      swapped[idx] = swapped[targetIdx];
      swapped[targetIdx] = temp;
      return {
        ...prev,
        m3uStreams: swapped.map((s, i) => ({ ...s, order: i })),
      };
    });
  };

  const clearM3uStreams = () => {
    updateCmsAndSync((prev) => ({
      ...prev,
      m3uStreams: [],
    }));
  };

  const getCurrentActorKey = () => {
    if (isAdminAuthenticated) {
      return {
        userType: 'admin' as const,
        visitorSessionId: 'admin:admin@pmb-group.cd',
        userIdentifier: 'Administrateur PMB (admin@pmb-group.cd)',
      };
    }
    if (currentMember) {
      return {
        userType: 'member' as const,
        visitorSessionId: `member:${currentMember.email.toLowerCase()}`,
        userIdentifier: `${currentMember.fullName} (${currentMember.email})`,
      };
    }
    const visitor = getOrCreateVisitorSession();
    return {
      userType: 'visitor' as const,
      visitorSessionId: visitor.sessionId,
      userIdentifier: visitor.visitorLabel,
    };
  };

  const toggleCmsLike = (params: {
    targetType: CmsLikeTargetType;
    targetId: string;
    targetTitle: string;
    branchId: CmsBranchScope;
    branchName: string;
  }) => {
    const actor = getCurrentActorKey();
    const alreadyLiked = cms.likes.some(
      (l) =>
        l.targetType === params.targetType &&
        l.targetId === params.targetId &&
        l.visitorSessionId === actor.visitorSessionId
    );
    const currentTotal = cms.likes.filter(
      (l) => l.targetType === params.targetType && l.targetId === params.targetId
    ).length;

    if (alreadyLiked) {
      updateCmsAndSync((prev) => ({
        ...prev,
        likes: prev.likes.filter(
          (l) =>
            !(
              l.targetType === params.targetType &&
              l.targetId === params.targetId &&
              l.visitorSessionId === actor.visitorSessionId
            )
        ),
      }));
      return { liked: false, total: Math.max(0, currentTotal - 1) };
    }

    const now = new Date();
    const strictBranchId = normalizeBranchId(params.branchId);
    const createdLike: CmsLikeRecord = {
      id: `like-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      targetType: params.targetType,
      targetId: params.targetId,
      targetTitle: params.targetTitle,
      branchId: strictBranchId,
      branchName: resolveStrictBranchName(strictBranchId),
      userType: actor.userType,
      userIdentifier: actor.userIdentifier,
      visitorSessionId: actor.visitorSessionId,
      createdAt: now.toISOString(),
      createdAtLabel: now.toLocaleString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    updateCmsAndSync((prev) => ({
      ...prev,
      likes: [createdLike, ...prev.likes],
    }));
    return { liked: true, total: currentTotal + 1 };
  };

  const getLikesSummary = (targetType: CmsLikeTargetType, targetId: string) => {
    const actor = getCurrentActorKey();
    const matching = cms.likes.filter(
      (l) => l.targetType === targetType && l.targetId === targetId
    );
    return {
      total: matching.length,
      likedByCurrent: matching.some((l) => l.visitorSessionId === actor.visitorSessionId),
      memberCount: matching.filter((l) => l.userType === 'member').length,
      visitorCount: matching.filter((l) => l.userType === 'visitor').length,
      adminCount: matching.filter((l) => l.userType === 'admin').length,
    };
  };

  const resetAllDemoData = () => {
    setAccounts(DEFAULT_ACCOUNTS);
    setMemberships(createDefaultMemberships());
    setNotifications(DEFAULT_NOTIFICATIONS);
    setOrders(DEFAULT_ORDERS);
    setCms(DEFAULT_CMS);
    syncCmsToServer(DEFAULT_CMS);
    setStorageQuotaWarning(null);
  };

  return (
    <PmbStoreContext.Provider
      value={{
        accounts,
        currentMember,
        memberships,
        notifications,
        orders,
        activeQuotesCount,
        cms,
        newsletterSubscribers,
        theme,
        setTheme,
        maintenance,
        setMaintenanceMode,
        subscribeNewsletter,
        loginMember,
        quickLoginDemoMember,
        registerMemberAccount,
        changeMemberPassword,
        logoutMember,
        addMembershipRecord,
        adminCreateMember,
        validateMembership,
        sendRenewalReminder,
        renewMemberSubscription,
        markNotificationRead,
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
        incrementNewsRsvp,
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
        addLiveStream,
        updateLiveStream,
        deleteLiveStream,
        toggleLiveStreamEnabled,
        setLiveStreamStatus,
        incrementLiveWatchClick,
        saveBranchSocialPages,
        isAdminAuthenticated,
        setAdminAuthenticated,
        addM3uStream,
        importM3uStreams,
        updateM3uStream,
        deleteM3uStream,
        toggleM3uStreamActive,
        setM3uStreamStatus,
        reorderM3uStream,
        clearM3uStreams,
        toggleCmsLike,
        getLikesSummary,
        resetAllDemoData,
      }}
    >
      {children}
    </PmbStoreContext.Provider>
  );
}

export function usePmbStore(): PmbStoreContextValue {
  const ctx = useContext(PmbStoreContext);
  if (!ctx) {
    throw new Error('usePmbStore doit être utilisé à l’intérieur de PmbStoreProvider.');
  }
  return ctx;
}
