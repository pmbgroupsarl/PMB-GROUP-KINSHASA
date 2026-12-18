export type StrictBranchId =
  | 'pmb-shop'
  | 'pmb-event'
  | 'pmb-fondation'
  | 'pmb-immo'
  | 'pmb-store'
  | 'pmb-transport';

// Backwards-compatible alias type while enforcing strict 6-branch normalization at runtime
export type CmsBranchScope = StrictBranchId | 'pmb-immobilier' | 'group';

export const STRICT_BRANCH_DEFINITIONS: ReadonlyArray<{
  id: StrictBranchId;
  legacyId: string;
  index: string;
  name: string;
}> = [
  { id: 'pmb-shop', legacyId: 'pmb-shop', index: '01', name: 'PMB Shop' },
  { id: 'pmb-event', legacyId: 'pmb-event', index: '05', name: 'PMB Event' },
  { id: 'pmb-fondation', legacyId: 'pmb-fondation', index: '06', name: 'PMB Fondation' },
  { id: 'pmb-immo', legacyId: 'pmb-immobilier', index: '04', name: 'PMB Immo' },
  { id: 'pmb-store', legacyId: 'pmb-store', index: '02', name: 'PMB Store' },
  { id: 'pmb-transport', legacyId: 'pmb-transport', index: '03', name: 'PMB Transport' },
];

export interface BranchAnnouncementItem {
  id: string;
  branchId: StrictBranchId;
  targetBranches?: StrictBranchId[];
  branchName: string;
  title: string;
  description: string;
  badge: string;
  dateLabel: string;
  active: boolean;
  isUpdated?: boolean;
  updatedAt?: string;
  createdAt: string;
}

export interface BranchPhotoItem {
  id: string;
  branchId: StrictBranchId;
  branchName: string;
  url: string;
  caption: string;
  storageType: 'server' | 'local' | 'url';
  createdAt: string;
}

export interface BranchVideoItem {
  id: string;
  branchId: StrictBranchId;
  branchName: string;
  url: string;
  title: string;
  description: string;
  storageType: 'server' | 'local' | 'url';
  createdAt: string;
}

export interface BranchExtraInfo {
  pricingConditions: string;
  openingHours: string;
  specificContactAddress: string;
  importantNotes: string;
}

export type SituationNature = 'info' | 'ongoing' | 'urgent' | 'resolved';

export interface DailySituationItem {
  id: string;
  branchId: StrictBranchId;
  targetBranches?: StrictBranchId[];
  branchName: string;
  title: string;
  nature: SituationNature;
  categoryLabel: string;
  summary: string;
  dateTimeLabel: string;
  closed: boolean;
  isUpdated?: boolean;
  updatedAt?: string;
  createdAt: string;
}

export type CmsLikeTargetType = 'announcement' | 'publication' | 'situation' | 'live' | 'm3u';

export interface CmsLikeRecord {
  id: string;
  targetType: CmsLikeTargetType;
  targetId: string;
  targetTitle: string;
  branchId: StrictBranchId;
  branchName: string;
  userType: 'member' | 'visitor' | 'admin';
  userIdentifier: string;
  visitorSessionId: string;
  createdAt: string;
  createdAtLabel: string;
}

export interface CmsPublicationMeta {
  targetBranches?: StrictBranchId[];
  archived?: boolean;
  isUpdated?: boolean;
  updatedAt?: string;
  createdAt?: string;
}
