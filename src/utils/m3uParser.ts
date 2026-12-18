import type { M3uStreamItem, StreamStatus } from '../types/m3u';

export type { M3uStreamItem, StreamStatus };

export const isValidStreamUrl = (raw: string): boolean => {
  try {
    const parsed = new URL(String(raw ?? '').trim());
    if (parsed.username || parsed.password) return false;
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const sanitizeOptionalLogoUrl = (raw?: string): string | undefined => {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  return isValidStreamUrl(trimmed) ? trimmed : undefined;
};

/**
 * Parse un contenu texte M3U / M3U8 et retourne la liste des flux valides
 * strictement rattachés à la branche PMB Event.
 */
export const parseM3uPlaylist = (
  content: string,
  defaultStatus: StreamStatus = 'live'
): M3uStreamItem[] => {
  const lines = String(content ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const items: M3uStreamItem[] = [];
  let pendingTitle = '';
  let pendingLogo: string | undefined;
  let pendingGroup: string | undefined;

  for (const line of lines) {
    if (line.startsWith('#EXTM3U')) {
      continue;
    }

    if (line.startsWith('#EXTINF')) {
      const logoMatch = line.match(/tvg-logo="([^"]+)"/i);
      const groupMatch = line.match(/group-title="([^"]+)"/i);

      pendingLogo = sanitizeOptionalLogoUrl(logoMatch?.[1]);
      pendingGroup = groupMatch?.[1]?.trim() || undefined;

      const commaIndex = line.lastIndexOf(',');
      pendingTitle =
        commaIndex !== -1
          ? line.slice(commaIndex + 1).trim()
          : 'Flux Direct PMB Event';
      continue;
    }

    if (line.startsWith('#')) {
      continue;
    }

    if (isValidStreamUrl(line)) {
      const normalizedUrl = new URL(line).toString();
      items.push({
        id: `m3u-${Date.now()}-${items.length}-${Math.random().toString(36).slice(2, 6)}`,
        branchId: 'pmb-event',
        title: pendingTitle || `Flux PMB Event #${items.length + 1}`,
        group: pendingGroup || 'Direct',
        logoUrl: pendingLogo,
        url: normalizedUrl,
        status: defaultStatus,
        order: items.length,
        createdAt: new Date().toISOString(),
        isActive: true,
      });

      pendingTitle = '';
      pendingLogo = undefined;
      pendingGroup = undefined;
    }
  }

  return items;
};

export const isPlaylistDocumentUrl = (rawUrl: string): boolean => {
  try {
    const parsed = new URL(rawUrl.trim());
    const pathname = parsed.pathname.toLowerCase();
    return pathname.endsWith('.m3u');
  } catch {
    return false;
  }
};
