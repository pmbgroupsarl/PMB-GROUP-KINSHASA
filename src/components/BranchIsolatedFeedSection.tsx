import { useState } from 'react';
import {
  Activity,
  Clock,
  Film,
  Image as ImageIcon,
  Info,
  MapPin,
  Megaphone,
  Newspaper,
  Radio,
  Sparkles,
  Tag,
  Users,
} from 'lucide-react';
import { usePmbStore } from '../lib/pmbStore';
import { sanitizeMediaUrl } from '../lib/uploadService';
import {
  isRecentlyCreatedOrUpdated,
  normalizeBranchId,
  resolveStrictBranchName,
} from '../services/cmsService';
import type { BranchSocialPages } from '../types/live';
import type { M3uStreamItem } from '../types/m3u';
import { BranchLiveCard, OfficialSocialLinksBar } from './BranchLiveCard';
import { LikeButton } from './LikeButton';
import { M3uStreamPlayer } from './M3uStreamPlayer';
import { MediaImage } from './MediaImage';

interface BranchIsolatedFeedSectionProps {
  branchId: string;
  branchName?: string;
  accentColor: string;
}

type BranchFeedTab = 'all' | 'live' | 'publications' | 'announcements' | 'situations' | 'media';

const LIVE_STATUS_PRIORITY: Record<string, number> = {
  live: 0,
  scheduled: 1,
  replay: 2,
  ended: 3,
};

export function BranchIsolatedFeedSection({
  branchId,
  branchName,
  accentColor,
}: BranchIsolatedFeedSectionProps) {
  const {
    cms,
    incrementNewsRsvp,
    incrementLiveWatchClick,
    getLikesSummary,
    toggleCmsLike,
  } = usePmbStore();
  const [activeFeedTab, setActiveFeedTab] = useState<BranchFeedTab>('all');
  const [rsvpedIds, setRsvpedIds] = useState<string[]>([]);

  const currentBranchId = normalizeBranchId(branchId);
  const strictBranchName = branchName || resolveStrictBranchName(currentBranchId);

  // Filtrage strict par branche : item.branchId === currentBranchId (zéro fuite inter-branches)
  const branchLives = (cms.liveStreams || [])
    .filter(
      (live) =>
        normalizeBranchId(live.branchId) === currentBranchId &&
        live.enabled &&
        live.status !== 'ended'
    )
    .sort((a, b) => (LIVE_STATUS_PRIORITY[a.status] ?? 9) - (LIVE_STATUS_PRIORITY[b.status] ?? 9));

  // Streaming M3U / M3U8 strictement réservé à la branche PMB Event
  const pmbEventM3uStreams =
    currentBranchId === 'pmb-event'
      ? (cms.m3uStreams || []).filter((s) => s.branchId === 'pmb-event' && s.isActive)
      : [];

  const hasActiveLive =
    branchLives.some((live) => live.status === 'live') ||
    pmbEventM3uStreams.some((s) => s.status === 'live');

  const getM3uLikeStats = (streamId: string) => {
    const summary = getLikesSummary('m3u', streamId);
    return { count: summary.total, hasLiked: summary.likedByCurrent };
  };

  const handleToggleM3uLike = (stream: M3uStreamItem) => {
    toggleCmsLike({
      targetType: 'm3u',
      targetId: stream.id,
      targetTitle: stream.title,
      branchId: 'pmb-event',
      branchName: 'PMB Event',
    });
  };

  const branchSocialPages: BranchSocialPages = {
    youtube:
      cms.socialPages?.[currentBranchId]?.youtube || cms.socialPages?.group?.youtube,
    facebook:
      cms.socialPages?.[currentBranchId]?.facebook || cms.socialPages?.group?.facebook,
    instagram:
      cms.socialPages?.[currentBranchId]?.instagram || cms.socialPages?.group?.instagram,
    tiktok:
      cms.socialPages?.[currentBranchId]?.tiktok || cms.socialPages?.group?.tiktok,
  };
  const hasSocialPages = Boolean(
    branchSocialPages.youtube ||
      branchSocialPages.facebook ||
      branchSocialPages.instagram ||
      branchSocialPages.tiktok
  );

  const branchPublications = cms.newsActus.filter(
    (pub) => normalizeBranchId(pub.branchId) === currentBranchId && !pub.archived
  );
  const branchAnnouncements = cms.branchAnnouncements.filter(
    (ann) => normalizeBranchId(ann.branchId) === currentBranchId && ann.active
  );
  const branchSituations = cms.dailySituations.filter(
    (sit) => normalizeBranchId(sit.branchId) === currentBranchId
  );
  const branchPhotos = cms.branchPhotos.filter(
    (p) => normalizeBranchId(p.branchId) === currentBranchId && sanitizeMediaUrl(p.url)
  );
  const branchVideos = cms.branchVideos.filter(
    (v) => normalizeBranchId(v.branchId) === currentBranchId && sanitizeMediaUrl(v.url)
  );

  const branchExtra =
    cms.branchExtraInfo[currentBranchId] ||
    (branchId !== currentBranchId ? cms.branchExtraInfo[branchId] : undefined);
  const hasExtraInfo = Boolean(
    branchExtra?.pricingConditions ||
      branchExtra?.openingHours ||
      branchExtra?.specificContactAddress ||
      branchExtra?.importantNotes
  );

  const mediaTotal = branchPhotos.length + branchVideos.length;
  const liveSectionCount = branchLives.length + pmbEventM3uStreams.length;

  const showM3uSection =
    currentBranchId === 'pmb-event' &&
    pmbEventM3uStreams.length > 0 &&
    (activeFeedTab === 'all' || activeFeedTab === 'live');
  const showLive =
    (branchLives.length > 0 || hasSocialPages) &&
    (activeFeedTab === 'all' || activeFeedTab === 'live');
  const showPublications = activeFeedTab === 'all' || activeFeedTab === 'publications';
  const showAnnouncements = activeFeedTab === 'all' || activeFeedTab === 'announcements';
  const showSituations = activeFeedTab === 'all' || activeFeedTab === 'situations';
  const showMedia = activeFeedTab === 'all' || activeFeedTab === 'media';

  return (
    <section
      aria-label={`Publications et contenus — ${strictBranchName}`}
      className="rounded-2xl bg-[#1c1c1e] border border-white/10 p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold text-[#229ED9] uppercase tracking-wider">
              Espace isolé · {strictBranchName}
            </p>
            {hasActiveLive && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold tracking-wider">
                <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-80" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white" />
                </span>
                EN DIRECT
              </span>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-0.5">
            Publications, Annonces &amp; Situations du jour
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', 'Tout voir'],
              ...(liveSectionCount > 0 || hasSocialPages
                ? [['live', `Live & Directs (${liveSectionCount})`] as const]
                : []),
              ['publications', `Publications (${branchPublications.length})`],
              ['announcements', `Annonces (${branchAnnouncements.length})`],
              ['situations', `Situations (${branchSituations.length})`],
              ...(mediaTotal > 0 ? [['media', `Médias (${mediaTotal})`] as const] : []),
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveFeedTab(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                activeFeedTab === id
                  ? id === 'live'
                    ? 'bg-rose-600 text-white border-rose-500'
                    : 'bg-[#F59E0B] text-[#121212] border-[#F59E0B]'
                  : 'bg-[#121212] text-zinc-300 border-white/10 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Streaming M3U / M3U8 — Strictement réservé à PMB Event */}
      {showM3uSection && (
        <M3uStreamPlayer
          streams={pmbEventM3uStreams}
          getLikeStats={getM3uLikeStats}
          onToggleLike={handleToggleM3uLike}
        />
      )}

      {/* 0. Lives & Directs sur les réseaux sociaux (strictement isolés par branche) */}
      {showLive && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Radio
                className={`w-4 h-4 ${hasActiveLive ? 'text-rose-500 animate-pulse' : 'text-[#229ED9]'}`}
                aria-hidden="true"
              />
              <h3 className="text-base font-semibold text-white">
                Live &amp; Directs sur le terrain — {strictBranchName} ({branchLives.length})
              </h3>
            </div>
            {hasActiveLive && (
              <span className="text-[11px] font-semibold text-rose-300">
                Diffusion active sur les réseaux officiels
              </span>
            )}
          </div>

          {branchLives.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {branchLives.map((stream) => (
                <BranchLiveCard
                  key={stream.id}
                  stream={stream}
                  currentBranchName={strictBranchName}
                  accentColor={accentColor}
                  onWatchClick={(clicked) => incrementLiveWatchClick(clicked.id)}
                />
              ))}
            </div>
          )}

          {hasSocialPages && (
            <OfficialSocialLinksBar pages={branchSocialPages} branchName={strictBranchName} />
          )}
        </div>
      )}

      {/* 1. Publications de la branche */}
      {showPublications && (
        <div className="space-y-3.5">
          <div className="flex items-center gap-2">
            <Newspaper className="w-4 h-4 text-[#229ED9]" aria-hidden="true" />
            <h3 className="text-base font-semibold text-white">
              Publications ({branchPublications.length})
            </h3>
          </div>

          {branchPublications.length === 0 ? (
            <p className="rounded-xl bg-[#121212] border border-white/[0.08] p-5 text-xs sm:text-sm text-zinc-400">
              Aucune publication pour le moment dans cette branche.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {branchPublications.map((pub) => {
                const isRegistered = rsvpedIds.includes(pub.id);
                const recency = isRecentlyCreatedOrUpdated(pub.createdAt, pub.updatedAt);
                return (
                  <article
                    key={pub.id}
                    className="rounded-xl bg-[#262626]/80 border border-white/10 p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#F59E0B]">
                          {pub.type} · {strictBranchName}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {recency && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#C5B358]/20 text-[#C5B358] text-[10px] font-bold">
                              <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                              {recency === 'updated' ? 'Mis à jour' : 'Nouveau'}
                            </span>
                          )}
                          <span className="font-mono-tabular text-zinc-400">{pub.dateLabel}</span>
                        </div>
                      </div>
                      <h4 className="text-base font-bold text-white leading-snug">{pub.title}</h4>
                      <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                        {pub.summary}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[11px] text-zinc-400 space-y-0.5">
                        <p className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#229ED9]" aria-hidden="true" />
                          <span>{pub.location}</span>
                        </p>
                        <p className="flex items-center gap-1 font-mono-tabular">
                          <Users className="w-3 h-3" aria-hidden="true" />
                          <span>{pub.rsvpCount} inscrits</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <LikeButton
                          targetType="publication"
                          targetId={pub.id}
                          targetTitle={pub.title}
                          branchId={currentBranchId}
                          branchName={strictBranchName}
                        />
                        <button
                          type="button"
                          disabled={isRegistered}
                          onClick={() => {
                            if (isRegistered) return;
                            incrementNewsRsvp(pub.id);
                            setRsvpedIds((prev) => [...prev, pub.id]);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                            isRegistered
                              ? 'bg-[#121212] text-[#229ED9] border border-[#229ED9]/40 cursor-default'
                              : 'bg-[#229ED9] hover:bg-[#1b86b9] text-white'
                          }`}
                        >
                          {isRegistered ? 'Confirmé' : 'Participer'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 2. Annonces & Offres de la branche */}
      {showAnnouncements && (
        <div className="space-y-3.5 pt-2 border-t border-white/[0.08]">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
            <h3 className="text-base font-semibold text-white">
              Annonces &amp; Offres ({branchAnnouncements.length})
            </h3>
          </div>

          {branchAnnouncements.length === 0 ? (
            <p className="rounded-xl bg-[#121212] border border-white/[0.08] p-5 text-xs sm:text-sm text-zinc-400">
              Aucune annonce active pour le moment dans cette branche.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {branchAnnouncements.map((ann) => {
                const recency = isRecentlyCreatedOrUpdated(ann.createdAt, ann.updatedAt);
                return (
                  <article
                    key={ann.id}
                    className="rounded-xl bg-[#262626]/80 border border-white/10 p-5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="px-2 py-0.5 rounded font-bold text-[#121212]"
                            style={{ backgroundColor: accentColor }}
                          >
                            {ann.badge}
                          </span>
                          {recency && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#C5B358]/20 text-[#C5B358] text-[10px] font-bold">
                              <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                              {recency === 'updated' ? 'Mis à jour' : 'Nouveau'}
                            </span>
                          )}
                        </div>
                        <span className="font-mono-tabular text-zinc-400">{ann.dateLabel}</span>
                      </div>
                      <h4 className="text-sm sm:text-base font-bold text-white">{ann.title}</h4>
                      <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                        {ann.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/[0.08]">
                      <span className="text-[11px] font-medium text-[#229ED9]">
                        {strictBranchName}
                      </span>
                      <LikeButton
                        targetType="announcement"
                        targetId={ann.id}
                        targetTitle={ann.title}
                        branchId={currentBranchId}
                        branchName={strictBranchName}
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 3. Situations du jour de la branche */}
      {showSituations && (
        <div className="space-y-3.5 pt-2 border-t border-white/[0.08]">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            <h3 className="text-base font-semibold text-white">
              Situations du jour ({branchSituations.length})
            </h3>
          </div>

          {branchSituations.length === 0 ? (
            <p className="rounded-xl bg-[#121212] border border-white/[0.08] p-5 text-xs sm:text-sm text-zinc-400">
              Aucune situation du jour enregistrée dans cette branche.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {branchSituations.map((sit) => {
                const recency = isRecentlyCreatedOrUpdated(sit.createdAt, sit.updatedAt);
                const natureBadge =
                  sit.nature === 'urgent'
                    ? 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                    : sit.nature === 'ongoing'
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                      : sit.nature === 'resolved'
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                        : 'bg-[#229ED9]/15 text-[#60C6F7] border-[#229ED9]/35';
                const natureLabel =
                  sit.nature === 'urgent'
                    ? 'Urgent'
                    : sit.nature === 'ongoing'
                      ? 'En cours'
                      : sit.nature === 'resolved'
                        ? 'Résolu'
                        : 'Info du jour';

                return (
                  <article
                    key={sit.id}
                    className="rounded-xl bg-[#262626]/80 border border-white/10 p-5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded border font-semibold ${natureBadge}`}>
                            {natureLabel}
                          </span>
                          <span className="text-[#F59E0B] font-medium">{sit.categoryLabel}</span>
                          {recency && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#C5B358]/20 text-[#C5B358] text-[10px] font-bold">
                              <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                              {recency === 'updated' ? 'Mis à jour' : 'Nouveau'}
                            </span>
                          )}
                        </div>
                        <span className="font-mono-tabular text-zinc-400">
                          {sit.dateTimeLabel}
                        </span>
                      </div>
                      <h4 className="text-sm sm:text-base font-bold text-white">{sit.title}</h4>
                      <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                        {sit.summary}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/[0.08]">
                      <span className="text-[11px] text-zinc-400">
                        {sit.closed ? 'Clôturée' : 'Suivi terrain actif'}
                      </span>
                      <LikeButton
                        targetType="situation"
                        targetId={sit.id}
                        targetTitle={sit.title}
                        branchId={currentBranchId}
                        branchName={strictBranchName}
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 4. Médias (Photos & Vidéos isolées de la branche) */}
      {showMedia && (branchPhotos.length > 0 || branchVideos.length > 0) && (
        <div className="space-y-4 pt-2 border-t border-white/[0.08]">
          {branchPhotos.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#229ED9] flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4" aria-hidden="true" />
                <span>Photos &amp; Visuels ({branchPhotos.length})</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {branchPhotos.map((photo) => (
                  <figure
                    key={photo.id}
                    className="rounded-xl overflow-hidden bg-[#121212] border border-white/10"
                  >
                    <MediaImage
                      src={sanitizeMediaUrl(photo.url) || ''}
                      alt={photo.caption}
                      fallbackTitle={photo.caption || strictBranchName}
                      accentColor={accentColor}
                      className="w-full h-44 object-cover"
                    />
                    <figcaption className="p-3 text-xs text-zinc-300">{photo.caption}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          )}

          {branchVideos.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#A855F7] flex items-center gap-1.5">
                <Film className="w-4 h-4" aria-hidden="true" />
                <span>Vidéos ({branchVideos.length})</span>
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {branchVideos.map((vid) => (
                  <div
                    key={vid.id}
                    className="rounded-xl overflow-hidden bg-[#121212] border border-white/10"
                  >
                    <video
                      controls
                      preload="metadata"
                      src={sanitizeMediaUrl(vid.url) || ''}
                      className="w-full h-48 bg-black object-cover"
                    />
                    <div className="p-3 space-y-1">
                      <h4 className="text-sm font-semibold text-white">{vid.title}</h4>
                      {vid.description && (
                        <p className="text-xs text-zinc-400">{vid.description}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. Infos pratiques de la branche */}
      {hasExtraInfo && branchExtra && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-white/[0.08]">
          {branchExtra.pricingConditions && (
            <div className="rounded-xl bg-[#121212] border border-white/10 p-4 space-y-1">
              <p className="text-xs font-semibold text-[#F59E0B] flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tarifs &amp; Conditions</span>
              </p>
              <p className="text-xs sm:text-sm text-zinc-200 whitespace-pre-line">
                {branchExtra.pricingConditions}
              </p>
            </div>
          )}
          {branchExtra.openingHours && (
            <div className="rounded-xl bg-[#121212] border border-white/10 p-4 space-y-1">
              <p className="text-xs font-semibold text-[#229ED9] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Horaires d’ouverture</span>
              </p>
              <p className="text-xs sm:text-sm text-zinc-200 whitespace-pre-line">
                {branchExtra.openingHours}
              </p>
            </div>
          )}
          {branchExtra.specificContactAddress && (
            <div className="rounded-xl bg-[#121212] border border-white/10 p-4 space-y-1">
              <p className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Adresse &amp; Contact</span>
              </p>
              <p className="text-xs sm:text-sm text-zinc-200 whitespace-pre-line">
                {branchExtra.specificContactAddress}
              </p>
            </div>
          )}
          {branchExtra.importantNotes && (
            <div className="rounded-xl bg-[#121212] border border-white/10 p-4 space-y-1">
              <p className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Notes importantes</span>
              </p>
              <p className="text-xs sm:text-sm text-zinc-300 whitespace-pre-line">
                {branchExtra.importantNotes}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
