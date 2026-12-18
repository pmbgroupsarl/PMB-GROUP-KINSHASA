import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  ExternalLink,
  FileUp,
  Heart,
  Link2,
  ListVideo,
  Plus,
  Power,
  Radio,
  RotateCcw,
  Trash2,
  Tv,
} from 'lucide-react';
import { usePmbStore } from '../../lib/pmbStore';
import { M3U_STATUS_LABELS, M3uStreamItem, StreamStatus } from '../../types/m3u';
import { isValidStreamUrl, parseM3uPlaylist } from '../../utils/m3uParser';

interface AdminM3uPanelProps {
  onNotify: (message: string) => void;
}

const STATUS_BADGE: Record<StreamStatus, string> = {
  live: 'bg-rose-600 text-white border-rose-500',
  scheduled: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  replay: 'bg-[#229ED9]/20 text-[#60C6F7] border-[#229ED9]/40',
  offline: 'bg-zinc-700/50 text-zinc-300 border-zinc-600',
};

export function AdminM3uPanel({ onNotify }: AdminM3uPanelProps) {
  const {
    cms,
    addM3uStream,
    importM3uStreams,
    updateM3uStream,
    deleteM3uStream,
    toggleM3uStreamActive,
    setM3uStreamStatus,
    reorderM3uStream,
    clearM3uStreams,
    getLikesSummary,
  } = usePmbStore();

  const streams = useMemo(
    () => [...(cms.m3uStreams || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [cms.m3uStreams]
  );

  // Formulaire ajout / modification d'un flux
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [group, setGroup] = useState('Direct');
  const [url, setUrl] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [status, setStatus] = useState<StreamStatus>('live');
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  // Import fichier / texte / lien M3U
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [rawM3uText, setRawM3uText] = useState('');
  const [importing, setImporting] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  // Confirmations inline
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Filtre Likes M3U
  const [m3uLikeUserFilter, setM3uLikeUserFilter] = useState<
    'all' | 'visitor' | 'member' | 'admin'
  >('all');

  const m3uLikes = useMemo(
    () => (cms.likes || []).filter((l) => l.targetType === 'm3u'),
    [cms.likes]
  );

  const filteredM3uLikes = useMemo(
    () =>
      m3uLikes.filter((l) =>
        m3uLikeUserFilter === 'all' ? true : l.userType === m3uLikeUserFilter
      ),
    [m3uLikes, m3uLikeUserFilter]
  );

  const kpis = useMemo(() => {
    const activeCount = streams.filter((s) => s.isActive).length;
    const liveCount = streams.filter((s) => s.isActive && s.status === 'live').length;
    return {
      total: streams.length,
      activeCount,
      liveCount,
      totalLikes: m3uLikes.length,
    };
  }, [streams, m3uLikes.length]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setGroup('Direct');
    setUrl('');
    setLogoUrl('');
    setStatus('live');
    setIsActive(true);
    setFormError(null);
  };

  const handleEdit = (item: M3uStreamItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setGroup(item.group || 'Direct');
    setUrl(item.url);
    setLogoUrl(item.logoUrl || '');
    setStatus(item.status);
    setIsActive(item.isActive);
    setFormError(null);
  };

  const handleSaveStream = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError('Veuillez saisir un titre pour la chaîne / le flux.');
      return;
    }
    if (!isValidStreamUrl(url)) {
      setFormError(
        'URL de flux invalide. Saisissez un lien complet http:// ou https:// (.m3u8, .m3u, .mp4).'
      );
      return;
    }
    if (logoUrl.trim() && !isValidStreamUrl(logoUrl)) {
      setFormError('L’URL de miniature optionnelle doit commencer par http:// ou https://.');
      return;
    }

    if (editingId) {
      const existing = streams.find((s) => s.id === editingId);
      const res = updateM3uStream({
        id: editingId,
        branchId: 'pmb-event',
        title: title.trim(),
        group: group.trim() || 'Direct',
        logoUrl: logoUrl.trim() || undefined,
        url: url.trim(),
        status,
        order: existing?.order ?? 0,
        createdAt: existing?.createdAt || new Date().toISOString(),
        isActive,
      });
      if (!res.ok) {
        setFormError(res.error || 'Impossible de mettre à jour ce flux.');
        return;
      }
      onNotify(`Flux M3U « ${title.trim()} » mis à jour pour PMB Event.`);
    } else {
      const res = addM3uStream({
        title: title.trim(),
        group: group.trim() || 'Direct',
        logoUrl: logoUrl.trim() || undefined,
        url: url.trim(),
        status,
        isActive,
      });
      if (!res.ok) {
        setFormError(res.error || 'Impossible d’ajouter ce flux.');
        return;
      }
      onNotify(`Flux « ${title.trim()} » ajouté à la playlist PMB Event.`);
    }

    resetForm();
  };

  const applyParsedContent = (content: string, sourceLabel: string) => {
    const parsed = parseM3uPlaylist(content, 'live');
    if (parsed.length === 0) {
      setImportError(
        `Aucun flux valide trouvé dans ${sourceLabel}. Vérifiez le format #EXTM3U / #EXTINF.`
      );
      return;
    }
    const res = importM3uStreams(parsed, importMode);
    if (!res.ok) {
      setImportError(res.error || 'Import impossible.');
      return;
    }
    const msg = `${res.count} flux importé${res.count > 1 ? 's' : ''} (${
      importMode === 'replace' ? 'playlist remplacée' : 'ajoutés à la playlist'
    }) pour PMB Event.`;
    setImportFeedback(msg);
    onNotify(msg);
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setImportFeedback(null);
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      applyParsedContent(text, `le fichier « ${file.name} »`);
    } catch {
      setImportError('Impossible de lire le fichier M3U sélectionné.');
    } finally {
      e.target.value = '';
    }
  };

  const handleImportFromUrl = async () => {
    setImportError(null);
    setImportFeedback(null);
    const trimmed = playlistUrl.trim();
    if (!isValidStreamUrl(trimmed)) {
      setImportError('Veuillez saisir une URL valide (http:// ou https://).');
      return;
    }

    setImporting(true);
    try {
      const response = await fetch(trimmed);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const text = await response.text();
      const parsed = parseM3uPlaylist(text, 'live');
      if (parsed.length > 0) {
        applyParsedContent(text, 'le lien M3U');
        setPlaylistUrl('');
      } else if (trimmed.toLowerCase().includes('.m3u8') || trimmed.toLowerCase().includes('.mp4')) {
        // S'il s'agit d'un flux direct (.m3u8 master playlist ou .mp4) sans #EXTINF externe
        const res = addM3uStream({
          title: 'Flux Direct PMB Event',
          group: 'Direct',
          url: trimmed,
          status: 'live',
          isActive: true,
        });
        if (res.ok) {
          setImportFeedback('Flux direct (.m3u8 / .mp4) ajouté à PMB Event.');
          onNotify('Flux direct ajouté à la playlist PMB Event.');
          setPlaylistUrl('');
        } else {
          setImportError(res.error || 'Flux invalide.');
        }
      } else {
        setImportError(
          'Aucun flux #EXTINF détecté dans cette URL. S’il s’agit d’un lien direct .m3u8, utilisez le formulaire « Ajouter un flux direct » ci-dessous.'
        );
      }
    } catch {
      setImportError(
        'Le serveur distant bloque le chargement direct (CORS) ou est inaccessible. Téléchargez le fichier .m3u/.m3u8 ou collez son contenu ci-dessous.'
      );
    } finally {
      setImporting(false);
    }
  };

  const handleParseRawText = () => {
    setImportError(null);
    setImportFeedback(null);
    if (!rawM3uText.trim()) {
      setImportError('Collez le contenu d’une playlist #EXTM3U avant de lancer l’analyse.');
      return;
    }
    applyParsedContent(rawM3uText, 'le texte collé');
    setRawM3uText('');
  };

  return (
    <div className="no-print space-y-6">
      {/* Bannière d'isolation stricte PMB Event */}
      <div className="rounded-xl border border-purple-500/35 bg-purple-950/20 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
            <ListVideo className="w-4 h-4 text-purple-400" aria-hidden="true" />
            <span>Streaming M3U / Playlists (PMB Event)</span>
          </p>
          <p className="text-[11px] text-zinc-300">
            Isolation stricte : ce module et ses flux s’affichent exclusivement dans{' '}
            <strong className="text-white">PMB Event → Actus &amp; Publications</strong>, avec
            aperçu vidéo au survol du pointeur.
          </p>
        </div>

        <span className="px-2.5 py-1 rounded-md bg-purple-500/20 border border-purple-400/40 text-[11px] font-bold text-purple-200">
          Branche exclusive : PMB Event
        </span>
      </div>

      {/* KPI Synthèse */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-[#121212] border border-white/10 p-4">
          <p className="text-xs text-zinc-400">Flux dans la playlist</p>
          <p className="text-2xl font-bold font-mono-tabular text-white mt-1">{kpis.total}</p>
        </div>
        <div className="rounded-xl bg-[#121212] border border-emerald-500/30 p-4">
          <p className="text-xs text-emerald-300">Flux visibles (actifs)</p>
          <p className="text-2xl font-bold font-mono-tabular text-white mt-1">{kpis.activeCount}</p>
        </div>
        <div className="rounded-xl bg-[#121212] border border-rose-500/35 p-4">
          <p className="text-xs text-rose-300 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Actuellement EN DIRECT</span>
          </p>
          <p className="text-2xl font-bold font-mono-tabular text-white mt-1">{kpis.liveCount}</p>
        </div>
        <div className="rounded-xl bg-[#121212] border border-amber-500/35 p-4">
          <p className="text-xs text-amber-300 flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Likes M3U (Total)</span>
          </p>
          <p className="text-2xl font-bold font-mono-tabular text-white mt-1">{kpis.totalLikes}</p>
        </div>
      </div>

      {/* Bloc 1 : Importer un fichier .m3u / .m3u8 ou une playlist distante / texte */}
      <div className="rounded-xl bg-[#121212] border border-white/10 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
          <div>
            <p className="text-sm font-bold text-white flex items-center gap-2">
              <FileUp className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
              <span>Importer une Playlist (.m3u / .m3u8)</span>
            </p>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Extraction automatique des balises #EXTINF (titre, logo tvg-logo, catégorie
              group-title et URL du flux).
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-zinc-400">Mode d’import :</span>
            <select
              aria-label="Mode d'importation M3U"
              value={importMode}
              onChange={(e) => setImportMode(e.target.value as 'append' | 'replace')}
              className="rounded-lg border border-white/15 bg-[#1c1c1e] px-2.5 py-1.5 text-xs text-white"
            >
              <option value="append">Ajouter à la playlist</option>
              <option value="replace">Remplacer toute la playlist</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Upload fichier local .m3u / .m3u8 */}
          <div className="rounded-lg bg-[#1c1c1e] border border-dashed border-white/20 p-4 space-y-2">
            <label
              htmlFor="adm-m3u-file"
              className="block text-xs font-semibold text-white cursor-pointer"
            >
              1. Importer un fichier .m3u / .m3u8 depuis l’ordinateur
            </label>
            <input
              id="adm-m3u-file"
              type="file"
              accept=".m3u,.m3u8,text/plain"
              onChange={handleFileUpload}
              className="block w-full text-xs text-zinc-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#F59E0B] file:text-[#121212] hover:file:bg-[#d98a07] cursor-pointer"
            />
          </div>

          {/* Import depuis URL de playlist .m3u */}
          <div className="rounded-lg bg-[#1c1c1e] border border-white/10 p-4 space-y-2">
            <label
              htmlFor="adm-m3u-remote-url"
              className="block text-xs font-semibold text-white"
            >
              2. Charger depuis une URL de playlist (.m3u / .m3u8)
            </label>
            <div className="flex gap-2">
              <input
                id="adm-m3u-remote-url"
                type="url"
                value={playlistUrl}
                onChange={(e) => setPlaylistUrl(e.target.value)}
                placeholder="https://exemple.cd/playlist.m3u"
                className="flex-1 rounded-lg border border-white/15 bg-[#121212] px-3 py-1.5 text-xs text-white placeholder:text-zinc-500 font-mono-tabular"
              />
              <button
                type="button"
                disabled={importing}
                onClick={handleImportFromUrl}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#229ED9] hover:bg-[#1b86b9] text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
              >
                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{importing ? 'Analyse...' : 'Importer'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Zone collage texte brut #EXTM3U */}
        <div className="space-y-2">
          <label
            htmlFor="adm-m3u-raw"
            className="block text-[11px] font-semibold text-zinc-300"
          >
            3. Ou coller directement le contenu texte #EXTM3U / #EXTINF
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <textarea
              id="adm-m3u-raw"
              rows={3}
              value={rawM3uText}
              onChange={(e) => setRawM3uText(e.target.value)}
              placeholder={'#EXTM3U\n#EXTINF:-1 tvg-logo="https://..." group-title="Concerts",PMB Event Live HD\nhttps://.../stream.m3u8'}
              className="flex-1 rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white placeholder:text-zinc-500 font-mono-tabular"
            />
            <button
              type="button"
              onClick={handleParseRawText}
              className="px-4 py-2 rounded-lg bg-[#262626] hover:bg-[#333] border border-white/15 text-xs font-bold text-white cursor-pointer self-start sm:self-end shrink-0"
            >
              Analyser &amp; Importer
            </button>
          </div>
        </div>

        {importError && (
          <p
            role="alert"
            className="rounded-lg bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs text-rose-300"
          >
            {importError}
          </p>
        )}
        {importFeedback && (
          <p
            role="status"
            className="rounded-lg bg-emerald-500/15 border border-emerald-500/40 px-3 py-2 text-xs text-emerald-300"
          >
            {importFeedback}
          </p>
        )}
      </div>

      {/* Bloc 2 : Ajouter / Modifier un flux individuel (.m3u8 / .mp4) */}
      <form
        onSubmit={handleSaveStream}
        noValidate
        className="rounded-xl bg-[#121212] border border-white/10 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
          <p className="text-sm font-bold text-white flex items-center gap-2">
            <Tv className="w-4 h-4 text-purple-400" aria-hidden="true" />
            <span>
              {editingId
                ? 'Modifier le flux M3U sélectionné'
                : 'Ajouter un flux direct (.m3u8, .m3u, .mp4) pour PMB Event'}
            </span>
          </p>
          {editingId && (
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
              htmlFor="adm-m3u-title"
              className="block text-[11px] font-semibold text-zinc-200 mb-1"
            >
              Titre de la chaîne / du direct *
            </label>
            <input
              id="adm-m3u-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. : Régie Scénique PMB Event — Caméra 1"
              className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white placeholder:text-zinc-500"
            />
          </div>

          <div>
            <label
              htmlFor="adm-m3u-group"
              className="block text-[11px] font-semibold text-zinc-200 mb-1"
            >
              Catégorie (group-title)
            </label>
            <input
              id="adm-m3u-group"
              type="text"
              value={group}
              onChange={(e) => setGroup(e.target.value)}
              placeholder="Direct, Concerts, Conférences..."
              className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white placeholder:text-zinc-500"
            />
          </div>

          <div>
            <label
              htmlFor="adm-m3u-status"
              className="block text-[11px] font-semibold text-zinc-200 mb-1"
            >
              Statut *
            </label>
            <select
              id="adm-m3u-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as StreamStatus)}
              className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white"
            >
              <option value="live">En direct</option>
              <option value="scheduled">Programmé</option>
              <option value="replay">Replay</option>
              <option value="offline">Hors ligne</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="adm-m3u-url"
              className="block text-[11px] font-semibold text-zinc-200 mb-1"
            >
              URL du flux vidéo (.m3u8, .m3u, .mp4) *
            </label>
            <input
              id="adm-m3u-url"
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://.../live/stream.m3u8"
              className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white placeholder:text-zinc-500 font-mono-tabular"
            />
          </div>

          <div>
            <label
              htmlFor="adm-m3u-logo"
              className="block text-[11px] font-semibold text-zinc-200 mb-1"
            >
              Image miniature / Logo (tvg-logo — optionnel)
            </label>
            <input
              id="adm-m3u-logo"
              type="url"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://.../poster.jpg"
              className="w-full rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-2 text-xs text-white placeholder:text-zinc-500 font-mono-tabular"
            />
          </div>
        </div>

        {formError && (
          <p
            role="alert"
            className="rounded-lg bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs text-rose-300"
          >
            {formError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded border-white/20"
            />
            <span>Rendre ce flux visible dans PMB Event → Actus &amp; Publications</span>
          </label>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F59E0B] hover:bg-[#d98a07] text-[#121212] text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{editingId ? 'Mettre à jour le flux' : 'Ajouter à la playlist'}</span>
          </button>
        </div>
      </form>

      {/* Bloc 3 : Gestion de la playlist (Ordre, Statut, Activation, Suppression) */}
      <div className="rounded-xl bg-[#121212] border border-white/10 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <ListVideo className="w-4 h-4 text-[#229ED9]" aria-hidden="true" />
            <span>Playlist active PMB Event ({streams.length})</span>
          </h3>

          {streams.length > 0 && (
            confirmClearAll ? (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-red-600/20 border border-red-500/40 text-xs">
                <span className="text-red-200">Vider toute la playlist ?</span>
                <button
                  type="button"
                  onClick={() => {
                    clearM3uStreams();
                    setConfirmClearAll(false);
                    onNotify('Playlist M3U PMB Event réinitialisée.');
                  }}
                  className="font-bold text-white hover:underline cursor-pointer"
                >
                  Confirmer
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="text-zinc-300 hover:text-white cursor-pointer"
                >
                  Annuler
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-500/35 bg-red-500/10 hover:bg-red-500/20 text-xs font-semibold text-red-300 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Réinitialiser la playlist</span>
              </button>
            )
          )}
        </div>

        {streams.length === 0 ? (
          <p className="rounded-lg bg-[#1c1c1e] border border-white/[0.08] p-5 text-xs text-zinc-400 text-center">
            Aucun flux M3U/M3U8 configuré pour PMB Event. Importez un fichier .m3u/.m3u8 ou ajoutez
            un flux ci-dessus.
          </p>
        ) : (
          <div className="space-y-2.5">
            {streams.map((item, idx) => {
              const likeSummary = getLikesSummary('m3u', item.id);
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                    item.isActive
                      ? 'bg-[#1c1c1e] border-white/10'
                      : 'bg-[#18181b]/70 border-white/[0.06] opacity-70'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="mt-0.5 px-2 py-0.5 rounded bg-[#121212] border border-white/10 text-[11px] font-mono-tabular text-zinc-300 shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span
                          className={`px-2 py-0.5 rounded border font-bold ${STATUS_BADGE[item.status]}`}
                        >
                          {M3U_STATUS_LABELS[item.status]}
                        </span>
                        {item.group && (
                          <span className="px-2 py-0.5 rounded bg-[#262626] text-zinc-200 font-medium">
                            {item.group}
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded font-semibold ${
                            item.isActive
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-zinc-700/50 text-zinc-400'
                          }`}
                        >
                          {item.isActive ? 'Visible' : 'Masqué'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-rose-300 font-mono-tabular">
                          <Heart className="w-3 h-3" aria-hidden="true" />
                          {likeSummary.total} ({likeSummary.visitorCount}V · {likeSummary.memberCount}M ·{' '}
                          {likeSummary.adminCount}A)
                        </span>
                      </div>
                      <p className="text-sm font-bold text-white truncate">{item.title}</p>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#60C6F7] hover:underline font-mono-tabular max-w-md truncate"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.url}</span>
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => reorderM3uStream(item.id, 'up')}
                      className="p-1.5 rounded-lg bg-[#262626] hover:bg-[#333] text-zinc-300 disabled:opacity-35 cursor-pointer"
                      aria-label={`Monter ${item.title}`}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === streams.length - 1}
                      onClick={() => reorderM3uStream(item.id, 'down')}
                      className="p-1.5 rounded-lg bg-[#262626] hover:bg-[#333] text-zinc-300 disabled:opacity-35 cursor-pointer"
                      aria-label={`Descendre ${item.title}`}
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>

                    <select
                      aria-label={`Statut de ${item.title}`}
                      value={item.status}
                      onChange={(e) => {
                        setM3uStreamStatus(item.id, e.target.value as StreamStatus);
                        onNotify(`Statut de « ${item.title} » modifié.`);
                      }}
                      className="rounded-lg border border-white/15 bg-[#121212] px-2 py-1 text-[11px] text-white"
                    >
                      <option value="live">En direct</option>
                      <option value="scheduled">Programmé</option>
                      <option value="replay">Replay</option>
                      <option value="offline">Hors ligne</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        toggleM3uStreamActive(item.id);
                        onNotify(
                          item.isActive
                            ? `Flux « ${item.title} » désactivé.`
                            : `Flux « ${item.title} » activé sur PMB Event.`
                        );
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                        item.isActive
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-[#262626] border-white/15 text-zinc-300'
                      }`}
                    >
                      <Power className="w-3 h-3" aria-hidden="true" />
                      <span>{item.isActive ? 'Actif' : 'Activer'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      className="p-1.5 rounded-lg bg-[#262626] hover:bg-[#333] text-zinc-200 cursor-pointer"
                      aria-label={`Modifier ${item.title}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {confirmDeleteId === item.id ? (
                      <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-red-600/20 border border-red-500/40 text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            deleteM3uStream(item.id);
                            setConfirmDeleteId(null);
                            onNotify('Flux supprimé de la playlist.');
                          }}
                          className="font-bold text-red-300 hover:underline cursor-pointer"
                        >
                          Supprimer
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-zinc-300 cursor-pointer"
                        >
                          Non
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="p-1.5 rounded-lg bg-[#262626] hover:bg-red-600/80 text-zinc-300 hover:text-white cursor-pointer"
                        aria-label={`Supprimer ${item.title}`}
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

      {/* Bloc 4 : Tableau des Likes M3U (Visiteurs, Membres & Admin) */}
      <div className="rounded-xl bg-[#121212] border border-white/10 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Heart className="w-4 h-4 text-rose-400" aria-hidden="true" />
            <span>Suivi des Likes sur les flux M3U ({filteredM3uLikes.length})</span>
          </h3>

          <select
            aria-label="Filtrer les likes M3U par utilisateur"
            value={m3uLikeUserFilter}
            onChange={(e) =>
              setM3uLikeUserFilter(
                e.target.value as 'all' | 'visitor' | 'member' | 'admin'
              )
            }
            className="rounded-lg border border-white/15 bg-[#1c1c1e] px-3 py-1.5 text-xs text-white"
          >
            <option value="all">Tous (Visiteurs, Membres &amp; Admin)</option>
            <option value="visitor">Visiteurs (non-membres)</option>
            <option value="member">Membres connectés</option>
            <option value="admin">Administrateur</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#18181b]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#1c1c1e] text-zinc-300 border-b border-white/10">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">Titre du flux</th>
                <th className="px-3.5 py-2.5 font-semibold">Type d’utilisateur</th>
                <th className="px-3.5 py-2.5 font-semibold">Profil / Identifiant</th>
                <th className="px-3.5 py-2.5 font-semibold">Horodatage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredM3uLikes.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-5 text-center text-zinc-400">
                    Aucun like enregistré sur la playlist M3U pour ce filtre.
                  </td>
                </tr>
              ) : (
                filteredM3uLikes.map((l) => (
                  <tr key={l.id} className="hover:bg-[#1c1c1e]/60">
                    <td className="px-3.5 py-2.5 font-semibold text-white max-w-[240px] truncate">
                      {l.targetTitle}
                    </td>
                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded font-semibold ${
                          l.userType === 'member'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : l.userType === 'admin'
                              ? 'bg-purple-500/20 text-purple-300'
                              : 'bg-[#229ED9]/15 text-[#60C6F7]'
                        }`}
                      >
                        {l.userType === 'member'
                          ? 'Membre'
                          : l.userType === 'admin'
                            ? 'Admin'
                            : 'Visiteur'}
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
  );
}
