import type { StrictBranchId } from './cms';

export type LivePlatform = 'youtube' | 'facebook' | 'instagram' | 'tiktok';
export type LiveStatus = 'live' | 'scheduled' | 'replay' | 'ended';
export type SocialPageScope = StrictBranchId | 'group';

export interface LiveStreamItem {
  id: string;
  branchId: StrictBranchId;
  branchName: string;
  platform: LivePlatform;
  title: string;
  description?: string;
  url: string;
  status: LiveStatus;
  enabled: boolean;
  createdAt: string;
  updatedAt?: string;
  watchClicks: number;
  thumbnailUrl?: string;
  /** Flux vidéo direct optionnel (HLS .m3u8, .m3u ou .mp4) pour lecture 100 % intégrée (notamment TikTok) */
  directStreamUrl?: string;
}

export interface BranchSocialPages {
  youtube?: string;
  facebook?: string;
  instagram?: string;
  tiktok?: string;
}

export const LIVE_PLATFORM_LABELS: Record<LivePlatform, string> = {
  youtube: 'YouTube',
  facebook: 'Facebook',
  instagram: 'Instagram',
  tiktok: 'TikTok',
};

export const LIVE_STATUS_LABELS: Record<LiveStatus, string> = {
  live: 'En direct (Live)',
  scheduled: 'Programmé / Bientôt',
  replay: 'Rediffusion (Replay)',
  ended: 'Terminé',
};

const PLATFORM_DOMAINS: Record<LivePlatform, ReadonlyArray<string>> = {
  youtube: ['youtube.com', 'youtu.be'],
  facebook: ['facebook.com', 'fb.watch'],
  instagram: ['instagram.com'],
  tiktok: ['tiktok.com'],
};

function matchesAllowedDomain(hostname: string, domain: string): boolean {
  const cleanHost = hostname.toLowerCase().replace(/\.$/, '');
  return cleanHost === domain || cleanHost.endsWith(`.${domain}`);
}

export function detectPlatformFromHostname(hostname: string): LivePlatform | null {
  const clean = hostname.toLowerCase().replace(/\.$/, '');
  for (const platform of Object.keys(PLATFORM_DOMAINS) as LivePlatform[]) {
    if (PLATFORM_DOMAINS[platform].some((domain) => matchesAllowedDomain(clean, domain))) {
      return platform;
    }
  }
  return null;
}

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  detectedPlatform?: LivePlatform;
  error?: string;
}

/**
 * Valide strictement toute URL de live ou de page sociale :
 * - protocole https:// obligatoire (refuse http://, javascript:, data:, etc.)
 * - domaine strictement autorisé : youtube.com, youtu.be, facebook.com, fb.watch, instagram.com, tiktok.com
 * - cohérence optionnelle avec la plateforme sélectionnée
 */
export function validateLiveSocialUrl(
  rawUrl: string,
  expectedPlatform?: LivePlatform
): UrlValidationResult {
  const trimmed = String(rawUrl ?? '').trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Veuillez saisir un lien officiel en HTTPS.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: 'Format d’URL invalide. Exemple attendu : https://www.youtube.com/live/...',
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      error: 'Sécurité : seule une URL sécurisée commençant par https:// est autorisée.',
    };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      error: 'Sécurité : les identifiants intégrés dans l’URL ne sont pas autorisés.',
    };
  }

  const detected = detectPlatformFromHostname(parsed.hostname);
  if (!detected) {
    return {
      valid: false,
      error:
        'Domaine non autorisé. Seuls youtube.com, youtu.be, facebook.com, fb.watch, instagram.com et tiktok.com sont acceptés.',
    };
  }

  if (expectedPlatform && detected !== expectedPlatform) {
    return {
      valid: false,
      error: `Ce lien appartient à ${LIVE_PLATFORM_LABELS[detected]}, mais la plateforme sélectionnée est ${LIVE_PLATFORM_LABELS[expectedPlatform]}.`,
    };
  }

  return {
    valid: true,
    normalizedUrl: parsed.toString(),
    detectedPlatform: detected,
  };
}

export function extractYouTubeEmbedUrl(rawUrl: string): string | null {
  const check = validateLiveSocialUrl(rawUrl, 'youtube');
  if (!check.valid || !check.normalizedUrl) return null;

  try {
    const parsed = new URL(check.normalizedUrl);
    const host = parsed.hostname.toLowerCase();
    const parts = parsed.pathname.split('/').filter(Boolean);
    let videoId = '';

    if (matchesAllowedDomain(host, 'youtu.be')) {
      videoId = parts[0] || '';
    } else if (parsed.pathname === '/watch') {
      videoId = parsed.searchParams.get('v') || '';
    } else if (parts[0] === 'live' || parts[0] === 'embed' || parts[0] === 'shorts') {
      videoId = parts[1] || '';
    }

    if (!/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return null;
    }

    return `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1`;
  } catch {
    return null;
  }
}

export function extractFacebookEmbedUrl(rawUrl: string): string | null {
  const check = validateLiveSocialUrl(rawUrl, 'facebook');
  if (!check.valid || !check.normalizedUrl) return null;
  return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
    check.normalizedUrl
  )}&show_text=false&t=0`;
}

export interface DirectStreamValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  isHls?: boolean;
  error?: string;
}

export function isHlsMediaUrl(rawUrl: string): boolean {
  const lower = rawUrl.toLowerCase();
  if (lower.includes('.m3u8') || lower.includes('.m3u')) return true;
  try {
    const parsed = new URL(rawUrl);
    const p = parsed.pathname.toLowerCase();
    return p.endsWith('.m3u8') || p.endsWith('.m3u');
  } catch {
    return false;
  }
}

export function validateDirectStreamUrl(rawUrl?: string): DirectStreamValidationResult {
  const trimmed = String(rawUrl ?? '').trim();
  if (!trimmed) {
    return { valid: true, normalizedUrl: undefined, isHls: false };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: 'URL de flux direct invalide (ex. : https://.../stream.m3u8 ou .mp4).',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      valid: false,
      error: 'Le lien de flux direct doit utiliser http:// ou https://.',
    };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      error: 'Sécurité : les identifiants dans l’URL de flux direct ne sont pas autorisés.',
    };
  }

  const normalized = parsed.toString();
  return {
    valid: true,
    normalizedUrl: normalized,
    isHls: isHlsMediaUrl(normalized),
  };
}

export interface TikTokEmbedInfo {
  kind: 'video' | 'live' | 'profile';
  videoId?: string;
  username?: string;
  citeUrl: string;
  embedIframeUrl?: string;
}

/**
 * Extrait les informations d'intégration officielle TikTok (vidéo, live ou profil)
 * sans jamais rediriger l'utilisateur automatiquement vers tiktok.com.
 */
export function extractTikTokEmbedInfo(rawUrl: string): TikTokEmbedInfo | null {
  const check = validateLiveSocialUrl(rawUrl, 'tiktok');
  if (!check.valid || !check.normalizedUrl) return null;

  try {
    const parsed = new URL(check.normalizedUrl);
    const pathname = parsed.pathname;

    // 1. Format standard vidéo : /@username/video/1234567890123456789
    const userVideoMatch = pathname.match(/^\/@([^/]+)\/video\/(\d+)/i);
    if (userVideoMatch) {
      const username = userVideoMatch[1];
      const videoId = userVideoMatch[2];
      return {
        kind: 'video',
        username,
        videoId,
        citeUrl: `https://www.tiktok.com/@${username}/video/${videoId}`,
        embedIframeUrl: `https://www.tiktok.com/embed/v2/${videoId}`,
      };
    }

    // 2. Format court ou embed vidéo : /video/123456789 ou /v/123456789.html ou /embed/v2/123456789
    const directVideoMatch = pathname.match(/\/(?:video|v|embed\/v2)\/(\d+)/i);
    if (directVideoMatch) {
      const videoId = directVideoMatch[1];
      return {
        kind: 'video',
        videoId,
        citeUrl: check.normalizedUrl,
        embedIframeUrl: `https://www.tiktok.com/embed/v2/${videoId}`,
      };
    }

    // 3. Format Live : /@username/live
    const liveMatch = pathname.match(/^\/@([^/]+)\/live\/?$/i);
    if (liveMatch) {
      const username = liveMatch[1];
      return {
        kind: 'live',
        username,
        citeUrl: `https://www.tiktok.com/@${username}/live`,
      };
    }

    // 4. Format Profil : /@username
    const profileMatch = pathname.match(/^\/@([^/]+)/i);
    if (profileMatch) {
      const username = profileMatch[1];
      return {
        kind: 'profile',
        username,
        citeUrl: `https://www.tiktok.com/@${username}`,
      };
    }

    return {
      kind: 'profile',
      citeUrl: check.normalizedUrl,
    };
  } catch {
    return null;
  }
}

