import { useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertCircle,
  Check,
  ExternalLink,
  Eye,
  Maximize2,
  PictureInPicture2,
  Play,
  Radio,
  Share2,
  Tv,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { usePmbStore } from '../lib/pmbStore';
import {
  BranchSocialPages,
  extractFacebookEmbedUrl,
  extractTikTokEmbedInfo,
  extractYouTubeEmbedUrl,
  isHlsMediaUrl,
  LIVE_PLATFORM_LABELS,
  LivePlatform,
  LiveStatus,
  LiveStreamItem,
  TikTokEmbedInfo,
  validateDirectStreamUrl,
  validateLiveSocialUrl,
} from '../types/live';
import { LikeButton } from './LikeButton';
import { MediaImage } from './MediaImage';

declare global {
  interface Window {
    tiktokEmbed?: {
      lib?: {
        render?: (elements?: HTMLElement[]) => void;
      };
    };
  }
}

interface SafariVideoElement extends HTMLVideoElement {
  webkitSupportsPresentationMode?: (mode: string) => boolean;
  webkitSetPresentationMode?: (mode: string) => void;
  webkitPresentationMode?: string;
}

const TIKTOK_EMBED_SCRIPT_ID = 'pmb-tiktok-embed-script';

function loadTikTokEmbedScript(): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  return new Promise((resolve) => {
    const existing = document.getElementById(TIKTOK_EMBED_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      window.tiktokEmbed?.lib?.render?.();
      resolve();
      return;
    }

    const script = document.createElement('script');
    script.id = TIKTOK_EMBED_SCRIPT_ID;
    script.src = 'https://www.tiktok.com/embed.js';
    script.async = true;
    script.onload = () => {
      window.tiktokEmbed?.lib?.render?.();
      resolve();
    };
    script.onerror = () => resolve();
    document.body.appendChild(script);
  });
}

interface BranchLiveCardProps {
  stream: LiveStreamItem;
  currentBranchName: string;
  accentColor?: string;
  onWatchClick: (stream: LiveStreamItem) => void;
}

const PLATFORM_STYLE: Record<
  LivePlatform,
  { badgeClass: string; buttonClass: string; softBgClass: string }
> = {
  youtube: {
    badgeClass: 'bg-red-600 text-white',
    buttonClass: 'bg-red-600 hover:bg-red-700 text-white',
    softBgClass: 'from-red-600/20 via-zinc-900/60 to-black/70',
  },
  facebook: {
    badgeClass: 'bg-blue-600 text-white',
    buttonClass: 'bg-blue-600 hover:bg-blue-700 text-white',
    softBgClass: 'from-blue-600/20 via-zinc-900/60 to-black/70',
  },
  instagram: {
    badgeClass: 'bg-gradient-to-r from-fuchsia-600 to-amber-500 text-white',
    buttonClass: 'bg-gradient-to-r from-fuchsia-600 to-amber-500 hover:opacity-95 text-white',
    softBgClass: 'from-fuchsia-600/25 via-rose-900/40 to-amber-600/20',
  },
  tiktok: {
    badgeClass: 'bg-zinc-900 text-white border border-white/20',
    buttonClass: 'bg-zinc-900 hover:bg-zinc-800 text-white border border-white/20',
    softBgClass: 'from-cyan-500/20 via-zinc-900/75 to-rose-500/20',
  },
};

const STATUS_STYLE: Record<
  LiveStatus,
  { label: string; badgeClass: string; pulse?: boolean }
> = {
  live: {
    label: 'EN DIRECT',
    badgeClass: 'bg-rose-600 text-white',
    pulse: true,
  },
  scheduled: {
    label: 'BIENTÔT',
    badgeClass: 'bg-amber-500 text-[#121212]',
  },
  replay: {
    label: 'REPLAY',
    badgeClass: 'bg-[#229ED9] text-white',
  },
  ended: {
    label: 'TERMINÉ',
    badgeClass: 'bg-zinc-600 text-white',
  },
};

interface DirectInlineStreamPlayerProps {
  directUrl: string;
  stream: LiveStreamItem;
  currentBranchName: string;
  accentColor: string;
  onStartWatching: () => void;
}

function DirectInlineStreamPlayer({
  directUrl,
  stream,
  currentBranchName,
  accentColor,
  onStartWatching,
}: DirectInlineStreamPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const countedClickRef = useRef(false);

  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isPlayingActive, setIsPlayingActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isPipActive, setIsPipActive] = useState(false);
  const [isPipSupported, setIsPipSupported] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);

  const destroyHls = () => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
  };

  const attachSource = (video: HTMLVideoElement) => {
    const isHls = isHlsMediaUrl(directUrl);
    if (isHls && Hls.isSupported()) {
      if (!hlsRef.current) {
        const hls = new Hls({ enableWorker: true });
        hls.loadSource(directUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.ERROR, (_evt, data) => {
          if (data.fatal) {
            setStreamError('Flux temporairement indisponible ou bloqué par la source.');
          }
        });
        hlsRef.current = hls;
      }
    } else if (!video.src || video.src !== directUrl) {
      video.src = directUrl;
    }
  };

  const handleMouseEnter = () => {
    if (isPlayingActive || stream.status === 'ended') return;
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
    }
    hoverTimerRef.current = window.setTimeout(() => {
      const video = videoRef.current;
      if (!video) return;
      setStreamError(null);
      attachSource(video);
      video.muted = true;
      video
        .play()
        .then(() => setIsPreviewing(true))
        .catch(() => setIsPreviewing(false));
    }, 200);
  };

  const handleMouseLeave = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    if (!isPlayingActive) {
      const video = videoRef.current;
      if (video) {
        video.pause();
      }
      setIsPreviewing(false);
    }
  };

  const startActivePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setStreamError(null);
    attachSource(video);
    video.muted = isMuted;
    setIsPreviewing(false);
    setIsPlayingActive(true);
    video.play().catch(() => {});

    if (!countedClickRef.current) {
      countedClickRef.current = true;
      onStartWatching();
    }
  };

  const handleTogglePip = async () => {
    const video = videoRef.current as SafariVideoElement | null;
    if (!video || typeof document === 'undefined') return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        return;
      }
      if (typeof video.requestPictureInPicture === 'function') {
        video.disablePictureInPicture = false;
        await video.requestPictureInPicture();
        return;
      }
      if (video.webkitSupportsPresentationMode?.('picture-in-picture') && video.webkitSetPresentationMode) {
        video.webkitSetPresentationMode(
          video.webkitPresentationMode === 'picture-in-picture'
            ? 'inline'
            : 'picture-in-picture'
        );
      }
    } catch {
      // PiP non prêt
    }
  };

  useEffect(() => {
    const video = videoRef.current as SafariVideoElement | null;
    if (!video || typeof document === 'undefined') return;

    const std =
      'pictureInPictureEnabled' in document &&
      Boolean(document.pictureInPictureEnabled) &&
      typeof video.requestPictureInPicture === 'function';
    const safari = Boolean(video.webkitSupportsPresentationMode?.('picture-in-picture'));
    setIsPipSupported(std || safari);

    const onEnterPip = () => setIsPipActive(true);
    const onLeavePip = () => setIsPipActive(false);
    video.addEventListener('enterpictureinpicture', onEnterPip);
    video.addEventListener('leavepictureinpicture', onLeavePip);

    return () => {
      video.removeEventListener('enterpictureinpicture', onEnterPip);
      video.removeEventListener('leavepictureinpicture', onLeavePip);
    };
  }, []);

  useEffect(() => {
    if (videoRef.current && isPlayingActive) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted, isPlayingActive]);

  useEffect(() => {
    destroyHls();
    setIsPreviewing(false);
    setIsPlayingActive(false);
    countedClickRef.current = false;
    return () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
      destroyHls();
    };
  }, [directUrl]);

  return (
    <div className="space-y-2">
      <div
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="group relative aspect-video w-full rounded-xl overflow-hidden bg-black border border-white/15"
      >
        {!isPreviewing && !isPlayingActive && stream.thumbnailUrl && (
          <MediaImage
            src={stream.thumbnailUrl}
            alt={`Aperçu du direct ${stream.title}`}
            fallbackTitle={currentBranchName}
            accentColor={accentColor}
            className="absolute inset-0 w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-500 pointer-events-none"
          />
        )}

        <video
          ref={videoRef}
          controls={isPlayingActive}
          playsInline
          preload="none"
          poster={stream.thumbnailUrl}
          className={`relative z-[1] w-full h-full object-contain bg-black transition-transform duration-500 ${
            isPreviewing && !isPlayingActive ? 'scale-105' : ''
          }`}
        />

        {!isPlayingActive && (
          <>
            <div
              aria-hidden="true"
              className="absolute inset-0 z-[2] bg-gradient-to-t from-black/80 via-black/25 to-black/20 pointer-events-none"
            />
            <button
              type="button"
              onClick={startActivePlayback}
              className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 cursor-pointer"
              aria-label={`Lire le direct intégré ${stream.title}`}
            >
              <span className="w-12 h-12 rounded-full bg-rose-600/90 hover:bg-rose-500 text-white flex items-center justify-center shadow-lg transition-transform group-hover:scale-110">
                <Play className="w-5 h-5 fill-current ml-0.5" aria-hidden="true" />
              </span>
              <span className="rounded-full bg-black/75 border border-white/15 px-3 py-1 text-[11px] font-semibold text-white">
                {isPreviewing
                  ? 'Aperçu en direct • Cliquer pour le son'
                  : 'Lire sur cette page (Flux intégré)'}
              </span>
            </button>
          </>
        )}

        {streamError && (
          <div className="absolute inset-x-3 bottom-12 z-20 rounded-lg bg-rose-950/90 border border-rose-500/50 px-3 py-2 text-xs text-rose-200">
            {streamError}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
          <Radio className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Lecture 100 % intégrée sur le site ({isHlsMediaUrl(directUrl) ? 'HLS' : 'MP4'})</span>
        </span>

        {isPlayingActive && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsMuted((prev) => !prev)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-white font-semibold cursor-pointer"
            >
              {isMuted ? (
                <>
                  <VolumeX className="w-3 h-3 text-amber-400" aria-hidden="true" />
                  <span>Son coupé</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                  <span>Son actif</span>
                </>
              )}
            </button>

            {isPipSupported && (
              <button
                type="button"
                aria-pressed={isPipActive}
                onClick={handleTogglePip}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  isPipActive
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-zinc-800 hover:bg-zinc-700 text-white'
                }`}
              >
                <PictureInPicture2 className="w-3 h-3" aria-hidden="true" />
                <span>{isPipActive ? 'Quitter PiP' : 'PiP'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => videoRef.current?.requestFullscreen?.().catch(() => {})}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-white font-semibold cursor-pointer"
            >
              <Maximize2 className="w-3 h-3" aria-hidden="true" />
              <span>Plein écran</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface TikTokInternalPlayerProps {
  stream: LiveStreamItem;
  tikTokInfo: TikTokEmbedInfo | null;
  safeExternalUrl: string;
  currentBranchName: string;
  accentColor: string;
  platformStyle: { badgeClass: string; buttonClass: string; softBgClass: string };
  onWatchClick: (stream: LiveStreamItem) => void;
}

function TikTokInternalPlayer({
  stream,
  tikTokInfo,
  safeExternalUrl,
  currentBranchName,
  accentColor,
  platformStyle,
  onWatchClick,
}: TikTokInternalPlayerProps) {
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [embedStatus, setEmbedStatus] = useState<'idle' | 'loading' | 'ready' | 'blocked'>('idle');
  const embedContainerRef = useRef<HTMLDivElement | null>(null);
  const countedClickRef = useRef(false);

  const registerWatchClickOnce = () => {
    if (!countedClickRef.current) {
      countedClickRef.current = true;
      onWatchClick(stream);
    }
  };

  useEffect(() => {
    if (!isPlayerOpen && !isModalOpen) return;
    if (!tikTokInfo) {
      setEmbedStatus('blocked');
      return;
    }

    // Si c'est une vidéo TikTok avec ID numérique -> iframe v2 officiel
    if (tikTokInfo.kind === 'video' && tikTokInfo.embedIframeUrl) {
      setEmbedStatus('ready');
      return;
    }

    // Sinon (ex: /@username/live ou /@username) -> tenter embed.js officiel sans jamais quitter la page
    setEmbedStatus('loading');
    let cancelled = false;
    loadTikTokEmbedScript().then(() => {
      if (cancelled) return;
      window.tiktokEmbed?.lib?.render?.();
    });

    const fallbackTimer = window.setTimeout(() => {
      if (cancelled) return;
      const container = embedContainerRef.current;
      const renderedIframe = container?.querySelector('iframe');
      if (renderedIframe) {
        setEmbedStatus('ready');
      } else {
        setEmbedStatus('blocked');
      }
    }, 3200);

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
    };
  }, [isPlayerOpen, isModalOpen, tikTokInfo]);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen]);

  const handleOpenInternalPlayer = (inModal = false) => {
    registerWatchClickOnce();
    if (inModal) {
      setIsModalOpen(true);
    } else {
      setIsPlayerOpen(true);
    }
  };

  const renderEmbedBody = () => {
    if (tikTokInfo?.kind === 'video' && tikTokInfo.embedIframeUrl) {
      return (
        <div className="space-y-3">
          <div className="mx-auto w-full max-w-[340px] aspect-[9/16] rounded-xl overflow-hidden bg-black border border-white/15 shadow-xl">
            <iframe
              src={tikTokInfo.embedIframeUrl}
              title={`${stream.title} — Lecteur intégré TikTok`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="w-full h-full border-0"
              onError={() => setEmbedStatus('blocked')}
            />
          </div>
          <p className="text-[11px] text-center text-zinc-400">
            Lecteur officiel TikTok intégré directement sur la page — aucun départ du site.
          </p>
        </div>
      );
    }

    if (embedStatus === 'blocked') {
      return (
        <div className="rounded-xl border border-amber-500/35 bg-[#121212] p-4 sm:p-5 space-y-3 text-left">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs text-zinc-200 leading-relaxed">
              La sécurité de TikTok bloque ce flux direct dans les lecteurs externes. Pour un
              visionnage direct ici, l’administrateur peut renseigner le flux HLS (.m3u8) ou un
              lien YouTube/Facebook Live.
            </p>
          </div>
          <div className="flex justify-end">
            <a
              href={safeExternalUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onWatchClick(stream)}
              className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-200 underline underline-offset-2"
            >
              <span>Ouvrir sur TikTok</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <div
          ref={embedContainerRef}
          className="mx-auto w-full max-w-[340px] min-h-[420px] rounded-xl overflow-hidden bg-black/90 border border-white/15 p-3 flex flex-col items-center justify-center"
        >
          {embedStatus === 'loading' && (
            <p className="text-xs text-zinc-300 mb-3 animate-pulse">
              Chargement du lecteur intégré TikTok sur cette page...
            </p>
          )}
          <blockquote
            className="tiktok-embed w-full"
            cite={tikTokInfo?.citeUrl || safeExternalUrl}
            data-video-id={tikTokInfo?.videoId}
          >
            <section className="text-center text-xs text-zinc-300 py-4">
              <span>{stream.title}</span>
              {tikTokInfo?.username && (
                <p className="text-[11px] text-zinc-400 mt-1">@{tikTokInfo.username}</p>
              )}
            </section>
          </blockquote>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
          <span>Intégration TikTok sur cette page</span>
          <button
            type="button"
            onClick={() => setEmbedStatus('blocked')}
            className="text-zinc-400 hover:text-white underline cursor-pointer"
          >
            Le flux ne s’affiche pas ?
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {!isPlayerOpen ? (
        <div
          className={`relative rounded-xl overflow-hidden border border-white/15 bg-gradient-to-br ${platformStyle.softBgClass} bg-[#121212]`}
        >
          {stream.thumbnailUrl ? (
            <div className="relative aspect-video">
              <MediaImage
                src={stream.thumbnailUrl}
                alt={`Aperçu du direct ${stream.title}`}
                fallbackTitle={currentBranchName}
                accentColor={accentColor}
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/20"
              />
              <div className="absolute inset-x-0 bottom-0 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-white space-y-0.5">
                  <p className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
                    <span>Lecture interne TikTok · {currentBranchName}</span>
                  </p>
                  <p className="text-[11px] text-zinc-300">
                    Visionnage directement sur cette page
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenInternalPlayer(false)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-opacity ${platformStyle.buttonClass}`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>Regarder ici</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenInternalPlayer(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Format 9:16</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-200">
                  <Radio
                    className={`w-4 h-4 ${
                      stream.status === 'live' ? 'text-rose-400 animate-pulse' : 'text-[#229ED9]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {stream.status === 'live'
                      ? 'En direct TikTok (lecteur sur page)'
                      : 'Diffusion TikTok intégrée'}
                  </span>
                </div>
                <p className="text-xs text-zinc-300">
                  Lancez le lecteur interne pour regarder {currentBranchName} sans quitter notre
                  site web.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenInternalPlayer(false)}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-opacity ${platformStyle.buttonClass}`}
                >
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Regarder ici</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenInternalPlayer(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>9:16</span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-white/15 bg-[#0e0e12] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
              <Tv className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
              <span>Lecteur TikTok intégré</span>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white cursor-pointer"
              >
                <Maximize2 className="w-3 h-3" aria-hidden="true" />
                <span>Agrandir 9:16</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPlayerOpen(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-600/20 hover:bg-rose-600/35 text-[11px] font-semibold text-rose-200 cursor-pointer"
              >
                <X className="w-3 h-3" aria-hidden="true" />
                <span>Réduire</span>
              </button>
            </div>
          </div>

          {renderEmbedBody()}
        </div>
      )}

      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${stream.title} — Lecteur TikTok interne`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#141418] border border-white/15 p-4 sm:p-5 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-cyan-300 uppercase">TikTok · {currentBranchName}</p>
                <h4 className="text-sm font-bold text-white truncate">{stream.title}</h4>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Fermer le lecteur TikTok"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {renderEmbedBody()}
          </div>
        </div>
      )}
    </>
  );
}

export function BranchLiveCard({
  stream,
  currentBranchName,
  accentColor = '#229ED9',
  onWatchClick,
}: BranchLiveCardProps) {
  const { theme } = usePmbStore();
  const [copiedShare, setCopiedShare] = useState(false);

  const isLight = theme === 'light';
  const isEco = theme === 'eco';
  const isFestive = theme === 'festive';

  const urlCheck = useMemo(
    () => validateLiveSocialUrl(stream.url, stream.platform),
    [stream.url, stream.platform]
  );

  const directStreamCheck = useMemo(
    () => validateDirectStreamUrl(stream.directStreamUrl),
    [stream.directStreamUrl]
  );

  const embedUrl = useMemo(() => {
    if (!urlCheck.valid || !urlCheck.normalizedUrl) return null;
    if (stream.platform === 'youtube') {
      return extractYouTubeEmbedUrl(urlCheck.normalizedUrl);
    }
    if (stream.platform === 'facebook') {
      return extractFacebookEmbedUrl(urlCheck.normalizedUrl);
    }
    return null;
  }, [stream.platform, urlCheck]);

  const tikTokInfo = useMemo(() => {
    if (stream.platform !== 'tiktok' || !urlCheck.valid || !urlCheck.normalizedUrl) return null;
    return extractTikTokEmbedInfo(urlCheck.normalizedUrl);
  }, [stream.platform, urlCheck]);

  if (!urlCheck.valid || !urlCheck.normalizedUrl) {
    return null;
  }

  const safeExternalUrl = urlCheck.normalizedUrl;
  const directStreamUrl =
    directStreamCheck.valid && directStreamCheck.normalizedUrl
      ? directStreamCheck.normalizedUrl
      : null;

  const platformStyle = PLATFORM_STYLE[stream.platform];
  const platformLabel = LIVE_PLATFORM_LABELS[stream.platform];
  const statusInfo = STATUS_STYLE[stream.status];

  const cardSurfaceClass = isLight
    ? 'bg-white border-zinc-200 text-zinc-900 shadow-sm'
    : isEco
      ? 'bg-[#13221b] border-emerald-500/25 text-emerald-50'
      : isFestive
        ? 'bg-[#1f1f22] border-[#C5B358]/35 text-white'
        : 'bg-[#262626]/90 border-white/10 text-white';

  const mutedTextClass = isLight
    ? 'text-zinc-600'
    : isEco
      ? 'text-emerald-200/80'
      : 'text-zinc-300';

  const dividerClass = isLight ? 'border-zinc-200' : 'border-white/10';

  const handleShare = async () => {
    const shareTitle = `${stream.title} — ${currentBranchName}`;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: shareTitle,
          text: stream.description || `${currentBranchName} en direct sur ${platformLabel}`,
          url: safeExternalUrl,
        });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(safeExternalUrl);
        setCopiedShare(true);
        window.setTimeout(() => setCopiedShare(false), 2200);
      }
    } catch {
      // Partage annulé par l'utilisateur ou presse-papiers indisponible
    }
  };

  return (
    <article
      className={`rounded-2xl border overflow-hidden flex flex-col justify-between transition-colors ${cardSurfaceClass}`}
    >
      {/* En-tête de la carte Live */}
      <div className="p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold tracking-wide ${statusInfo.badgeClass}`}
            >
              {statusInfo.pulse && (
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-80" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
                </span>
              )}
              <span>{statusInfo.label}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold ${platformStyle.badgeClass}`}
            >
              <Tv className="w-3 h-3" aria-hidden="true" />
              <span>{platformLabel}</span>
            </span>

            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                isLight ? 'bg-zinc-100 text-zinc-700' : 'bg-white/10 text-zinc-200'
              }`}
            >
              {currentBranchName}
            </span>
          </div>

          <span
            className={`inline-flex items-center gap-1 text-[11px] font-mono-tabular ${mutedTextClass}`}
            title="Nombre de lectures enregistrées"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{stream.watchClicks || 0}</span>
          </span>
        </div>

        <div className="space-y-1">
          <h4 className="text-base sm:text-lg font-bold leading-snug">{stream.title}</h4>
          {stream.description && (
            <p className={`text-xs sm:text-sm leading-relaxed ${mutedTextClass}`}>
              {stream.description}
            </p>
          )}
        </div>
      </div>

      {/* Zone lecteur intelligent multi-niveaux */}
      <div className="px-4 sm:px-5">
        {directStreamUrl ? (
          /* Priorité 1 : Flux direct HLS (.m3u8) / MP4 100 % intégré (zéro redirection) */
          <DirectInlineStreamPlayer
            directUrl={directStreamUrl}
            stream={stream}
            currentBranchName={currentBranchName}
            accentColor={accentColor}
            onStartWatching={() => onWatchClick(stream)}
          />
        ) : stream.platform === 'tiktok' ? (
          /* Priorité 2 & 3 TikTok : Embed officiel sur page ou fallback élégant sans auto-redirection */
          <TikTokInternalPlayer
            stream={stream}
            tikTokInfo={tikTokInfo}
            safeExternalUrl={safeExternalUrl}
            currentBranchName={currentBranchName}
            accentColor={accentColor}
            platformStyle={platformStyle}
            onWatchClick={onWatchClick}
          />
        ) : embedUrl ? (
          /* YouTube / Facebook : Iframe officielle intégrée */
          <div className="space-y-2">
            <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black border border-white/10">
              <iframe
                src={embedUrl}
                title={`${stream.title} — ${platformLabel}`}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="w-full h-full border-0"
              />
            </div>
            <div className="flex items-center justify-end">
              <a
                href={safeExternalUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onWatchClick(stream)}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold hover:underline ${
                  isLight ? 'text-[#0284c7]' : 'text-[#60C6F7]'
                }`}
              >
                <span>Ouvrir sur {platformLabel}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        ) : (
          /* Instagram : Carte Directe */
          <div
            className={`relative rounded-xl overflow-hidden border border-white/15 bg-gradient-to-br ${platformStyle.softBgClass} bg-[#121212]`}
          >
            {stream.thumbnailUrl ? (
              <div className="relative aspect-video">
                <MediaImage
                  src={stream.thumbnailUrl}
                  alt={`Aperçu du direct ${stream.title}`}
                  fallbackTitle={currentBranchName}
                  accentColor={accentColor}
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/20"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-white space-y-0.5">
                    <p className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
                      <span>Diffusion directe sur {platformLabel}</span>
                    </p>
                    <p className="text-[11px] text-zinc-300">{currentBranchName}</p>
                  </div>
                  <a
                    href={safeExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onWatchClick(stream)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-opacity ${platformStyle.buttonClass}`}
                  >
                    <Video className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Regarder le live sur {platformLabel}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-200">
                    <Radio
                      className={`w-4 h-4 ${
                        stream.status === 'live' ? 'text-rose-400 animate-pulse' : 'text-[#229ED9]'
                      }`}
                      aria-hidden="true"
                    />
                    <span>
                      {stream.status === 'live'
                        ? `En direct sur ${platformLabel}`
                        : `Diffusion ${platformLabel}`}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300">
                    Cliquez ci-dessous pour rejoindre la diffusion officielle {currentBranchName}{' '}
                    sur {platformLabel}.
                  </p>
                </div>

                <a
                  href={safeExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onWatchClick(stream)}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-opacity ${platformStyle.buttonClass}`}
                >
                  <Video className="w-4 h-4" aria-hidden="true" />
                  <span>Regarder le live sur {platformLabel}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Pied de carte : J'aime + Partage rapide */}
      <div
        className={`mt-4 px-4 sm:px-5 py-3 border-t flex flex-wrap items-center justify-between gap-2 ${dividerClass}`}
      >
        <LikeButton
          targetType="live"
          targetId={stream.id}
          targetTitle={stream.title}
          branchId={stream.branchId}
          branchName={currentBranchName}
        />

        <button
          type="button"
          onClick={handleShare}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            copiedShare
              ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
              : isLight
                ? 'bg-zinc-100 border-zinc-300 text-zinc-700 hover:bg-zinc-200'
                : 'bg-[#121212]/90 border-white/15 text-zinc-200 hover:border-[#229ED9]/60 hover:text-white'
          }`}
        >
          {copiedShare ? (
            <>
              <Check className="w-3 h-3" aria-hidden="true" />
              <span>Lien copié !</span>
            </>
          ) : (
            <>
              <Share2 className="w-3 h-3" aria-hidden="true" />
              <span>Partager</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}

interface OfficialSocialLinksBarProps {
  pages: BranchSocialPages;
  branchName: string;
}

export function OfficialSocialLinksBar({ pages, branchName }: OfficialSocialLinksBarProps) {
  const { theme } = usePmbStore();
  const isLight = theme === 'light';
  const isEco = theme === 'eco';

  const entries = (['youtube', 'facebook', 'instagram', 'tiktok'] as LivePlatform[])
    .map((platform) => {
      const raw = pages[platform];
      if (!raw) return null;
      const check = validateLiveSocialUrl(raw, platform);
      if (!check.valid || !check.normalizedUrl) return null;
      return {
        platform,
        label: LIVE_PLATFORM_LABELS[platform],
        url: check.normalizedUrl,
        badgeClass: PLATFORM_STYLE[platform].badgeClass,
      };
    })
    .filter(
      (
        item
      ): item is {
        platform: LivePlatform;
        label: string;
        url: string;
        badgeClass: string;
      } => Boolean(item)
    );

  if (entries.length === 0) return null;

  return (
    <div
      className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        isLight
          ? 'bg-zinc-50 border-zinc-200 text-zinc-800'
          : isEco
            ? 'bg-[#0d1712] border-emerald-500/20 text-emerald-50'
            : 'bg-[#121212] border-white/10 text-white'
      }`}
    >
      <div className="space-y-0.5">
        <p className="text-xs font-bold">Chaînes officielles — {branchName}</p>
        <p className={`text-[11px] ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
          Suivez nos réseaux vérifiés pour être alerté dès le début des directs.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {entries.map((entry) => (
          <a
            key={entry.platform}
            href={entry.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-opacity hover:opacity-90 ${entry.badgeClass}`}
          >
            <span>{entry.label}</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        ))}
      </div>
    </div>
  );
}
