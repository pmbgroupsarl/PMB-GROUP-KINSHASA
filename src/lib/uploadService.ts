export type UploadMediaKind = 'image' | 'video';

export interface UploadResult {
  ok: boolean;
  url?: string;
  storageType?: 'server' | 'local';
  branchFolder?: string;
  warning?: string;
  error?: string;
}

const BRANCH_FOLDER_MAP: Record<string, string> = {
  'pmb-shop': 'pmb-shop',
  'pmb-store': 'pmb-store',
  'pmb-transport': 'pmb-transport',
  'pmb-immobilier': 'pmb-immo',
  'pmb-immo': 'pmb-immo',
  'pmb-event': 'pmb-events',
  'pmb-events': 'pmb-events',
  'pmb-fondation': 'pmb-fondation',
  group: 'group',
};

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
const MAX_LOCAL_VIDEO_BYTES = 2 * 1024 * 1024;

export function getBranchUploadFolder(branchId: string): string {
  return BRANCH_FOLDER_MAP[branchId] || 'group';
}

export function sanitizeMediaUrl(rawUrl: string): string | null {
  const clean = rawUrl.trim();
  if (!clean) return null;

  if (clean.startsWith('/') && !clean.startsWith('//')) {
    return clean;
  }

  if (
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(clean) ||
    /^data:video\/(mp4|webm);base64,[A-Za-z0-9+/=]+$/i.test(clean)
  ) {
    return clean;
  }

  if (clean.startsWith('blob:')) {
    return clean;
  }

  try {
    const parsed = new URL(clean);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }

  return null;
}

export function resolveUploadEndpoint(): string {
  const customUploadUrl = (import.meta.env.VITE_UPLOAD_API_URL || '').trim();
  if (customUploadUrl) return customUploadUrl;

  const apiBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (apiBase) return `${apiBase}/api/upload`;

  return '/api/upload';
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Lecture du fichier impossible.'));
      }
    };
    reader.onerror = () => reject(new Error('Erreur de lecture du fichier.'));
    reader.readAsDataURL(file);
  });
}

async function compressImageForLocalStorage(file: File): Promise<string> {
  const dataUrl = await readFileAsDataUrl(file);
  if (file.size <= 160 * 1024) {
    return dataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 960;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      const compressed = canvas.toDataURL('image/jpeg', 0.74);
      resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export async function uploadBranchMediaFile(
  file: File,
  branchId: string,
  kind: UploadMediaKind
): Promise<UploadResult> {
  const branchFolder = getBranchUploadFolder(branchId);

  if (kind === 'image') {
    const validImgTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const validImgExt = /\.(jpe?g|png|webp|gif)$/i.test(file.name);
    if (!validImgTypes.includes(file.type) && !validImgExt) {
      return { ok: false, error: 'Format image non supporté (JPG, PNG, WEBP ou GIF uniquement).' };
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return { ok: false, error: 'Image trop volumineuse (maximum 8 Mo).' };
    }
  } else {
    const validVidTypes = ['video/mp4', 'video/webm'];
    const validVidExt = /\.(mp4|webm)$/i.test(file.name);
    if (!validVidTypes.includes(file.type) && !validVidExt) {
      return { ok: false, error: 'Format vidéo non supporté (.mp4 ou .webm uniquement).' };
    }
    if (file.size > MAX_VIDEO_BYTES) {
      return { ok: false, error: 'Vidéo trop volumineuse (maximum 25 Mo).' };
    }
  }

  const endpoint = resolveUploadEndpoint();

  try {
    let response: Response;
    if (/\.php(\?.*)?$/i.test(endpoint)) {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('branchId', branchId);
      formData.append('branchFolder', branchFolder);
      formData.append('mediaType', kind);
      response = await fetch(endpoint, {
        method: 'POST',
        body: formData,
      });
    } else {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': file.type || (kind === 'image' ? 'image/jpeg' : 'video/mp4'),
          'X-Branch-Id': branchFolder,
          'X-Media-Kind': kind,
          'X-File-Name': encodeURIComponent(file.name),
        },
        body: file,
      });
    }

    if (response.ok) {
      const data = (await response.json()) as {
        url?: string;
        branchFolder?: string;
        error?: string;
      };
      const safeUrl = data.url ? sanitizeMediaUrl(data.url) : null;
      if (safeUrl) {
        return {
          ok: true,
          url: safeUrl,
          storageType: 'server',
          branchFolder: data.branchFolder || branchFolder,
        };
      }
    } else if (
      response.status === 400 ||
      response.status === 413 ||
      response.status === 415
    ) {
      let serverError = 'Fichier refusé par le serveur.';
      try {
        const errData = (await response.json()) as { error?: string };
        if (errData?.error) serverError = errData.error;
      } catch {
        // Ignorer JSON invalide
      }
      return { ok: false, error: serverError };
    }
  } catch {
    // Repli local sécurisé si serveur/PHP indisponible
  }

  // Fallback local sécurisé
  try {
    if (kind === 'image') {
      const compactDataUrl = await compressImageForLocalStorage(file);
      return {
        ok: true,
        url: compactDataUrl,
        storageType: 'local',
        branchFolder,
        warning:
          'Serveur d’upload indisponible : image optimisée et sauvegardée localement dans le navigateur.',
      };
    }

    if (file.size <= MAX_LOCAL_VIDEO_BYTES) {
      const videoDataUrl = await readFileAsDataUrl(file);
      return {
        ok: true,
        url: videoDataUrl,
        storageType: 'local',
        branchFolder,
        warning:
          'Serveur d’upload indisponible : vidéo légère enregistrée localement.',
      };
    }

    const blobUrl = URL.createObjectURL(file);
    return {
      ok: true,
      url: blobUrl,
      storageType: 'local',
      branchFolder,
      warning:
        'Vidéo > 2 Mo en mode repli navigateur : aperçu actif pour cette session. Pour une persistance permanente, utilisez le serveur Node/Hostinger upload.php ou un lien MP4 externe.',
    };
  } catch {
    return {
      ok: false,
      error: 'Impossible de traiter le fichier sélectionné.',
    };
  }
}
