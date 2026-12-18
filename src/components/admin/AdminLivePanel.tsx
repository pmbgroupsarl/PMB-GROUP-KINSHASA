import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  Heart,
  Link2,
  Play,
  Plus,
  Power,
  Radio,
  RotateCcw,
  Trash2,
  Tv,
} from 'lucide-react';
import { usePmbStore } from '../../lib/pmbStore';
import { normalizeBranchId, resolveStrictBranchName } from '../../services/cmsService';
import { STRICT_BRANCH_DEFINITIONS, StrictBranchId } from '../../types/cms';
import {
  BranchSocialPages,
  LIVE_PLATFORM_LABELS,
  LIVE_STATUS_LABELS,
  LivePlatform,
  LiveStatus,
  LiveStreamItem,
  SocialPageScope,
  validateDirectStreamUrl,
  validateLiveSocialUrl,
} from '../../types/live';

interface AdminLivePanelProps {
  onNotify: (message: string) => void;
}

const PLATFORM_BADGE_MAP: Record<LivePlatform, string> = {
  youtube: 'bg-red-600/20 text-red-300 border-red-500/40',
  facebook: 'bg-blue-600/20 text-blue-300 border-blue-500/40',
  instagram: 'bg-fuchsia-600/20 text-fuchsia-300 border-fuchsia-500/40',
  tiktok: 'bg-zinc-800 text-zinc-200 border-white/20',
};

const STATUS_BADGE_MAP: Record<LiveStatus, string> = {
  live: 'bg-rose-600 text-white border-rose-500',
  scheduled: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  replay: 'bg-[#229ED9]/20 text-[#60C6F7] border-[#229ED9]/40',
  ended: 'bg-zinc-700/40 text-zinc-300 border-zinc-600',
};

export function AdminLivePanel({ onNotify }: AdminLivePanelProps) {
  const {
    cms,
    addLiveStream,
    updateLiveStream,
    deleteLiveStream,
    toggleLiveStreamEnabled,
    setLiveStreamStatus,
    saveBranchSocialPages,
    getLikesSummary,
  } = usePmbStore();

  // Formulaire Live / Direct
  const [editingLiveId, setEditingLiveId] = useState<string | null>(null);
  const [branchId, setBranchId] = useState<StrictBranchId | ''>('');
  const [platform, setPlatform] = useState<LivePlatform>('youtube');
  const [status, setStatus] = useState<LiveStatus>('live');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [directStreamUrl, setDirectStreamUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  // Filtres de la liste des lives
  const [filterBranch, setFilterBranch] = useState<'all' | StrictBranchId>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | LiveStatus>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Pages officielles permanentes par branche ou Groupe
  const [socialScope, setSocialScope] = useState<SocialPageScope>('pmb-event');
  const [socialYoutube, setSocialYoutube] = useState('');
  const [socialFacebook, setSocialFacebook] = useState('');
  const [socialInstagram, setSocialInstagram] = useState('');
  const [socialTiktok, setSocialTiktok] = useState('');
  const [socialError, setSocialError] = useState<string | null>(null);

  useEffect(() => {
    const existing = cms.socialPages?.[socialScope];
    setSocialYoutube(existing?.youtube || '');
    setSocialFacebook(existing?.facebook || '');
    setSocialInstagram(existing?.instagram || '');
    setSocialTiktok(existing?.tiktok || '');
    setSocialError(null);
  }, [socialScope, cms.socialPages]);

  const liveStreams = cms.liveStreams || [];

  const kpis = useMemo(() => {
    const activeLives = liveStreams.filter((l) => l.enabled && l.status === 'live').length;
    const replays = liveStreams.filter((l) => l.enabled && l.status === 'replay').length;
    const totalClicks = liveStreams.reduce((sum, l) => sum + (l.watchClicks || 0), 0);
    return {
      total: liveStreams.length,
      activeLives,
      replays,
      totalClicks,
    };
  }, [liveStreams]);

  const filteredLives = useMemo(
    () =>
      liveStreams.filter((l) => {
        if (filterBranch !== 'all' && normalizeBranchId(l.branchId) !== filterBranch) {
          return false;
        }
        if (filterStatus !== 'all' && l.status !== filterStatus) {
          return false;
        }
        return true;
      }),
    [liveStreams, filterBranch, filterStatus]
  );

  const liveUrlPreviewValidation = useMemo(() => {
    if (!url.trim()) return null;
    return validateLiveSocialUrl(url, platform);
  }, [url, platform]);

  const directStreamPreviewValidation = useMemo(() => {
    if (!directStreamUrl.trim()) return null;
    return validateDirectStreamUrl(directStreamUrl);
  }, [directStreamUrl]);

  const resetForm = () => {
    setEditingLiveId(null);
    setBranchId('');
    setPlatform('youtube');
    setStatus('live');
    setTitle('');
    setDescription('');
    setUrl('');
    setDirectStreamUrl('');
    setThumbnailUrl('');
    setEnabled(true);
    setFormError(null);
  };

  const handleEditLive = (item: LiveStreamItem) => {
    setEditingLiveId(item.id);
    setBranchId(normalizeBranchId(item.branchId));
    setPlatform(item.platform);
    setStatus(item.status);
    setTitle(item.title);
    setDescription(item.description || '');
    setUrl(item.url);
    setDirectStreamUrl(item.directStreamUrl || '');
    setThumbnailUrl(item.thumbnailUrl || '');
    setEnabled(item.enabled);
    setFormError(null);
  };

  const handleSaveLive = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!branchId) {
      setFormError('Veuillez sélectionner une branche cible.');
      return;
    }

    const urlCheck = validateLiveSocialUrl(url, platform);
    if (!urlCheck.valid || !urlCheck.normalizedUrl) {
      setFormError(urlCheck.error || 'Lien officiel invalide.');
      return;
    }

    const directCheck = validateDirectStreamUrl(directStreamUrl);
    if (!directCheck.valid) {
      setFormError(directCheck.error || 'Lien de flux direct invalide.');
      return;
    }

    const cleanThumb = thumbnailUrl.trim();
    if (cleanThumb && !cleanThumb.startsWith('https://')) {
      setFormError('L’URL de la miniature optionnelle doit commencer par https://.');
      return;
    }

    if (!title.trim()) {
      setFormError('Veuillez saisir un titre pour ce direct.');
      return;
    }

    const strictBranch = normalizeBranchId(branchId);
    const strictName = resolveStrictBranchName(strictBranch);

    if (editingLiveId) {
      const existing = liveStreams.find((l) => l.id === editingLiveId);
      const res = updateLiveStream({
        id: editingLiveId,
        branchId: strictBranch,
        branchName: strictName,
        platform,
        title: title.trim(),
        description: description.trim() || undefined,
        url: urlCheck.normalizedUrl,
        status,
        enabled,
        createdAt: existing?.createdAt || new Date().toISOString(),
        watchClicks: existing?.watchClicks || 0,
        thumbnailUrl: cleanThumb || undefined,
        directStreamUrl: directCheck.normalizedUrl,
      });
      if (!res.ok) {
        setFormError(res.error || 'Impossible de mettre à jour ce live.');
        return;
      }
      onNotify(`Direct « ${title.trim()} » mis à jour pour ${strictName}.`);
    } else {
      const res = addLiveStream({
        branchId: strictBranch,
        platform,
        title: title.trim(),
        description: description.trim() || undefined,
        url: urlCheck.normalizedUrl,
        status,
        enabled,
        thumbnailUrl: cleanThumb || undefined,
        directStreamUrl: directCheck.normalizedUrl,
      });
      if (!res.ok) {
        setFormError(res.error || 'Impossible d’ajouter ce live.');
        return;
      }
      onNotify(`Direct publié exclusivement sur la branche ${strictName}.`);
    }

    resetForm();
  };

  const handleSaveSocialPages = (e: FormEvent) => {
    e.preventDefault();
    setSocialError(null);

    const payload: BranchSocialPages = {
      youtube: socialYoutube.trim() || undefined,
      facebook: socialFacebook.trim() || undefined,
      instagram: socialInstagram.trim() || undefined,
      tiktok: socialTiktok.trim() || undefined,
    };

    const res = saveBranchSocialPages(socialScope, payload);
    if (!res.ok) {
      setSocialError(res.error || 'Erreur de validation sur un des liens sociaux.');
      return;
    }

    const scopeLabel =
      socialScope === 'group' ? 'Portail Groupe (par défaut)' : resolveStrictBranchName(socialScope);
    onNotify(`Liens officiels des réseaux sociaux enregistrés pour ${scopeLabel}.`);
  };

  return (
    <div className="no-print space-y-6">
      {/* KPI Synthèse Live & Directs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-[#121212] border border-white/10 p-4">
          <p className="text-xs text-zinc-400">Lives configurés</p>
          <p className="text-2xl font-bold font-mono-tabular text-white mt-1">{kpis.total}</p>
        </div>
        <div className="rounded-xl bg-[#121212] border border-rose-500/35 p-4">
          <p className="text-xs text-rose-300 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Actuellement EN DIRECT</span>
          </p>
          <p className="text-2xl font-bold font-mono-tabular text-white mt-1">
            {kpis.activeLives}
          </p>
        </div>
        <div className="rounded-xl bg-[#121212] border border-[#229ED9]/35 p-4">
          <p className="text-xs text-[#60C6F7]">Rediffusions (Replay)</p>
          <p className="text-2xl font-bold font-mono-tabular text-white mt-1">{kpis.replays}</p>
        </div>
        <div className="rounded-xl bg-[#121212] border border-emerald-500/35 p-4">
          <p className="text-xs text-emerald-300 flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clics « Regarder »</span>
          </p>
          <p className="text-2xl font-bold font-mono-tabular text-white mt-1">{kpis.totalClicks}</p>
        </div>
      </div>

      {/* Formulaire Ajouter / Modifier un Direct (Isolation stricte par branche) */}
      <form
        onSubmit={handleSaveLive}
        noValidate
        className="rounded-xl bg-[#121212] border border-white/10 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
          <div>
            <p className="text-sm font-bold text-white flex items-center gap-2">
              <Radio className="w-4 h-4 text-rose-400" aria-hidden="true" />
              <span>
                {editingLiveId
                  ? 'Modifier la diffusion Live sélectionnée'
                  : 'Diffuser un Live / Direct sur une branche'}
              </span>
            </p>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Isolation stricte : chaque live s’affiche uniquement dans l’espace « Actus &amp;
              Publications » de sa branche cible (jamais sur l’accueil général).
            </p>
          </div>
          {editingLiveId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-zinc-300 hover:text-white underline cursor-pointer"
            >
              Annuler la modification
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="adm-live-branch"
              className="block text-[11px] font-semibold text-zinc-200 mb-1"
            >
              Branche cible * (obligatoire)
            </label>
            <select
              id="adm-live-branch"
              required
              value={branchId}
              onChange={(e) => setBranchId(e.target.value as StrictBranchId | '')}
              className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
            >
              <option value="">-- Sélectionner une branche --</option>
              {STRICT_BRANCH_DEFINITIONS.map((def) => (
                <option key={def.id} value={def.id}>
                  {def.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="adm-live-platform"
              className="block text-[11px] font-semibold text-zinc-200 mb-1"
            >
              Plateforme sociale *
            </label>
            <select
              id="adm-live-platform"
              value={platform}
              onChange={(e) => setPlatform(e.target.value as LivePlatform)}
              className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
            >
              <option value="youtube">YouTube (lecteur intégré)</option>
              <option value="facebook">Facebook Live (lecteur intégré)</option>
              <option value="instagram">Instagram Live (carte directe)</option>
              <option value="tiktok">TikTok Live (lecteur intégré sur page)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="adm-live-status"
              className="block text-[11px] font-semibold text-zinc-200 mb-1"
            >
              Statut de diffusion *
            </label>
            <select
              id="adm-live-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as LiveStatus)}
              className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
            >
              <option value="live">En direct (Live)</option>
              <option value="scheduled">Programmé / Bientôt</option>
              <option value="replay">Rediffusion (Replay)</option>
              <option value="ended">Terminé (masqué côté public)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="adm-live-title"
              className="block text-[11px] font-semibold text-zinc-200 mb-1"
            >
              Titre du live *
            </label>
            <input
              id="adm-live-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. : Visite chantier Villa Ngaliema en direct"
              className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white placeholder:text-zinc-500"
            />
          </div>

          <div>
            <label
              htmlFor="adm-live-url"
              className="block text-[11px] font-semibold text-zinc-200 mb-1"
            >
              Lien officiel HTTPS * ({LIVE_PLATFORM_LABELS[platform]})
            </label>
            <input
              id="adm-live-url"
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={
                platform === 'youtube'
                  ? 'https://www.youtube.com/live/...'
                  : platform === 'facebook'
                    ? 'https://www.facebook.com/.../videos/...'
                    : platform === 'instagram'
                      ? 'https://www.instagram.com/...'
                      : 'https://www.tiktok.com/@.../live'
              }
              className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white placeholder:text-zinc-500 font-mono-tabular"
            />
            {liveUrlPreviewValidation && !liveUrlPreviewValidation.valid && (
              <p className="text-[11px] text-rose-400 mt-1">{liveUrlPreviewValidation.error}</p>
            )}
            {liveUrlPreviewValidation && liveUrlPreviewValidation.valid && (
              <p className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Domaine officiel {LIVE_PLATFORM_LABELS[platform]} vérifié (HTTPS).</span>
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="adm-live-desc"
              className="block text-[11px] font-semibold text-zinc-200 mb-1"
            >
              Courte description (optionnel)
            </label>
            <input
              id="adm-live-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Précisez le lieu à Kinshasa, l’objet ou les intervenants..."
              className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white placeholder:text-zinc-500"
            />
          </div>

          <div>
            <label
              htmlFor="adm-live-thumb"
              className="block text-[11px] font-semibold text-zinc-200 mb-1"
            >
              Image miniature HTTPS (optionnel — recommandé Instagram / TikTok)
            </label>
            <input
              id="adm-live-thumb"
              type="url"
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white placeholder:text-zinc-500 font-mono-tabular"
            />
          </div>
        </div>

        {/* Priorité 1 TikTok & Lecture directe : Flux HLS (.m3u8) / MP4 */}
        <div
          className={`rounded-lg border p-3.5 space-y-2 transition-colors ${
            platform === 'tiktok'
              ? 'border-[#229ED9]/45 bg-[#229ED9]/10'
              : 'border-white/10 bg-[#1c1c1e]/60'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="adm-live-direct-stream"
              className="block text-[11px] font-semibold text-zinc-100"
            >
              Lien de flux direct (HLS <span className="font-mono-tabular">.m3u8</span> / MP4) pour
              lecture intégrée (optionnel)
            </label>
            {platform === 'tiktok' && (
              <span className="px-2 py-0.5 rounded bg-[#229ED9]/20 border border-[#229ED9]/40 text-[#60C6F7] text-[10px] font-semibold">
                Recommandé pour TikTok Live
              </span>
            )}
          </div>
          <input
            id="adm-live-direct-stream"
            type="url"
            value={directStreamUrl}
            onChange={(e) => setDirectStreamUrl(e.target.value)}
            placeholder="https://.../live/stream.m3u8 ou https://.../video.mp4"
            className="w-full rounded-lg border border-white/15 bg-[#121212] px-3 py-2 text-xs text-white placeholder:text-zinc-500 font-mono-tabular"
          />
          {directStreamPreviewValidation && !directStreamPreviewValidation.valid ? (
            <p className="text-[11px] text-rose-400">{directStreamPreviewValidation.error}</p>
          ) : directStreamPreviewValidation?.normalizedUrl ? (
            <p className="text-[11px] text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>
                Flux direct {directStreamPreviewValidation.isHls ? 'HLS (.m3u8)' : 'MP4'} prêt pour
                la lecture 100 % intégrée sur le site.
              </span>
            </p>
          ) : (
            <p className="text-[11px] text-zinc-400">
              Si renseigné, le lecteur vidéo intégré (<span className="font-mono-tabular">hls.js</span>{' '}
              / HTML5) lit le direct directement sur votre page sans quitter vers TikTok. Sinon,
              l’intégration officielle TikTok (<span className="font-mono-tabular">embed.js</span> /
              iframe) est utilisée.
            </p>
          )}
        </div>

        {formError && (
          <p
            role="alert"
            className="rounded-lg bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs text-rose-300"
          >
            {formError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="rounded border-white/20"
            />
            <span>Activer l’affichage dans la branche cible</span>
          </label>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F59E0B] hover:bg-[#d98a07] text-[#121212] text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{editingLiveId ? 'Enregistrer les modifications' : 'Publier le live'}</span>
          </button>
        </div>
      </form>

      {/* Liste des Lives & Directs avec contrôles instantanés */}
      <div className="rounded-xl bg-[#121212] border border-white/10 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Tv className="w-4 h-4 text-[#229ED9]" aria-hidden="true" />
            <span>Directs &amp; Replays enregistrés ({filteredLives.length})</span>
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filtrer les lives par branche"
              value={filterBranch}
              onChange={(e) => setFilterBranch(e.target.value as 'all' | StrictBranchId)}
              className="rounded-lg border border-white/15 bg-[#1c1c1e] px-2.5 py-1.5 text-xs text-white"
            >
              <option value="all">Toutes les branches</option>
              {STRICT_BRANCH_DEFINITIONS.map((def) => (
                <option key={def.id} value={def.id}>
                  {def.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrer les lives par statut"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'all' | LiveStatus)}
              className="rounded-lg border border-white/15 bg-[#1c1c1e] px-2.5 py-1.5 text-xs text-white"
            >
              <option value="all">Tous les statuts</option>
              <option value="live">En direct</option>
              <option value="scheduled">Programmé / Bientôt</option>
              <option value="replay">Replay</option>
              <option value="ended">Terminé</option>
            </select>
          </div>
        </div>

        {filteredLives.length === 0 ? (
          <p className="rounded-lg bg-[#1c1c1e] border border-white/[0.08] p-5 text-xs text-zinc-400 text-center">
            Aucun live enregistré pour ce filtre. Utilisez le formulaire ci-dessus pour publier un
            direct dans une des 6 branches.
          </p>
        ) : (
          <div className="space-y-3">
            {filteredLives.map((live) => {
              const likeSummary = getLikesSummary('live', live.id);
              const branchLabel = resolveStrictBranchName(live.branchId);
              return (
                <div
                  key={live.id}
                  className={`rounded-xl border p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    live.enabled
                      ? 'bg-[#1c1c1e] border-white/10'
                      : 'bg-[#18181b]/70 border-white/[0.06] opacity-75'
                  }`}
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-bold ${STATUS_BADGE_MAP[live.status]}`}
                      >
                        {live.status === 'live' && (
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                        )}
                        {LIVE_STATUS_LABELS[live.status]}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded border font-semibold ${PLATFORM_BADGE_MAP[live.platform]}`}
                      >
                        {LIVE_PLATFORM_LABELS[live.platform]}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#262626] text-[#F59E0B] font-semibold">
                        {branchLabel}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-semibold ${
                          live.enabled
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-zinc-700/50 text-zinc-400'
                        }`}
                      >
                        {live.enabled ? 'Visible' : 'Désactivé'}
                      </span>
                      {live.directStreamUrl && (
                        <span className="px-2 py-0.5 rounded bg-[#229ED9]/20 border border-[#229ED9]/40 text-[#60C6F7] font-semibold">
                          Flux HLS/MP4 intégré
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-bold text-white truncate">{live.title}</p>
                    {live.description && (
                      <p className="text-xs text-zinc-400 line-clamp-2">{live.description}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-[11px] text-zinc-400 pt-0.5">
                      <a
                        href={live.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#60C6F7] hover:underline font-mono-tabular truncate max-w-xs"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">{live.url}</span>
                      </a>
                      <span className="inline-flex items-center gap-1 font-mono-tabular text-emerald-300">
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        {live.watchClicks || 0} clic{(live.watchClicks || 0) > 1 ? 's' : ''} Regarder
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-tabular text-rose-300">
                        <Heart className="w-3 h-3" aria-hidden="true" />
                        {likeSummary.total} J’aime
                      </span>
                    </div>
                  </div>

                  {/* Actions rapides Admin */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        toggleLiveStreamEnabled(live.id);
                        onNotify(
                          live.enabled
                            ? `Direct « ${live.title} » masqué côté visiteur.`
                            : `Direct « ${live.title} » réactivé sur ${branchLabel}.`
                        );
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                        live.enabled
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                          : 'bg-[#262626] border-white/15 text-zinc-300 hover:text-white'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{live.enabled ? 'Actif' : 'Activer'}</span>
                    </button>

                    {live.status !== 'live' && (
                      <button
                        type="button"
                        onClick={() => {
                          setLiveStreamStatus(live.id, 'live');
                          onNotify(`Statut passé en EN DIRECT pour ${branchLabel}.`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-200 text-[11px] font-semibold cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Live</span>
                      </button>
                    )}

                    {live.status !== 'replay' && (
                      <button
                        type="button"
                        onClick={() => {
                          setLiveStreamStatus(live.id, 'replay');
                          onNotify(`« ${live.title} » basculé en Rediffusion (Replay).`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#229ED9]/20 hover:bg-[#229ED9]/35 border border-[#229ED9]/40 text-[#60C6F7] text-[11px] font-semibold cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Replay</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleEditLive(live)}
                      className="p-2 rounded-lg bg-[#262626] hover:bg-[#333] text-zinc-200 cursor-pointer"
                      aria-label={`Modifier ${live.title}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {confirmDeleteId === live.id ? (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-600/20 border border-red-500/40 text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            deleteLiveStream(live.id);
                            setConfirmDeleteId(null);
                            onNotify('Direct supprimé.');
                          }}
                          className="font-bold text-red-300 hover:underline cursor-pointer"
                        >
                          Confirmer
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-zinc-300 hover:text-white cursor-pointer"
                        >
                          Non
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(live.id)}
                        className="p-2 rounded-lg bg-[#262626] hover:bg-red-600/80 text-zinc-300 hover:text-white cursor-pointer"
                        aria-label={`Supprimer ${live.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Configuration permanente des Pages Sociales Officielles par branche / groupe */}
      <form
        onSubmit={handleSaveSocialPages}
        noValidate
        className="rounded-xl bg-[#121212] border border-white/10 p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
          <div>
            <p className="text-sm font-bold text-white flex items-center gap-2">
              <Link2 className="w-4 h-4 text-[#229ED9]" aria-hidden="true" />
              <span>Pages officielles permanentes (Réseaux Sociaux)</span>
            </p>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Ces liens s’affichent dans la section Live &amp; Directs de la branche même lorsqu’aucun
              direct n’est en cours.
            </p>
          </div>

          <select
            aria-label="Portée des pages sociales"
            value={socialScope}
            onChange={(e) => setSocialScope(e.target.value as SocialPageScope)}
            className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
          >
            <option value="group">Portail Groupe (lien par défaut)</option>
            {STRICT_BRANCH_DEFINITIONS.map((def) => (
              <option key={def.id} value={def.id}>
                {def.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="adm-social-yt"
              className="block text-[11px] font-semibold text-zinc-200 mb-1"
            >
              Chaîne YouTube officielle (https://)
            </label>
            <input
              id="adm-social-yt"
              type="url"
              value={socialYoutube}
              onChange={(e) => setSocialYoutube(e.target.value)}
              placeholder="https://www.youtube.com/@pmbgroup"
              className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white placeholder:text-zinc-500 font-mono-tabular"
            />
          </div>

          <div>
            <label
              htmlFor="adm-social-fb"
              className="block text-[11px] font-semibold text-zinc-200 mb-1"
            >
              Page Facebook officielle (https://)
            </label>
            <input
              id="adm-social-fb"
              type="url"
              value={socialFacebook}
              onChange={(e) => setSocialFacebook(e.target.value)}
              placeholder="https://www.facebook.com/pmbgroupsarl"
              className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white placeholder:text-zinc-500 font-mono-tabular"
            />
          </div>

          <div>
            <label
              htmlFor="adm-social-ig"
              className="block text-[11px] font-semibold text-zinc-200 mb-1"
            >
              Compte Instagram officiel (https://)
            </label>
            <input
              id="adm-social-ig"
              type="url"
              value={socialInstagram}
              onChange={(e) => setSocialInstagram(e.target.value)}
              placeholder="https://www.instagram.com/pmbgroupsarl"
              className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white placeholder:text-zinc-500 font-mono-tabular"
            />
          </div>

          <div>
            <label
              htmlFor="adm-social-tt"
              className="block text-[11px] font-semibold text-zinc-200 mb-1"
            >
              Compte TikTok officiel (https://)
            </label>
            <input
              id="adm-social-tt"
              type="url"
              value={socialTiktok}
              onChange={(e) => setSocialTiktok(e.target.value)}
              placeholder="https://www.tiktok.com/@pmbgroupsarl"
              className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white placeholder:text-zinc-500 font-mono-tabular"
            />
          </div>
        </div>

        {socialError && (
          <p
            role="alert"
            className="rounded-lg bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs text-rose-300"
          >
            {socialError}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#229ED9] hover:bg-[#1b86b9] text-white text-xs font-bold cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>Enregistrer les pages officielles</span>
          </button>
        </div>
      </form>
    </div>
  );
}
