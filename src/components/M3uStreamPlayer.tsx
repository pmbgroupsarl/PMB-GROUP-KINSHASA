import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  Heart,
  Maximize2,
  PictureInPicture2,
  Play,
  Radio,
  Sparkles,
  Tv,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { usePmbStore } from '../lib/pmbStore';
import type { M3uStreamItem, StreamStatus } from '../types/m3u';
import { MediaImage } from './MediaImage';

interface M3uStreamPlayerProps {
  streams: M3uStreamItem[];
  getLikeStats: (streamId: string) => { count: number; hasLiked: boolean };
  onToggleLike: (stream: M3uStreamItem) => void;
}

interface SafariVideoElement extends HTMLVideoElement {
  webkitSupportsPresentationMode?: (mode: string) => boolean;
  webkitSetPresentationMode?: (mode: string) => void;
  webkitPresentationMode?: string;
}

const STATUS_BADGES: Record<StreamStatus, { label: string; className: string; pulse?: boolean }> = {
  live: { label: 'EN DIRECT', className: 'bg-rose-600 text-white', pulse: true },
  scheduled: { label: 'Programmé', className: 'bg-amber-500 text-slate-950' },
  replay: { label: 'Replay', className: 'bg-[#229ED9] text-white' },
  offline: { label: 'Hors ligne', className: 'bg-slate-800 text-slate-400' },
};

function isHlsUrl(rawUrl: string): boolean {
  const lower = rawUrl.toLowerCase();
  if (lower.includes('.m3u8')) return true;
  try {
    const parsed = new URL(rawUrl);
    return parsed.pathname.toLowerCase().endsWith('.m3u8');
  } catch {
    return false;
  }
}

function checkBrowserPipSupport(): boolean {
  if (typeof document === 'undefined') return false;
  const standard =
    'pictureInPictureEnabled' in document && Boolean(document.pictureInPictureEnabled);
  const testVideo = document.createElement('video') as SafariVideoElement;
  const safari = Boolean(testVideo.webkitSupportsPresentationMode?.('picture-in-picture'));
  return standard || safari;
}

interface StreamCardProps {
  stream: M3uStreamItem;
  isSelected: boolean;
  isPipHere: boolean;
  canPip: boolean;
  likeCount: number;
  hasLiked: boolean;
  onSelect: (stream: M3uStreamItem) => void;
  onLaunchPip: (stream: M3uStreamItem) => void;
  onToggleLike: (stream: M3uStreamItem) => void;
}

const StreamHoverCard: React.FC<StreamCardProps> = ({
  stream,
  isSelected,
  isPipHere,
  canPip,
  likeCount,
  hasLiked,
  onSelect,
  onLaunchPip,
  onToggleLike,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);

  const destroyHls = () => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
  };

  const stopPreview = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    const video = videoRef.current;
    if (video) {
      video.pause();
    }
    setIsPreviewing(false);
  };

  const startPreview = () => {
    if (stream.status === 'offline') return;
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
    }

    hoverTimerRef.current = window.setTimeout(() => {
      const video = videoRef.current;
      if (!video) return;

      const isHls = isHlsUrl(stream.url);
      if (isHls && Hls.isSupported()) {
        if (!hlsRef.current) {
          const hls = new Hls({
            maxBufferLength: 8,
            maxMaxBufferLength: 16,
            enableWorker: true,
          });
          hls.loadSource(stream.url);
          hls.attachMedia(video);
          hlsRef.current = hls;
        }
      } else if (!video.src) {
        video.src = stream.url;
      }

      video.muted = true;
      video
        .play()
        .then(() => setIsPreviewing(true))
        .catch(() => setIsPreviewing(false));
    }, 200);
  };

  useEffect(() => {
    destroyHls();
    setIsPreviewing(false);
    return () => {
      stopPreview();
      destroyHls();
    };
  }, [stream.url]);

  const badge = STATUS_BADGES[stream.status];

  return (
    <article
      onMouseEnter={startPreview}
      onMouseLeave={stopPreview}
      className={`group rounded-2xl border bg-[#0b0d12] text-white overflow-hidden shadow-lg transition-all duration-300 ${
        isSelected
          ? 'border-amber-400 shadow-amber-500/20 ring-1 ring-amber-400/50'
          : 'border-white/10 hover:border-amber-400/70 hover:shadow-amber-500/15'
      }`}
    >
      {/* Zone Vidéo Hover-to-Play */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`Lire ${stream.title} avec le son`}
        onClick={() => onSelect(stream)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(stream);
          }
        }}
        className="relative aspect-video w-full overflow-hidden bg-slate-950 cursor-pointer"
      >
        {!isPreviewing && stream.logoUrl && (
          <MediaImage
            src={stream.logoUrl}
            alt={stream.title}
            fallbackTitle={stream.title}
            accentColor="#A855F7"
            className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-500 pointer-events-none"
          />
        )}

        <video
          ref={videoRef}
          muted
          playsInline
          disablePictureInPicture
          preload="none"
          poster={stream.logoUrl}
          className={`relative z-[1] w-full h-full object-cover transition-transform duration-500 ${
            isPreviewing ? 'scale-105 opacity-100' : stream.logoUrl ? 'opacity-0' : 'opacity-90'
          }`}
        />

        <div
          aria-hidden="true"
          className="absolute inset-0 z-[2] bg-gradient-to-t from-black/80 via-black/15 to-black/35 pointer-events-none"
        />

        {/* Overlay badges */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 z-10">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
          >
            {badge.pulse && (
              <span className="h-2 w-2 rounded-full bg-white animate-pulse" aria-hidden="true" />
            )}
            {badge.label}
          </span>
          {stream.group && (
            <span className="rounded-full bg-black/70 backdrop-blur px-2 py-0.5 text-[10px] font-medium text-slate-200 border border-white/10">
              {stream.group}
            </span>
          )}
          {isPipHere && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-slate-950">
              <PictureInPicture2 className="w-2.5 h-2.5" aria-hidden="true" />
              <span>PiP</span>
            </span>
          )}
        </div>

        {/* Raccourci PiP direct sur la carte */}
        {canPip && stream.status !== 'offline' && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onLaunchPip(stream);
            }}
            title={`Ouvrir ${stream.title} en fenêtre flottante Picture-in-Picture`}
            aria-label={`Ouvrir ${stream.title} en mode Picture-in-Picture`}
            className={`absolute top-3 right-3 z-20 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold backdrop-blur border transition cursor-pointer ${
              isPipHere
                ? 'bg-amber-500 border-amber-400 text-slate-950'
                : 'bg-black/70 border-white/20 text-slate-100 hover:bg-amber-500 hover:border-amber-400 hover:text-slate-950'
            }`}
          >
            <PictureInPicture2 className="w-3 h-3" aria-hidden="true" />
            <span>PiP</span>
          </button>
        )}

        {/* Icône lecture centrale quand pas en aperçu */}
        {!isPreviewing && stream.status !== 'offline' && (
          <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
            <span className="w-11 h-11 rounded-full bg-black/65 border border-white/25 flex items-center justify-center text-white group-hover:scale-110 group-hover:bg-amber-500 group-hover:text-black transition-all">
              <Play className="w-5 h-5 fill-current ml-0.5" aria-hidden="true" />
            </span>
          </div>
        )}

        {/* Indicateur d'aperçu actif */}
        <div className="absolute bottom-3 right-3 z-10">
          <span
            className={`rounded-md px-2 py-1 text-[10px] font-semibold backdrop-blur transition-opacity ${
              isPreviewing
                ? 'bg-emerald-600/90 text-white opacity-100'
                : 'bg-black/70 text-slate-200 opacity-85 group-hover:opacity-100'
            }`}
          >
            {isPreviewing
              ? 'Aperçu en direct • Cliquer pour le son'
              : stream.status === 'offline'
                ? 'Flux hors ligne'
                : 'Survolez pour prévisualiser'}
          </span>
        </div>
      </div>

      {/* Infos & Like */}
      <div className="p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h4 className="text-sm font-bold text-white truncate">{stream.title}</h4>
          <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5">
            <Tv className="w-3 h-3 text-purple-400 shrink-0" aria-hidden="true" />
            <span className="truncate">PMB Event · Streaming Direct</span>
          </p>
        </div>

        <button
          type="button"
          aria-pressed={hasLiked}
          aria-label={`${hasLiked ? 'Retirer J’aime' : 'Aimer'} ${stream.title}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleLike(stream);
          }}
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
            hasLiked
              ? 'bg-rose-600 border-rose-500 text-white'
              : 'bg-slate-900 border-white/15 text-slate-200 hover:bg-rose-600/20 hover:border-rose-500/50 hover:text-rose-300'
          }`}
        >
          <Heart
            className={`w-3.5 h-3.5 ${hasLiked ? 'fill-white text-white' : ''}`}
            aria-hidden="true"
          />
          <span className="font-mono-tabular">{likeCount}</span>
        </button>
      </div>
    </article>
  );
};

export const M3uStreamPlayer: React.FC<M3uStreamPlayerProps> = ({
  streams,
  getLikeStats,
  onToggleLike,
}) => {
  const { theme } = usePmbStore();
  const activeStreams = useMemo(
    () =>
      [...streams]
        .filter((s) => s.branchId === 'pmb-event' && s.isActive)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [streams]
  );

  const [selectedStreamId, setSelectedStreamId] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isPipActive, setIsPipActive] = useState(false);
  const [isPipSupported, setIsPipSupported] = useState<boolean>(checkBrowserPipSupport);
  const [pipNotice, setPipNotice] = useState<string | null>(null);
  const [qualityLabel, setQualityLabel] = useState<string>('HD / Auto');
  const [streamError, setStreamError] = useState<string | null>(null);

  const mainVideoRef = useRef<HTMLVideoElement | null>(null);
  const mainHlsRef = useRef<Hls | null>(null);
  const pendingPipRef = useRef<boolean>(false);

  const selectedStream = useMemo(
    () => activeStreams.find((s) => s.id === selectedStreamId) ?? null,
    [activeStreams, selectedStreamId]
  );

  const enterPipOnVideo = useCallback(async (video: SafariVideoElement): Promise<boolean> => {
    if (typeof document === 'undefined') return false;
    try {
      if (document.pictureInPictureElement === video) {
        return true;
      }
      if (typeof video.requestPictureInPicture === 'function') {
        video.disablePictureInPicture = false;
        await video.requestPictureInPicture();
        setPipNotice(null);
        return true;
      }
      if (
        video.webkitSupportsPresentationMode?.('picture-in-picture') &&
        video.webkitSetPresentationMode
      ) {
        video.webkitSetPresentationMode('picture-in-picture');
        setPipNotice(null);
        return true;
      }
    } catch {
      setPipNotice(
        'Le navigateur attend le chargement complet du flux vidéo ou bloque le mode PiP automatique.'
      );
    }
    return false;
  }, []);

  const exitPipIfActive = useCallback(async () => {
    if (typeof document === 'undefined') return;
    const video = mainVideoRef.current as SafariVideoElement | null;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (
        video?.webkitPresentationMode === 'picture-in-picture' &&
        video.webkitSetPresentationMode
      ) {
        video.webkitSetPresentationMode('inline');
      }
    } catch {
      // Fermeture PiP silencieuse
    }
  }, []);

  const handleTogglePip = useCallback(async () => {
    const video = mainVideoRef.current as SafariVideoElement | null;
    if (!video || typeof document === 'undefined') return;

    setPipNotice(null);

    if (
      document.pictureInPictureElement === video ||
      video.webkitPresentationMode === 'picture-in-picture'
    ) {
      pendingPipRef.current = false;
      await exitPipIfActive();
      return;
    }

    if (video.readyState < 1) {
      pendingPipRef.current = true;
      setPipNotice('Activation du mode Picture-in-Picture dès le chargement du flux...');
      video.play().catch(() => {});
      return;
    }

    await enterPipOnVideo(video);
  }, [enterPipOnVideo, exitPipIfActive]);

  // Chargement HLS / MP4 dans le lecteur principal
  useEffect(() => {
    const video = mainVideoRef.current as SafariVideoElement | null;
    if (!selectedStream || !video) return;

    setStreamError(null);
    setPipNotice(null);
    setQualityLabel('Chargement...');

    if (mainHlsRef.current) {
      mainHlsRef.current.destroy();
      mainHlsRef.current = null;
    }

    const triggerPendingPip = () => {
      if (!pendingPipRef.current) return;
      pendingPipRef.current = false;
      void enterPipOnVideo(video);
    };

    video.addEventListener('loadedmetadata', triggerPendingPip, { once: true });
    video.addEventListener('canplay', triggerPendingPip, { once: true });

    const isHls = isHlsUrl(selectedStream.url);

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true });
      hls.loadSource(selectedStream.url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, (_evt, data) => {
        const maxHeight =
          data.levels && data.levels.length > 0
            ? Math.max(...data.levels.map((l) => l.height || 0))
            : 0;
        setQualityLabel(maxHeight > 0 ? `HLS ${maxHeight}p` : 'HLS Auto');
        video.muted = isMuted;
        video
          .play()
          .then(() => {
            if (pendingPipRef.current && video.readyState >= 1) {
              triggerPendingPip();
            }
          })
          .catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) {
          pendingPipRef.current = false;
          setStreamError(
            'Flux temporairement indisponible ou protégé par la source distante.'
          );
        }
      });
      mainHlsRef.current = hls;
    } else {
      setQualityLabel(isHls ? 'HLS Natif' : 'Flux Direct');
      video.src = selectedStream.url;
      video.muted = isMuted;
      video
        .play()
        .then(() => {
          if (pendingPipRef.current && video.readyState >= 1) {
            triggerPendingPip();
          }
        })
        .catch(() => {});
    }

    return () => {
      video.removeEventListener('loadedmetadata', triggerPendingPip);
      video.removeEventListener('canplay', triggerPendingPip);
      if (mainHlsRef.current) {
        mainHlsRef.current.destroy();
        mainHlsRef.current = null;
      }
    };
  }, [selectedStream, enterPipOnVideo]);

  useEffect(() => {
    if (mainVideoRef.current) {
      mainVideoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  // Synchronisation événements natifs Picture-in-Picture + Media Session API
  useEffect(() => {
    const video = mainVideoRef.current as SafariVideoElement | null;

    if (!selectedStream || !video || typeof document === 'undefined') {
      setIsPipActive(false);
      setIsPipSupported(checkBrowserPipSupport());
      return;
    }

    const standardSupported =
      'pictureInPictureEnabled' in document &&
      Boolean(document.pictureInPictureEnabled) &&
      typeof video.requestPictureInPicture === 'function';
    const safariSupported = Boolean(
      video.webkitSupportsPresentationMode?.('picture-in-picture')
    );
    setIsPipSupported(standardSupported || safariSupported);
    setIsPipActive(
      document.pictureInPictureElement === video ||
        video.webkitPresentationMode === 'picture-in-picture'
    );

    const onEnterPip = () => {
      setIsPipActive(true);
      setPipNotice(null);
    };
    const onLeavePip = () => {
      setIsPipActive(false);
      pendingPipRef.current = false;
    };
    const onSafariModeChange = () => {
      setIsPipActive(video.webkitPresentationMode === 'picture-in-picture');
    };

    video.addEventListener('enterpictureinpicture', onEnterPip);
    video.addEventListener('leavepictureinpicture', onLeavePip);
    video.addEventListener('webkitpresentationmodechanged', onSafariModeChange);

    // Media Session API : contrôles dans la fenêtre flottante PiP & système
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: selectedStream.title,
          artist: selectedStream.group || 'PMB Event · Streaming Direct',
          album: 'PMB GROUP SARL — Kinshasa',
          artwork: selectedStream.logoUrl
            ? [{ src: selectedStream.logoUrl, sizes: '512x512', type: 'image/jpeg' }]
            : [],
        });

        navigator.mediaSession.setActionHandler('play', () => {
          video.play().catch(() => {});
        });
        navigator.mediaSession.setActionHandler('pause', () => {
          video.pause();
        });

        if (activeStreams.length > 1) {
          const idx = activeStreams.findIndex((s) => s.id === selectedStream.id);
          navigator.mediaSession.setActionHandler('previoustrack', () => {
            const prevIdx = (idx - 1 + activeStreams.length) % activeStreams.length;
            setSelectedStreamId(activeStreams[prevIdx].id);
          });
          navigator.mediaSession.setActionHandler('nexttrack', () => {
            const nextIdx = (idx + 1) % activeStreams.length;
            setSelectedStreamId(activeStreams[nextIdx].id);
          });
        } else {
          navigator.mediaSession.setActionHandler('previoustrack', null);
          navigator.mediaSession.setActionHandler('nexttrack', null);
        }
      } catch {
        // MediaSession non disponible dans certains environnements sandboxés
      }
    }

    return () => {
      video.removeEventListener('enterpictureinpicture', onEnterPip);
      video.removeEventListener('leavepictureinpicture', onLeavePip);
      video.removeEventListener('webkitpresentationmodechanged', onSafariModeChange);
    };
  }, [selectedStream, activeStreams]);

  // Raccourci clavier "P" pour basculer le mode Picture-in-Picture lorsque le lecteur est ouvert
  useEffect(() => {
    if (!selectedStream || !isPipSupported) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        void handleTogglePip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedStream, isPipSupported, handleTogglePip]);

  // Nettoyage propre si le composant se démonte pendant une session PiP
  useEffect(() => {
    return () => {
      if (
        typeof document !== 'undefined' &&
        document.pictureInPictureElement &&
        document.pictureInPictureElement === mainVideoRef.current
      ) {
        document.exitPictureInPicture().catch(() => {});
      }
      if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
        try {
          navigator.mediaSession.setActionHandler('play', null);
          navigator.mediaSession.setActionHandler('pause', null);
          navigator.mediaSession.setActionHandler('previoustrack', null);
          navigator.mediaSession.setActionHandler('nexttrack', null);
        } catch {
          // Ignorer
        }
      }
    };
  }, []);

  if (activeStreams.length === 0) {
    return null;
  }

  const liveCount = activeStreams.filter((s) => s.status === 'live').length;
  const isLight = theme === 'light';

  const handleFullscreen = () => {
    const video = mainVideoRef.current;
    if (video?.requestFullscreen) {
      video.requestFullscreen().catch(() => {});
    }
  };

  const handleLaunchPipFromCard = async (stream: M3uStreamItem) => {
    if (selectedStream?.id === stream.id) {
      await handleTogglePip();
      return;
    }
    pendingPipRef.current = true;
    setSelectedStreamId(stream.id);
  };

  const handleCloseMainPlayer = () => {
    pendingPipRef.current = false;
    void exitPipIfActive();
    setSelectedStreamId(null);
  };

  return (
    <section
      aria-label="Streaming Live & Playlists M3U — PMB Event"
      className={`rounded-3xl p-5 sm:p-7 border shadow-2xl space-y-5 ${
        isLight
          ? 'bg-gradient-to-br from-slate-900 via-slate-950 to-zinc-950 border-slate-300 text-white'
          : 'bg-gradient-to-br from-[#0b0d14] via-[#121521] to-[#0a0b10] border-purple-500/30 text-white'
      }`}
    >
      {/* En-tête Cinéma PMB Event */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-400">
              {liveCount > 0 ? (
                <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" aria-hidden="true" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              )}
              <span>Espace Streaming Exclusif · PMB Event</span>
            </span>
            {liveCount > 0 && (
              <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold">
                {liveCount} EN DIRECT
              </span>
            )}
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-white mt-1">
            Directs &amp; Playlists M3U — PMB Event
          </h3>
        </div>

        <span className="text-xs text-slate-300 font-mono-tabular bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg">
          {activeStreams.length} chaîne{activeStreams.length > 1 ? 's' : ''} / flux
        </span>
      </div>

      {/* Lecteur Cinéma Principal (ouvert au clic sur une carte) */}
      {selectedStream && (
        <div className="rounded-2xl overflow-hidden border border-amber-500/45 bg-black shadow-2xl">
          <div className="relative aspect-video w-full bg-black">
            <video
              ref={mainVideoRef}
              controls
              playsInline
              disablePictureInPicture={false}
              className="w-full h-full object-contain bg-black"
            />
            {isPipActive && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-slate-950/90 p-5 text-center">
                <span className="w-12 h-12 rounded-full bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
                  <PictureInPicture2 className="w-6 h-6" aria-hidden="true" />
                </span>
                <div className="space-y-1 max-w-md">
                  <p className="text-sm sm:text-base font-bold text-white">
                    Lecture en fenêtre flottante (Picture-in-Picture)
                  </p>
                  <p className="text-xs text-slate-300">
                    Vous pouvez continuer à naviguer sur le portail PMB GROUP SARL tout en gardant
                    ce direct affiché à l’écran.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void exitPipIfActive()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer transition-colors"
                >
                  <PictureInPicture2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ramener dans le lecteur</span>
                </button>
              </div>
            )}
            {streamError && (
              <div className="absolute inset-x-4 bottom-16 z-20 rounded-lg bg-rose-950/90 border border-rose-500/50 px-3.5 py-2 text-xs text-rose-200">
                {streamError}
              </div>
            )}
            {pipNotice && !streamError && (
              <div className="absolute inset-x-4 top-4 z-20 rounded-lg bg-amber-950/90 border border-amber-500/45 px-3.5 py-2 text-xs text-amber-200">
                {pipNotice}
              </div>
            )}
          </div>

          <div className="p-4 sm:p-5 bg-[#0f111a] border-t border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      STATUS_BADGES[selectedStream.status].className
                    }`}
                  >
                    {STATUS_BADGES[selectedStream.status].label}
                  </span>
                  <span className="rounded-md bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 text-[10px] font-mono-tabular text-emerald-300">
                    {qualityLabel}
                  </span>
                  {isPipActive && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 border border-amber-400/40 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                      <PictureInPicture2 className="w-3 h-3" aria-hidden="true" />
                      <span>PiP actif</span>
                    </span>
                  )}
                </div>
                <h4 className="text-base sm:text-lg font-bold text-white mt-1">
                  {selectedStream.title}
                </h4>
                <p className="text-xs text-slate-400">
                  Lecture active · {selectedStream.group || 'Direct PMB Event'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(() => {
                  const { count, hasLiked } = getLikeStats(selectedStream.id);
                  return (
                    <button
                      type="button"
                      onClick={() => onToggleLike(selectedStream)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                        hasLiked
                          ? 'bg-rose-600 border-rose-500 text-white'
                          : 'bg-slate-800 border-white/15 text-slate-200 hover:text-rose-300'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${hasLiked ? 'fill-white' : ''}`} />
                      <span>J’aime ({count})</span>
                    </button>
                  );
                })()}

                <button
                  type="button"
                  onClick={() => setIsMuted((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-semibold text-white cursor-pointer"
                >
                  {isMuted ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                      <span>Activer le son</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                      <span>Son actif</span>
                    </>
                  )}
                </button>

                {isPipSupported && (
                  <button
                    type="button"
                    aria-pressed={isPipActive}
                    onClick={() => void handleTogglePip()}
                    title="Afficher la vidéo dans une fenêtre flottante Picture-in-Picture (raccourci : P)"
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      isPipActive
                        ? 'bg-amber-500 border-amber-400 text-slate-950'
                        : 'bg-slate-800 hover:bg-slate-700 border-white/10 text-white'
                    }`}
                  >
                    <PictureInPicture2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isPipActive ? 'Quitter PiP' : 'Mode PiP'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleFullscreen}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-semibold text-white cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Plein écran</span>
                </button>

                <button
                  type="button"
                  onClick={handleCloseMainPlayer}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-xs font-semibold text-rose-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Fermer</span>
                </button>
              </div>
            </div>

            {/* Sélecteur rapide de chaîne dans la playlist */}
            {activeStreams.length > 1 && (
              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400 mr-1 flex items-center gap-1">
                  <Radio className="w-3 h-3 text-amber-400" aria-hidden="true" />
                  Chaînes :
                </span>
                {activeStreams.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedStreamId(ch.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      ch.id === selectedStream.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {ch.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Grille des flux M3U avec aperçu au survol (debounce 200ms) + raccourci PiP */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {activeStreams.map((stream) => {
          const { count, hasLiked } = getLikeStats(stream.id);
          return (
            <StreamHoverCard
              key={stream.id}
              stream={stream}
              isSelected={selectedStream?.id === stream.id}
              isPipHere={isPipActive && selectedStream?.id === stream.id}
              canPip={isPipSupported}
              likeCount={count}
              hasLiked={hasLiked}
              onSelect={(clicked) => setSelectedStreamId(clicked.id)}
              onLaunchPip={(clicked) => void handleLaunchPipFromCard(clicked)}
              onToggleLike={onToggleLike}
            />
          );
        })}
      </div>
    </section>
  );
};
