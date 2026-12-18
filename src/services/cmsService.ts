import { PMB_BRANCHES } from '../data/pmbData';
import {
  BranchAnnouncementItem,
  CmsBranchScope,
  CmsLikeRecord,
  DailySituationItem,
  STRICT_BRANCH_DEFINITIONS,
  StrictBranchId,
} from '../types/cms';

const VISITOR_SESSION_KEY = 'pmb_visitor_session_id_v1';

export function normalizeBranchId(rawId?: string | null): StrictBranchId {
  const clean = String(rawId || '').trim().toLowerCase();
  if (clean === 'pmb-shop') return 'pmb-shop';
  if (clean === 'pmb-event' || clean === 'pmb-events') return 'pmb-event';
  if (clean === 'pmb-fondation') return 'pmb-fondation';
  if (clean === 'pmb-immo' || clean === 'pmb-immobilier') return 'pmb-immo';
  if (clean === 'pmb-store') return 'pmb-store';
  if (clean === 'pmb-transport' || clean === 'pmb-trans') return 'pmb-transport';
  return 'pmb-shop';
}

export function isValidStrictBranchId(rawId?: string | null): boolean {
  const clean = String(rawId || '').trim().toLowerCase();
  return (
    clean === 'pmb-shop' ||
    clean === 'pmb-event' ||
    clean === 'pmb-fondation' ||
    clean === 'pmb-immo' ||
    clean === 'pmb-immobilier' ||
    clean === 'pmb-store' ||
    clean === 'pmb-transport'
  );
}

export function resolveStrictBranchName(branchId?: string | null): string {
  const normalized = normalizeBranchId(branchId);
  return (
    STRICT_BRANCH_DEFINITIONS.find((b) => b.id === normalized)?.name || 'PMB Shop'
  );
}

export function getOrCreateVisitorSession(): { sessionId: string; visitorLabel: string } {
  if (typeof window === 'undefined') {
    return { sessionId: 'visitor-ssr', visitorLabel: 'Visiteur Anonyme' };
  }
  try {
    let existing = window.localStorage.getItem(VISITOR_SESSION_KEY);
    if (!existing) {
      const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
      existing = `VIS-${Date.now().toString(36).toUpperCase()}-${suffix}`;
      window.localStorage.setItem(VISITOR_SESSION_KEY, existing);
    }
    const shortCode = existing.slice(-4);
    return { sessionId: existing, visitorLabel: `Visiteur #${shortCode}` };
  } catch {
    return { sessionId: 'visitor-ephemeral', visitorLabel: 'Visiteur Anonyme' };
  }
}

export function resolveBranchesDisplay(
  primaryBranchId: string,
  _targetBranches?: CmsBranchScope[]
): string {
  return resolveStrictBranchName(primaryBranchId);
}

export function matchesBranchScope(
  currentBranchId: string,
  itemBranchId: string,
  _itemTargetBranches?: CmsBranchScope[]
): boolean {
  if (currentBranchId === 'all') return true;
  if (!isValidStrictBranchId(itemBranchId)) return false;
  return normalizeBranchId(itemBranchId) === normalizeBranchId(currentBranchId);
}

export function isRecentlyCreatedOrUpdated(
  createdAt?: string,
  updatedAt?: string
): 'updated' | 'new' | null {
  const now = Date.now();
  const recentWindowMs = 72 * 60 * 60 * 1000;
  if (updatedAt) {
    const upMs = Date.parse(updatedAt);
    if (!Number.isNaN(upMs) && now - upMs <= recentWindowMs) {
      return 'updated';
    }
  }
  if (createdAt) {
    const crMs = Date.parse(createdAt);
    if (!Number.isNaN(crMs) && now - crMs <= recentWindowMs) {
      return 'new';
    }
  }
  return null;
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function triggerBinaryDownload(
  filename: string,
  bytes: Uint8Array,
  mimeType: string
): void {
  if (typeof document === 'undefined') return;
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeCsvField(val: string | number | boolean): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportCmsBundleAsJson(payload: unknown): void {
  const stamp = new Date().toISOString().slice(0, 10);
  triggerFileDownload(
    `pmb-cms-export-${stamp}.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8'
  );
}

export function exportCmsOverviewAsCsv(params: {
  announcements: BranchAnnouncementItem[];
  situations: DailySituationItem[];
  likes: CmsLikeRecord[];
}): void {
  const rows: string[] = [
    ['Categorie', 'ID', 'Branche(s)', 'Titre', 'Statut / Nature', 'Date', 'Total Likes'].join(','),
  ];

  for (const a of params.announcements) {
    const likeCount = params.likes.filter(
      (l) => l.targetType === 'announcement' && l.targetId === a.id
    ).length;
    rows.push(
      [
        'Annonce',
        a.id,
        a.branchName,
        a.title,
        a.active ? 'Actif' : 'Archivé/Masqué',
        a.dateLabel,
        likeCount,
      ]
        .map(escapeCsvField)
        .join(',')
    );
  }

  for (const s of params.situations) {
    const likeCount = params.likes.filter(
      (l) => l.targetType === 'situation' && l.targetId === s.id
    ).length;
    rows.push(
      [
        'Situation du jour',
        s.id,
        s.branchName,
        s.title,
        s.closed ? 'Clôturé' : s.nature,
        s.dateTimeLabel,
        likeCount,
      ]
        .map(escapeCsvField)
        .join(',')
    );
  }

  const stamp = new Date().toISOString().slice(0, 10);
  triggerFileDownload(
    `pmb-cms-contenu-${stamp}.csv`,
    '\uFEFF' + rows.join('\n'),
    'text/csv;charset=utf-8'
  );
}

export function exportLikesAsCsv(likes: CmsLikeRecord[]): void {
  const rows: string[] = [
    ['Type', 'Titre', 'Branche', 'Statut Utilisateur', 'Profil / Identifiant', 'Horodatage'].join(
      ','
    ),
  ];
  for (const l of likes) {
    rows.push(
      [
        l.targetType === 'announcement'
          ? 'Annonce'
          : l.targetType === 'publication'
            ? 'Publication'
            : l.targetType === 'live'
              ? 'Live / Direct'
              : l.targetType === 'm3u'
                ? 'Streaming M3U'
                : 'Situation du jour',
        l.targetTitle,
        l.branchName,
        l.userType === 'member'
          ? 'Membre'
          : l.userType === 'admin'
            ? 'Administrateur'
            : 'Non-membre / Visiteur',
        l.userIdentifier,
        l.createdAtLabel,
      ]
        .map(escapeCsvField)
        .join(',')
    );
  }
  const stamp = new Date().toISOString().slice(0, 10);
  triggerFileDownload(
    `pmb-likes-engagement-${stamp}.csv`,
    '\uFEFF' + rows.join('\n'),
    'text/csv;charset=utf-8'
  );
}

export interface LikesPdfBranchSummary {
  id: string;
  name: string;
  total: number;
  members: number;
  visitors: number;
  announcements?: number;
  publications?: number;
  situations?: number;
}

export interface ExportLikesPdfParams {
  likes: CmsLikeRecord[];
  perBranch?: LikesPdfBranchSummary[];
  totals?: {
    total: number;
    members: number;
    visitors: number;
  };
  filterSummary?: string;
}

const WINANSI_MAP: Record<string, number> = {
  '\u20AC': 0x80,
  '\u2018': 0x27,
  '\u2019': 0x27,
  '\u201C': 0x22,
  '\u201D': 0x22,
  '\u2013': 0x96,
  '\u2014': 0x97,
  '\u2026': 0x85,
  '\u2022': 0x95,
  '\u0152': 0x8c,
  '\u0153': 0x9c,
  '\u00A0': 0x20,
};

function toWinAnsiLiteralBytes(input: string): number[] {
  const bytes: number[] = [0x28]; // '('
  const normalized = input.replace(/\r?\n/g, ' ');
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const code = ch.charCodeAt(0);
    let b: number;
    if (WINANSI_MAP[ch] !== undefined) {
      b = WINANSI_MAP[ch];
    } else if (code >= 0x20 && code <= 0xff) {
      b = code;
    } else {
      b = 0x3f; // '?'
    }
    if (b === 0x28 || b === 0x29 || b === 0x5c) {
      bytes.push(0x5c, b);
    } else {
      bytes.push(b);
    }
  }
  bytes.push(0x29); // ')'
  return bytes;
}

function truncateLabel(value: string, maxChars: number): string {
  const clean = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, Math.max(1, maxChars - 3))}...`;
}

export function buildLikesReportPdfBytes(params: ExportLikesPdfParams): Uint8Array {
  const pageWidth = 842; // A4 Landscape
  const pageHeight = 595;
  const marginX = 34;
  const contentWidth = pageWidth - marginX * 2; // 774

  const totalLikes = params.totals?.total ?? params.likes.length;
  const memberLikes =
    params.totals?.members ?? params.likes.filter((l) => l.userType === 'member').length;
  const visitorLikes =
    params.totals?.visitors ?? params.likes.filter((l) => l.userType === 'visitor').length;

  const perBranch: LikesPdfBranchSummary[] =
    params.perBranch && params.perBranch.length > 0
      ? params.perBranch
      : PMB_BRANCHES.map((b) => {
          const branchLikes = params.likes.filter((l) => l.branchId === b.id);
          return {
            id: b.id,
            name: b.name,
            total: branchLikes.length,
            members: branchLikes.filter((l) => l.userType === 'member').length,
            visitors: branchLikes.filter((l) => l.userType === 'visitor').length,
            announcements: branchLikes.filter((l) => l.targetType === 'announcement').length,
            publications: branchLikes.filter((l) => l.targetType === 'publication').length,
            situations: branchLikes.filter((l) => l.targetType === 'situation').length,
          };
        });

  const maxBranchTotal = Math.max(1, ...perBranch.map((b) => b.total));
  const generatedLabel = new Date().toLocaleString('fr-FR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });

  type StreamChunk = string | { literal: string };
  const pages: StreamChunk[][] = [];
  let current: StreamChunk[] = [];

  const pushRaw = (cmd: string) => {
    current.push(cmd);
  };
  const drawText = (
    text: string,
    x: number,
    y: number,
    size: number,
    font: 'F1' | 'F2' = 'F1',
    rgb: [number, number, number] = [0.1, 0.1, 0.12]
  ) => {
    pushRaw(`BT /${font} ${size} Tf ${rgb[0]} ${rgb[1]} ${rgb[2]} rg 1 0 0 1 ${x} ${y} Tm `);
    current.push({ literal: text });
    pushRaw(' Tj ET\n');
  };
  const drawRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    fillRgb?: [number, number, number],
    strokeRgb?: [number, number, number]
  ) => {
    if (fillRgb) pushRaw(`${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg `);
    if (strokeRgb) pushRaw(`${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG 0.6 w `);
    pushRaw(`${x} ${y} ${w} ${h} re ${fillRgb && strokeRgb ? 'B' : fillRgb ? 'f' : 'S'}\n`);
  };

  const drawLogHeader = (yTop: number) => {
    drawRect(marginX, yTop - 20, contentWidth, 20, [0.11, 0.11, 0.13]);
    drawText('Type', marginX + 8, yTop - 13, 8.5, 'F2', [0.96, 0.62, 0.04]);
    drawText('Titre du contenu', marginX + 96, yTop - 13, 8.5, 'F2', [1, 1, 1]);
    drawText('Branche', marginX + 332, yTop - 13, 8.5, 'F2', [1, 1, 1]);
    drawText('Statut utilisateur', marginX + 432, yTop - 13, 8.5, 'F2', [1, 1, 1]);
    drawText('Profil / Identifiant', marginX + 556, yTop - 13, 8.5, 'F2', [1, 1, 1]);
    drawText('Horodatage', marginX + 688, yTop - 13, 8.5, 'F2', [1, 1, 1]);
    return yTop - 20;
  };

  const startContinuationPage = () => {
    pages.push(current);
    current = [];
    drawRect(marginX, pageHeight - 54, contentWidth, 28, [0.08, 0.08, 0.09]);
    drawRect(marginX, pageHeight - 54, 4, 28, [0.96, 0.62, 0.04]);
    drawText(
      'PMB GROUP SARL - Suivi des Likes & Interactions (suite)',
      marginX + 12,
      pageHeight - 43,
      10.5,
      'F2',
      [1, 1, 1]
    );
    drawText(`Exporte le ${generatedLabel}`, marginX + 620, pageHeight - 43, 8.5, 'F1', [
      0.8,
      0.8,
      0.84,
    ]);
    return drawLogHeader(pageHeight - 66);
  };

  // Page 1 Header Banner
  drawRect(marginX, pageHeight - 84, contentWidth, 56, [0.08, 0.08, 0.09]);
  drawRect(marginX, pageHeight - 84, 5, 56, [0.96, 0.62, 0.04]);
  drawText(
    'PMB GROUP SARL - RAPPORT SUIVI DES LIKES & INTERACTIONS',
    marginX + 16,
    pageHeight - 50,
    13,
    'F2',
    [1, 1, 1]
  );
  drawText(
    `Kinshasa, RDC · RCCM/24-A-04653 P-Id · Nat/01-G4701-N52717A · Genere le ${generatedLabel}`,
    marginX + 16,
    pageHeight - 68,
    8.5,
    'F1',
    [0.82, 0.82, 0.85]
  );
  if (params.filterSummary) {
    drawText(
      truncateLabel(`Filtres : ${params.filterSummary}`, 64),
      marginX + 490,
      pageHeight - 68,
      8,
      'F1',
      [0.96, 0.62, 0.04]
    );
  }

  // KPI Cards
  const kpiY = pageHeight - 142;
  const kpiW = (contentWidth - 24) / 4;
  const kpis: { label: string; value: string; accent: [number, number, number] }[] = [
    { label: 'Total Likes enregistres', value: String(totalLikes), accent: [0.9, 0.25, 0.38] },
    { label: 'Likes Membres connectes', value: String(memberLikes), accent: [0.06, 0.72, 0.5] },
    { label: 'Likes Non-membres / Visiteurs', value: String(visitorLikes), accent: [0.13, 0.62, 0.85] },
    { label: 'Lignes exportees (filtre)', value: String(params.likes.length), accent: [0.96, 0.62, 0.04] },
  ];
  kpis.forEach((k, idx) => {
    const kx = marginX + idx * (kpiW + 8);
    drawRect(kx, kpiY, kpiW, 46, [0.97, 0.97, 0.98], [0.85, 0.86, 0.88]);
    drawRect(kx, kpiY + 43, kpiW, 3, k.accent);
    drawText(k.label, kx + 10, kpiY + 29, 8, 'F1', [0.35, 0.36, 0.4]);
    drawText(k.value, kx + 10, kpiY + 11, 14, 'F2', [0.1, 0.1, 0.12]);
  });

  // Per-branch summary table
  let cursorY = kpiY - 18;
  drawText(
    'Synthese des interactions par branche (1 a 6)',
    marginX,
    cursorY,
    10,
    'F2',
    [0.1, 0.1, 0.12]
  );
  cursorY -= 10;

  drawRect(marginX, cursorY - 18, contentWidth, 18, [0.15, 0.16, 0.18]);
  drawText('Branche', marginX + 8, cursorY - 12, 8, 'F2', [1, 1, 1]);
  drawText('Total', marginX + 165, cursorY - 12, 8, 'F2', [1, 1, 1]);
  drawText('Membres', marginX + 225, cursorY - 12, 8, 'F2', [1, 1, 1]);
  drawText('Visiteurs', marginX + 295, cursorY - 12, 8, 'F2', [1, 1, 1]);
  drawText('Annonces', marginX + 365, cursorY - 12, 8, 'F2', [1, 1, 1]);
  drawText('Publications', marginX + 435, cursorY - 12, 8, 'F2', [1, 1, 1]);
  drawText('Situations', marginX + 515, cursorY - 12, 8, 'F2', [1, 1, 1]);
  drawText('Volume relatif', marginX + 595, cursorY - 12, 8, 'F2', [1, 1, 1]);
  cursorY -= 18;

  perBranch.forEach((b, idx) => {
    const rowH = 17;
    const bg: [number, number, number] = idx % 2 === 0 ? [1, 1, 1] : [0.96, 0.97, 0.98];
    drawRect(marginX, cursorY - rowH, contentWidth, rowH, bg, [0.9, 0.91, 0.93]);
    drawText(truncateLabel(b.name, 26), marginX + 8, cursorY - 12, 8.5, 'F2', [0.1, 0.1, 0.12]);
    drawText(String(b.total), marginX + 165, cursorY - 12, 8.5, 'F2', [0.85, 0.18, 0.34]);
    drawText(String(b.members), marginX + 225, cursorY - 12, 8.5, 'F1', [0.05, 0.55, 0.38]);
    drawText(String(b.visitors), marginX + 295, cursorY - 12, 8.5, 'F1', [0.08, 0.48, 0.72]);
    drawText(String(b.announcements ?? 0), marginX + 365, cursorY - 12, 8.5, 'F1', [0.25, 0.25, 0.28]);
    drawText(String(b.publications ?? 0), marginX + 435, cursorY - 12, 8.5, 'F1', [0.25, 0.25, 0.28]);
    drawText(String(b.situations ?? 0), marginX + 515, cursorY - 12, 8.5, 'F1', [0.25, 0.25, 0.28]);

    // Mini horizontal bar inside PDF
    const barTrackX = marginX + 595;
    const barTrackW = 155;
    drawRect(barTrackX, cursorY - 11.5, barTrackW, 6, [0.9, 0.91, 0.93]);
    if (b.total > 0) {
      const fillW = Math.max(4, (b.total / maxBranchTotal) * barTrackW);
      drawRect(barTrackX, cursorY - 11.5, fillW, 6, [0.13, 0.62, 0.85]);
    }
    cursorY -= rowH;
  });

  // Interaction Log Table
  cursorY -= 18;
  drawText(
    `Journal detaille des interactions (${params.likes.length})`,
    marginX,
    cursorY,
    10,
    'F2',
    [0.1, 0.1, 0.12]
  );
  cursorY -= 8;
  cursorY = drawLogHeader(cursorY);

  if (params.likes.length === 0) {
    drawRect(marginX, cursorY - 24, contentWidth, 24, [0.98, 0.98, 0.99], [0.88, 0.88, 0.9]);
    drawText(
      'Aucune interaction Like enregistree pour les filtres actuels.',
      marginX + 12,
      cursorY - 15,
      8.5,
      'F1',
      [0.45, 0.45, 0.5]
    );
  } else {
    params.likes.forEach((l, idx) => {
      if (cursorY - 17 < 42) {
        cursorY = startContinuationPage();
      }
      const rowH = 17;
      const bg: [number, number, number] = idx % 2 === 0 ? [1, 1, 1] : [0.96, 0.97, 0.98];
      drawRect(marginX, cursorY - rowH, contentWidth, rowH, bg, [0.9, 0.91, 0.93]);

      const typeLabel =
        l.targetType === 'announcement'
          ? 'Annonce'
          : l.targetType === 'publication'
            ? 'Publication'
            : l.targetType === 'live'
              ? 'Live / Direct'
              : l.targetType === 'm3u'
                ? 'Streaming M3U'
                : 'Situation';
      const userStatusLabel =
        l.userType === 'member'
          ? 'Membre'
          : l.userType === 'admin'
            ? 'Administrateur'
            : 'Non-membre / Visiteur';

      drawText(typeLabel, marginX + 8, cursorY - 12, 8, 'F2', [0.72, 0.45, 0.02]);
      drawText(truncateLabel(l.targetTitle, 44), marginX + 96, cursorY - 12, 8, 'F1', [0.1, 0.1, 0.12]);
      drawText(truncateLabel(l.branchName, 18), marginX + 332, cursorY - 12, 8, 'F1', [0.22, 0.24, 0.28]);
      drawText(
        userStatusLabel,
        marginX + 432,
        cursorY - 12,
        8,
        'F2',
        l.userType === 'member'
          ? [0.05, 0.55, 0.38]
          : l.userType === 'admin'
            ? [0.58, 0.24, 0.72]
            : [0.08, 0.48, 0.72]
      );
      drawText(
        truncateLabel(l.userIdentifier, 23),
        marginX + 556,
        cursorY - 12,
        8,
        'F1',
        [0.22, 0.24, 0.28]
      );
      drawText(
        truncateLabel(l.createdAtLabel, 18),
        marginX + 688,
        cursorY - 12,
        8,
        'F1',
        [0.38, 0.4, 0.44]
      );
      cursorY -= rowH;
    });
  }

  pages.push(current);

  // Add page footer to each page
  const totalPages = pages.length;
  pages.forEach((p, idx) => {
    const prev = current;
    current = p;
    drawText(
      'PMB GROUP SARL - Export Administrateur Suivi des Likes & Engagement',
      marginX,
      20,
      7.5,
      'F1',
      [0.45, 0.46, 0.5]
    );
    drawText(`Page ${idx + 1} / ${totalPages}`, marginX + contentWidth - 48, 20, 7.5, 'F2', [
      0.35,
      0.36,
      0.4,
    ]);
    current = prev;
  });

  // Assemble PDF 1.4 objects with exact byte offsets
  const encoder = new TextEncoder();
  const encodeAscii = (s: string): number[] => Array.from(encoder.encode(s));

  const streamToBytes = (chunks: StreamChunk[]): number[] => {
    const out: number[] = [];
    for (const chunk of chunks) {
      if (typeof chunk === 'string') {
        const bytes = encodeAscii(chunk);
        for (let i = 0; i < bytes.length; i++) out.push(bytes[i]);
      } else {
        const lit = toWinAnsiLiteralBytes(chunk.literal);
        for (let i = 0; i < lit.length; i++) out.push(lit[i]);
      }
    }
    return out;
  };

  // Objects:
  // 1: Catalog
  // 2: Pages
  // 3: Font F1 Helvetica WinAnsi
  // 4: Font F2 Helvetica-Bold WinAnsi
  // 5..(5 + N*2 - 1): Page + Content pairs
  const objectsBytes: number[][] = [];
  const pageObjIds: number[] = [];
  const firstPageObjId = 5;
  for (let i = 0; i < pages.length; i++) {
    pageObjIds.push(firstPageObjId + i * 2);
  }

  objectsBytes[1] = encodeAscii('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objectsBytes[2] = encodeAscii(
    `2 0 obj\n<< /Type /Pages /Count ${pages.length} /Kids [${pageObjIds
      .map((id) => `${id} 0 R`)
      .join(' ')}] >>\nendobj\n`
  );
  objectsBytes[3] = encodeAscii(
    '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n'
  );
  objectsBytes[4] = encodeAscii(
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n'
  );

  for (let i = 0; i < pages.length; i++) {
    const pageId = firstPageObjId + i * 2;
    const contentId = pageId + 1;
    const contentBytes = streamToBytes(pages[i]);
    objectsBytes[pageId] = encodeAscii(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
    const header = encodeAscii(
      `${contentId} 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`
    );
    const footer = encodeAscii('\nendstream\nendobj\n');
    objectsBytes[contentId] = [...header, ...contentBytes, ...footer];
  }

  const pdfBytes: number[] = [
    ...encodeAscii('%PDF-1.4\n'),
    0x25,
    0xe2,
    0xe3,
    0xcf,
    0xd3,
    0x0a,
  ];
  const offsets: number[] = [0];
  const totalObjs = objectsBytes.length - 1;

  for (let id = 1; id <= totalObjs; id++) {
    offsets[id] = pdfBytes.length;
    const obj = objectsBytes[id];
    for (let i = 0; i < obj.length; i++) pdfBytes.push(obj[i]);
  }

  const xrefOffset = pdfBytes.length;
  const xrefLines = [`xref\n0 ${totalObjs + 1}\n0000000000 65535 f \n`];
  for (let id = 1; id <= totalObjs; id++) {
    xrefLines.push(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  }
  xrefLines.push(
    `trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );
  const tailBytes = encodeAscii(xrefLines.join(''));
  for (let i = 0; i < tailBytes.length; i++) pdfBytes.push(tailBytes[i]);

  return new Uint8Array(pdfBytes);
}

export function exportLikesAsPdf(params: ExportLikesPdfParams): void {
  const bytes = buildLikesReportPdfBytes(params);
  const stamp = new Date().toISOString().slice(0, 10);
  triggerBinaryDownload(`pmb-likes-engagement-${stamp}.pdf`, bytes, 'application/pdf');
}

