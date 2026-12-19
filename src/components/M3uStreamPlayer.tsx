import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertCircle,
  Cast,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  Headphones,
  Heart,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Minimize2,
  Move,
  Pause,
  PictureInPicture2,
  Play,
  Radio,
  RefreshCw,
  Repeat,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  Tv,
  Volume2,
  VolumeX,
  WifiOff,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { M3uStreamItem, StreamStatus } from '../types/m3u';
import { usePmbStore } from '../lib/pmbStore';
import { MediaImage } from './MediaImage';

export type MediaKind = 'hls' | 'video' | 'audio' | 'image';

interface M3uStreamPlayerProps {
  streams: M3uStreamItem[];
  getLikeStats: (streamId: string) => { count: number; hasLiked: boolean };
  onToggleLike: (stream: M3uStreamItem) => void;
}

type WebkitPresentationMode = 'inline' | 'picture-in-picture' | 'fullscreen';

interface ExtendedVideoElement extends HTMLVideoElement {
  webkitSupportsPresentationMode?: (mode: WebkitPresentationMode) => boolean;
  webkitSetPresentationMode?: (mode: WebkitPresentationMode) => void;
  webkitPresentationMode?: WebkitPresentationMode;
}

const AIRPLAY_ATTRS = {
  'x-webkit-airplay': 'allow',
} as React.HTMLAttributes<HTMLMediaElement>;

type FloatingCorner = 'bottom-right' | 'bottom-left' | 'top-left' | 'top-right';
type ReconnectStatus = 'idle' | 'reconnecting' | 'recovering_codec' | 'failed';

const FLOATING_CORNER_ORDER: FloatingCorner[] = [
  'bottom-right',
  'bottom-left',
  'top-left',
  'top-right',
];

const FLOATING_CORNER_CLASSES: Record<FloatingCorner, string> = {
  'bottom-right': 'bottom-4 right-4',
  'bottom-left': 'bottom-4 left-4',
  'top-left': 'top-20 left-4',
  'top-right': 'top-20 right-4',
};

const MAX_RECONNECT_ATTEMPTS = 6;
const MAX_MEDIA_RECOVERY_ATTEMPTS = 3;

function getReconnectDelayMs(attempt: number): number {
  return Math.min(Math.round(1500 * Math.pow(1.6, Math.max(0, attempt - 1))), 15000);
}

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
const ZOOM_LEVELS = [1, 1.5, 2] as const;
const ZOOM_SCALE_CLASS: Record<(typeof ZOOM_LEVELS)[number], string> = {
  1: 'scale-100',
  1.5: 'scale-150',
  2: 'scale-[2]',
};

const STATUS_CONFIG: Record<StreamStatus, { label: string; badgeClass: string; pulse?: boolean }> = {
  live: {
    label: 'EN DIRECT',
    badgeClass: 'bg-rose-600 text-white',
    pulse: true,
  },
  scheduled: {
    label: 'Programmé',
    badgeClass: 'bg-amber-500/90 text-slate-950',
  },
  replay: {
    label: 'Replay',
    badgeClass: 'bg-sky-600 text-white',
  },
  offline: {
    label: 'Hors ligne',
    badgeClass: 'bg-slate-600 text-slate-200',
  },
};

const MEDIA_KIND_CONFIG: Record<
  MediaKind,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  hls: {
    label: 'IPTV / Live',
    shortLabel: 'HLS',
    badgeClass: 'bg-rose-500/20 text-rose-200 border border-rose-400/30',
  },
  video: {
    label: 'Vidéo',
    shortLabel: 'Vidéo',
    badgeClass: 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/30',
  },
  audio: {
    label: 'Audio',
    shortLabel: 'Audio',
    badgeClass: 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30',
  },
  image: {
    label: 'Image',
    shortLabel: 'Image',
    badgeClass: 'bg-amber-500/20 text-amber-200 border border-amber-400/30',
  },
};

export function detectMediaKind(url: string): MediaKind {
  const cleanUrl = url.trim().toLowerCase();
  const basePath = cleanUrl.split('?')[0].split('#')[0];

  if (cleanUrl.includes('.m3u8') || cleanUrl.includes('.m3u')) {
    return 'hls';
  }
  if (/\.(mp3|wav|ogg|aac|m4a)$/.test(basePath)) {
    return 'audio';
  }
  if (/\.(jpe?g|png|webp|gif)$/.test(basePath)) {
    return 'image';
  }
  return 'video';
}

function getStreamGroup(stream: M3uStreamItem): string {
  const trimmed = stream.group?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : 'Direct';
}

function checkPipSupport(): boolean {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return false;
  }
  if (Boolean(document.pictureInPictureEnabled)) {
    return true;
  }
  const probe = document.createElement('video') as ExtendedVideoElement;
  return Boolean(
    typeof probe.webkitSupportsPresentationMode === 'function' &&
      probe.webkitSupportsPresentationMode('picture-in-picture')
  );
}

function isVideoInPip(video: ExtendedVideoElement | null): boolean {
  if (!video) return false;
  if (typeof document !== 'undefined' && document.pictureInPictureElement === video) {
    return true;
  }
  return video.webkitPresentationMode === 'picture-in-picture';
}

function renderMediaKindIcon(kind: MediaKind, className = 'w-3.5 h-3.5') {
  switch (kind) {
    case 'hls':
      return <Radio className={className} />;
    case 'video':
      return <Film className={className} />;
    case 'audio':
      return <Headphones className={className} />;
    case 'image':
      return <ImageIcon className={className} />;
  }
}

interface StreamHoverCardProps {
  stream: M3uStreamItem;
  isSelected: boolean;
  isPipActiveOnThis: boolean;
  isPipSupported: boolean;
  likeCount: number;
  hasLiked: boolean;
  onSelect: (stream: M3uStreamItem) => void;
  onQuickPip: (stream: M3uStreamItem) => void;
  onToggleLike: (stream: M3uStreamItem) => void;
}

const StreamHoverCard: React.FC<StreamHoverCardProps> = ({
  stream,
  isSelected,
  isPipActiveOnThis,
  isPipSupported,
  likeCount,
  hasLiked,
  onSelect,
  onQuickPip,
  onToggleLike,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [previewError, setPreviewError] = useState(false);

  const mediaKind = useMemo(() => detectMediaKind(stream.url), [stream.url]);
  const isPlayableVideo = mediaKind === 'hls' || mediaKind === 'video';
  const groupLabel = getStreamGroup(stream);
  const statusMeta = STATUS_CONFIG[stream.status] ?? STATUS_CONFIG.live;
  const kindMeta = MEDIA_KIND_CONFIG[mediaKind];

  const cleanupPreview = useCallback(() => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    const video = videoRef.current;
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    setIsPreviewPlaying(false);
  }, []);

  useEffect(() => {
    return () => {
      cleanupPreview();
    };
  }, [cleanupPreview]);

  const handleMouseEnter = () => {
    if (!isPlayableVideo || stream.status === 'offline') return;
    setIsHovering(true);
    setPreviewError(false);

    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
    }

    hoverTimerRef.current = window.setTimeout(() => {
      const video = videoRef.current;
      if (!video) return;

      video.muted = true;
      video.playsInline = true;

      if (mediaKind === 'hls') {
        if (Hls.isSupported()) {
          if (hlsRef.current) {
            hlsRef.current.destroy();
          }
          const hls = new Hls({
            enableWorker: true,
            lowLatencyMode: true,
            maxBufferLength: 6,
            startLevel: -1,
          });
          hlsRef.current = hls;
          hls.loadSource(stream.url);
          hls.attachMedia(video);
          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            video
              .play()
              .then(() => setIsPreviewPlaying(true))
              .catch(() => setPreviewError(true));
          });
          hls.on(Hls.Events.ERROR, (_evt, data) => {
            if (data.fatal) {
              setPreviewError(true);
              hls.destroy();
              hlsRef.current = null;
            }
          });
        } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
          video.src = stream.url;
          video
            .play()
            .then(() => setIsPreviewPlaying(true))
            .catch(() => setPreviewError(true));
        } else {
          setPreviewError(true);
        }
      } else {
        video.src = stream.url;
        video
          .play()
          .then(() => setIsPreviewPlaying(true))
          .catch(() => setPreviewError(true));
      }
    }, 200);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    cleanupPreview();
  };

  const handleLikeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleLike(stream);
  };

  const handlePipClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onQuickPip(stream);
  };

  return (
    <article
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={() => onSelect(stream)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(stream);
        }
      }}
      className={`group relative rounded-2xl overflow-hidden border transition-all duration-300 cursor-pointer bg-[#121521] flex flex-col ${
        isSelected
          ? 'border-amber-400 ring-2 ring-amber-400/40 shadow-xl shadow-amber-950/30'
          : 'border-white/10 hover:border-amber-400/60 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/40'
      }`}
    >
      {/* Visual thumbnail / preview area */}
      <div className="relative aspect-video w-full overflow-hidden bg-[#0b0d14]">
        {mediaKind === 'image' ? (
          <MediaImage
            src={stream.url}
            alt={stream.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : mediaKind === 'audio' ? (
          <div className="relative w-full h-full flex items-center justify-center bg-gradient-to-br from-emerald-950 via-[#0f1422] to-[#0b0d14]">
            {stream.logoUrl ? (
              <MediaImage
                src={stream.logoUrl}
                alt={stream.title}
                className="absolute inset-0 w-full h-full object-cover opacity-35 transition-transform duration-500 group-hover:scale-105"
              />
            ) : null}
            <div className="relative z-10 flex flex-col items-center gap-2 text-center px-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shadow-lg">
                <Headphones className="w-6 h-6" />
              </div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
                Flux Audio
              </span>
            </div>
          </div>
        ) : (
          <>
            {stream.logoUrl ? (
              <MediaImage
                src={stream.logoUrl}
                alt={stream.title}
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                  isPreviewPlaying ? 'opacity-0' : 'opacity-100 group-hover:scale-105'
                }`}
              />
            ) : (
              <div
                className={`absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-[#131727] to-[#0b0d14] transition-opacity duration-300 ${
                  isPreviewPlaying ? 'opacity-0' : 'opacity-100'
                }`}
              >
                <Tv className="w-9 h-9 text-amber-400/70 mb-1.5" />
                <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                  {kindMeta.label}
                </span>
              </div>
            )}

            <video
              ref={videoRef}
              muted
              playsInline
              disablePictureInPicture
              poster={stream.logoUrl}
              className={`relative z-10 w-full h-full object-cover transition-opacity duration-300 ${
                isPreviewPlaying ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {isHovering && !isPreviewPlaying && !previewError && stream.status !== 'offline' && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 backdrop-blur-[1px]">
                <span className="px-3 py-1 rounded-full bg-black/75 border border-white/15 text-[11px] text-amber-200 font-medium">
                  Aperçu…
                </span>
              </div>
            )}

            {!isPreviewPlaying && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-colors">
                <div className="w-11 h-11 rounded-full bg-black/65 border border-white/25 text-white flex items-center justify-center shadow-xl group-hover:scale-110 group-hover:bg-amber-500 group-hover:text-slate-950 group-hover:border-amber-300 transition-all">
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                </div>
              </div>
            )}
          </>
        )}

        {/* Top badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 z-30 flex items-start justify-between gap-2 pointer-events-none">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide shadow ${statusMeta.badgeClass}`}
            >
              {statusMeta.pulse && (
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              )}
              {statusMeta.label}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold backdrop-blur-sm ${kindMeta.badgeClass}`}
            >
              {renderMediaKindIcon(mediaKind, 'w-3 h-3')}
              {kindMeta.shortLabel}
            </span>
          </div>

          {isPipActiveOnThis && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-600 text-white shadow">
              <PictureInPicture2 className="w-3 h-3" />
              PiP actif
            </span>
          )}
        </div>

        {/* Bottom quick actions on hover */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 z-30 flex items-center justify-between gap-2">
          <span className="px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-sm border border-white/10 text-[10px] font-medium text-slate-200 truncate max-w-[65%]">
            {groupLabel}
          </span>

          {isPlayableVideo && stream.status !== 'offline' && (
            <button
              type="button"
              onClick={handlePipClick}
              title={
                isPipActiveOnThis
                  ? 'Quitter le mode PiP'
                  : isPipSupported
                  ? 'Ouvrir en fenêtre flottante (PiP)'
                  : 'Ouvrir en mini-lecteur flottant'
              }
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold backdrop-blur-sm border transition-colors ${
                isPipActiveOnThis
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-black/70 text-white border-white/20 hover:bg-amber-500 hover:text-slate-950 hover:border-amber-300'
              }`}
            >
              <PictureInPicture2 className="w-3 h-3" />
              PiP
            </button>
          )}
        </div>
      </div>

      {/* Card footer */}
      <div className="p-3.5 flex items-center justify-between gap-3 flex-1">
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-white truncate group-hover:text-amber-300 transition-colors">
            {stream.title}
          </h4>
          <p className="text-[11px] text-slate-400 mt-0.5 truncate">
            {isSelected ? 'En cours de lecture' : `${kindMeta.label} • ${groupLabel}`}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLikeClick}
          aria-label={`J'aime ${stream.title}`}
          className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
            hasLiked
              ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
              : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10 hover:text-white'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${hasLiked ? 'fill-current' : ''}`} />
          <span>{likeCount}</span>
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

  // Strict isolation: exclusively active PMB Event streams
  const activeStreams = useMemo(() => {
    return streams
      .filter((s) => s.branchId === 'pmb-event' && s.isActive)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [streams]);

  const [selectedStreamId, setSelectedStreamId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const [qualityLabel, setQualityLabel] = useState<string>('Flux Direct');
  const [streamError, setStreamError] = useState<string | null>(null);
  const [isLoadingStream, setIsLoadingStream] = useState(false);

  // Resilient HLS & network reconnection state
  const [reconnectStatus, setReconnectStatus] = useState<ReconnectStatus>('idle');
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const [reconnectCountdown, setReconnectCountdown] = useState(0);
  const [isBrowserOffline, setIsBrowserOffline] = useState<boolean>(
    () => (typeof navigator !== 'undefined' ? !navigator.onLine : false)
  );
  const [manualReloadNonce, setManualReloadNonce] = useState(0);

  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [isLooping, setIsLooping] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPipSupported, setIsPipSupported] = useState<boolean>(false);
  const [isPipActive, setIsPipActive] = useState(false);
  const [pendingPip, setPendingPip] = useState(false);

  // Universal in-app floating mini-player PiP state
  const [isFloatingMode, setIsFloatingMode] = useState(false);
  const [floatingCorner, setFloatingCorner] = useState<FloatingCorner>('bottom-right');

  const [castMessage, setCastMessage] = useState<string | null>(null);
  const castTimerRef = useRef<number | null>(null);

  // Image viewer state
  const [imageZoom, setImageZoom] = useState<(typeof ZOOM_LEVELS)[number]>(1);
  const [isSlideshowPlaying, setIsSlideshowPlaying] = useState(false);

  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const mainVideoRef = useRef<ExtendedVideoElement | null>(null);
  const mainAudioRef = useRef<HTMLAudioElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  // Reconnection timers & retry counters
  const reconnectTimerRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);
  const mediaResetTimerRef = useRef<number | null>(null);
  const networkRetryRef = useRef(0);
  const mediaRecoveryRef = useRef(0);
  const lastSwapAttemptRef = useRef(0);
  const isOnlineRef = useRef<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const pendingPipRef = useRef(false);

  useEffect(() => {
    pendingPipRef.current = pendingPip;
  }, [pendingPip]);

  const categories = useMemo(() => {
    const unique = new Set<string>();
    activeStreams.forEach((s) => unique.add(getStreamGroup(s)));
    return Array.from(unique).sort((a, b) => a.localeCompare(b, 'fr'));
  }, [activeStreams]);

  const filteredStreams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeStreams.filter((stream) => {
      const group = getStreamGroup(stream);
      if (selectedCategory !== 'ALL' && group !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return stream.title.toLowerCase().includes(q) || group.toLowerCase().includes(q);
    });
  }, [activeStreams, searchQuery, selectedCategory]);

  const selectedStream = useMemo(() => {
    if (!selectedStreamId) return null;
    return activeStreams.find((s) => s.id === selectedStreamId) ?? null;
  }, [activeStreams, selectedStreamId]);

  const selectedMediaKind = useMemo(
    () => (selectedStream ? detectMediaKind(selectedStream.url) : null),
    [selectedStream]
  );

  const liveCount = useMemo(
    () => activeStreams.filter((s) => s.status === 'live').length,
    [activeStreams]
  );

  // Detect PiP capability on mount
  useEffect(() => {
    setIsPipSupported(checkPipSupport());
  }, []);

  const clearReconnectTimers = useCallback(() => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    if (mediaResetTimerRef.current !== null) {
      window.clearTimeout(mediaResetTimerRef.current);
      mediaResetTimerRef.current = null;
    }
  }, []);

  const triggerManualReconnect = useCallback(() => {
    clearReconnectTimers();
    networkRetryRef.current = 0;
    mediaRecoveryRef.current = 0;
    lastSwapAttemptRef.current = 0;
    setStreamError(null);
    setReconnectStatus('idle');
    setReconnectAttempt(0);
    setReconnectCountdown(0);
    setManualReloadNonce((prev) => prev + 1);
  }, [clearReconnectTimers]);

  // Monitor browser online/offline status for instant recovery
  useEffect(() => {
    const handleOnline = () => {
      isOnlineRef.current = true;
      setIsBrowserOffline(false);
      if (selectedStreamId) {
        setReconnectStatus((current) => {
          if (current === 'reconnecting' || current === 'failed') {
            networkRetryRef.current = 0;
            mediaRecoveryRef.current = 0;
            setStreamError(null);
            setReconnectAttempt(0);
            setReconnectCountdown(0);
            setManualReloadNonce((n) => n + 1);
            return 'idle';
          }
          return current;
        });
      }
    };
    const handleOffline = () => {
      isOnlineRef.current = false;
      setIsBrowserOffline(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [selectedStreamId]);

  // Cleanup cast toast timer
  useEffect(() => {
    return () => {
      clearReconnectTimers();
      if (castTimerRef.current !== null) {
        window.clearTimeout(castTimerRef.current);
      }
    };
  }, [clearReconnectTimers]);

  const showCastNotice = useCallback((message: string) => {
    setCastMessage(message);
    if (castTimerRef.current !== null) {
      window.clearTimeout(castTimerRef.current);
    }
    castTimerRef.current = window.setTimeout(() => {
      setCastMessage(null);
      castTimerRef.current = null;
    }, 5000);
  }, []);

  // Sync fullscreen state
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === playerContainerRef.current);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const exitPipIfActive = useCallback(async () => {
    const video = mainVideoRef.current;
    try {
      if (typeof document !== 'undefined' && document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (
        video &&
        video.webkitPresentationMode === 'picture-in-picture' &&
        typeof video.webkitSetPresentationMode === 'function'
      ) {
        video.webkitSetPresentationMode('inline');
      }
    } catch {
      // Ignore browser exit errors
    } finally {
      setIsPipActive(false);
    }
  }, []);

  const requestPipOnVideo = useCallback(async (video: ExtendedVideoElement): Promise<boolean> => {
    try {
      if (document.pictureInPictureEnabled && typeof video.requestPictureInPicture === 'function') {
        await video.requestPictureInPicture();
        return true;
      }
      if (
        typeof video.webkitSupportsPresentationMode === 'function' &&
        video.webkitSupportsPresentationMode('picture-in-picture') &&
        typeof video.webkitSetPresentationMode === 'function'
      ) {
        video.webkitSetPresentationMode('picture-in-picture');
        return true;
      }
    } catch {
      return false;
    }
    return false;
  }, []);

  const toggleFloatingMode = useCallback(() => {
    if (!selectedStream || selectedMediaKind === 'image') return;
    setIsFloatingMode((prev) => {
      const next = !prev;
      if (next && document.fullscreenElement === playerContainerRef.current) {
        document.exitFullscreen().catch(() => {});
      }
      return next;
    });
  }, [selectedMediaKind, selectedStream]);

  const cycleFloatingCorner = useCallback(() => {
    setFloatingCorner((prev) => {
      const idx = FLOATING_CORNER_ORDER.indexOf(prev);
      return FLOATING_CORNER_ORDER[(idx + 1) % FLOATING_CORNER_ORDER.length];
    });
  }, []);

  const togglePip = useCallback(async () => {
    if (!selectedStream || (selectedMediaKind !== 'hls' && selectedMediaKind !== 'video')) {
      return;
    }
    const video = mainVideoRef.current;
    if (!video || !isPipSupported) {
      toggleFloatingMode();
      return;
    }

    if (isVideoInPip(video)) {
      await exitPipIfActive();
      return;
    }

    if (video.readyState < 1) {
      setPendingPip(true);
      return;
    }

    const ok = await requestPipOnVideo(video);
    if (!ok) {
      setPendingPip(false);
      setIsFloatingMode(true);
    }
  }, [
    exitPipIfActive,
    isPipSupported,
    requestPipOnVideo,
    selectedMediaKind,
    selectedStream,
    toggleFloatingMode,
  ]);

  // Listen to native & Safari PiP events
  useEffect(() => {
    const video = mainVideoRef.current;
    if (!video) return;

    const handleEnter = () => {
      setIsPipActive(true);
      setIsFloatingMode(false);
      setPendingPip(false);
    };
    const handleLeave = () => {
      setIsPipActive(false);
    };
    const handleWebkitMode = () => {
      const active = video.webkitPresentationMode === 'picture-in-picture';
      setIsPipActive(active);
      if (active) {
        setIsFloatingMode(false);
        setPendingPip(false);
      }
    };

    video.addEventListener('enterpictureinpicture', handleEnter);
    video.addEventListener('leavepictureinpicture', handleLeave);
    video.addEventListener('webkitpresentationmodechanged', handleWebkitMode);

    return () => {
      video.removeEventListener('enterpictureinpicture', handleEnter);
      video.removeEventListener('leavepictureinpicture', handleLeave);
      video.removeEventListener('webkitpresentationmodechanged', handleWebkitMode);
    };
  }, [selectedStreamId, selectedMediaKind]);

  // Load selected stream into main video / HLS player with resilient recovery & auto-reconnect
  useEffect(() => {
    clearReconnectTimers();
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    setStreamError(null);
    setReconnectStatus('idle');
    setReconnectAttempt(0);
    setReconnectCountdown(0);
    setImageZoom(1);

    if (!selectedStream) {
      networkRetryRef.current = 0;
      mediaRecoveryRef.current = 0;
      setIsLoadingStream(false);
      setIsSlideshowPlaying(false);
      return;
    }

    if (selectedMediaKind === 'image') {
      setQualityLabel('Image HD');
      setIsLoadingStream(false);
      setIsFloatingMode(false);
      return;
    }

    setIsSlideshowPlaying(false);

    if (selectedMediaKind === 'audio') {
      setQualityLabel('Audio HQ');
      setIsLoadingStream(false);
      return;
    }

    const video = mainVideoRef.current;
    if (!video) return;

    let cancelled = false;

    const startCountdown = (delayMs: number, onComplete: () => void) => {
      clearReconnectTimers();
      const totalSec = Math.max(1, Math.ceil(delayMs / 1000));
      setReconnectCountdown(totalSec);

      countdownIntervalRef.current = window.setInterval(() => {
        setReconnectCountdown((prev) => (prev > 1 ? prev - 1 : 0));
      }, 1000);

      reconnectTimerRef.current = window.setTimeout(() => {
        if (countdownIntervalRef.current !== null) {
          window.clearInterval(countdownIntervalRef.current);
          countdownIntervalRef.current = null;
        }
        reconnectTimerRef.current = null;
        setReconnectCountdown(0);
        if (!cancelled) onComplete();
      }, delayMs);
    };

    const scheduleNetworkReconnect = (shouldReloadSource: boolean) => {
      if (cancelled) return;

      if (!isOnlineRef.current) {
        setIsLoadingStream(false);
        setReconnectStatus('reconnecting');
        setReconnectCountdown(0);
        setStreamError(null);
        return;
      }

      const nextAttempt = networkRetryRef.current + 1;
      networkRetryRef.current = nextAttempt;

      if (nextAttempt > MAX_RECONNECT_ATTEMPTS) {
        clearReconnectTimers();
        setIsLoadingStream(false);
        setReconnectStatus('failed');
        setReconnectCountdown(0);
        setStreamError(
          'Connexion au flux perdue après plusieurs tentatives automatiques. Vérifiez votre réseau puis réessayez.'
        );
        return;
      }

      const delayMs = getReconnectDelayMs(nextAttempt);
      setIsLoadingStream(true);
      setStreamError(null);
      setReconnectStatus('reconnecting');
      setReconnectAttempt(nextAttempt);

      startCountdown(delayMs, () => {
        if (cancelled) return;
        const activeHls = hlsRef.current;
        if (selectedMediaKind === 'hls' && activeHls) {
          if (shouldReloadSource || nextAttempt >= 3) {
            activeHls.loadSource(selectedStream.url);
            activeHls.startLoad();
          } else {
            activeHls.startLoad();
          }
        } else {
          // Native HLS or MP4 reconnect
          video.src = selectedStream.url;
          video.load();
          video.play().catch(() => {});
        }
      });
    };

    const markPlaybackHealthy = () => {
      if (cancelled) return;
      if (networkRetryRef.current > 0 || reconnectTimerRef.current !== null) {
        clearReconnectTimers();
        networkRetryRef.current = 0;
        setReconnectStatus('idle');
        setReconnectAttempt(0);
        setReconnectCountdown(0);
        setStreamError(null);
      }
      setIsLoadingStream(false);

      // Reset decoding recovery counter only after 15s of stable playback
      if (mediaRecoveryRef.current > 0 && mediaResetTimerRef.current === null) {
        mediaResetTimerRef.current = window.setTimeout(() => {
          mediaRecoveryRef.current = 0;
          mediaResetTimerRef.current = null;
        }, 15000);
      }
    };

    setIsLoadingStream(true);
    video.volume = volume;
    video.muted = isMuted;
    video.loop = isLooping;
    video.playbackRate = playbackRate;

    const tryPendingPip = () => {
      if (pendingPipRef.current && video.readyState >= 1) {
        requestPipOnVideo(video)
          .then((ok) => {
            if (!ok) setIsFloatingMode(true);
          })
          .finally(() => setPendingPip(false));
      }
    };

    const handleLoadedMetadata = () => {
      setIsLoadingStream(false);
      tryPendingPip();
    };

    const handlePlaying = () => {
      markPlaybackHealthy();
    };

    const handleWaiting = () => {
      if (!cancelled && networkRetryRef.current === 0) {
        setIsLoadingStream(true);
      }
    };

    const handleNativeError = () => {
      // When hls.js is active, let hls.js manage HLS error recovery directly
      if (selectedMediaKind === 'hls' && hlsRef.current) return;
      scheduleNetworkReconnect(true);
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('playing', handlePlaying);
    video.addEventListener('waiting', handleWaiting);
    video.addEventListener('error', handleNativeError);

    if (selectedMediaKind === 'hls') {
      if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          backBufferLength: 60,
          maxBufferLength: 30,
          maxMaxBufferLength: 60,
          startFragPrefetch: true,
          appendErrorMaxRetry: 5,
          manifestLoadingTimeOut: 15000,
          manifestLoadingMaxRetry: 4,
          manifestLoadingRetryDelay: 1500,
          levelLoadingTimeOut: 15000,
          levelLoadingMaxRetry: 4,
          levelLoadingRetryDelay: 1500,
          fragLoadingTimeOut: 20000,
          fragLoadingMaxRetry: 6,
          fragLoadingRetryDelay: 1000,
        });
        hlsRef.current = hls;
        hls.loadSource(selectedStream.url);
        hls.attachMedia(video);

        hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
          if (cancelled) return;
          setIsLoadingStream(false);
          setReconnectStatus('idle');
          setReconnectAttempt(0);
          setReconnectCountdown(0);
          const maxHeight = data.levels?.reduce((max, lvl) => Math.max(max, lvl.height || 0), 0);
          setQualityLabel(maxHeight > 0 ? `HLS ${maxHeight}p` : 'HLS Auto');
          video.play().catch(() => {
            // Autoplay may be blocked by browser policy
          });
          tryPendingPip();
        });

        hls.on(Hls.Events.FRAG_LOADED, () => {
          if (cancelled) return;
          if (networkRetryRef.current > 0 || reconnectTimerRef.current !== null) {
            clearReconnectTimers();
            networkRetryRef.current = 0;
            setReconnectStatus('idle');
            setReconnectAttempt(0);
            setReconnectCountdown(0);
            setStreamError(null);
          }
        });

        hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
          const level = hls.levels?.[data.level];
          if (level?.height) {
            setQualityLabel(`HLS ${level.height}p`);
          }
        });

        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (cancelled || !data.fatal) return;

          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            const isManifestOrLevelError =
              data.details === Hls.ErrorDetails.MANIFEST_LOAD_ERROR ||
              data.details === Hls.ErrorDetails.MANIFEST_LOAD_TIMEOUT ||
              data.details === Hls.ErrorDetails.LEVEL_LOAD_ERROR ||
              data.details === Hls.ErrorDetails.LEVEL_LOAD_TIMEOUT;
            scheduleNetworkReconnect(isManifestOrLevelError);
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            const recoveryAttempt = mediaRecoveryRef.current + 1;
            mediaRecoveryRef.current = recoveryAttempt;

            if (mediaResetTimerRef.current !== null) {
              window.clearTimeout(mediaResetTimerRef.current);
              mediaResetTimerRef.current = null;
            }

            if (recoveryAttempt === 1) {
              setReconnectStatus('recovering_codec');
              setReconnectAttempt(recoveryAttempt);
              setIsLoadingStream(true);
              hls.recoverMediaError();
              video.play().catch(() => {});
            } else if (recoveryAttempt === 2) {
              setReconnectStatus('recovering_codec');
              setReconnectAttempt(recoveryAttempt);
              setIsLoadingStream(true);
              const now = Date.now();
              if (now - lastSwapAttemptRef.current > 3000) {
                lastSwapAttemptRef.current = now;
                hls.swapAudioCodec();
              }
              hls.recoverMediaError();
              video.play().catch(() => {});
            } else if (recoveryAttempt === MAX_MEDIA_RECOVERY_ATTEMPTS) {
              setReconnectStatus('recovering_codec');
              setReconnectAttempt(recoveryAttempt);
              setIsLoadingStream(true);
              startCountdown(1800, () => {
                if (!cancelled) {
                  setManualReloadNonce((n) => n + 1);
                }
              });
            } else {
              clearReconnectTimers();
              setIsLoadingStream(false);
              setReconnectStatus('failed');
              setStreamError(
                'Erreur de décodage vidéo/audio HLS persistante. Le flux est peut-être incompatible ou temporairement corrompu.'
              );
              hls.destroy();
              hlsRef.current = null;
            }
          } else {
            clearReconnectTimers();
            setIsLoadingStream(false);
            setReconnectStatus('failed');
            setStreamError('Ce flux HLS est temporairement indisponible.');
            hls.destroy();
            hlsRef.current = null;
          }
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        setQualityLabel('HLS Natif');
        video.src = selectedStream.url;
        video.play().catch(() => {
          // Ignore autoplay restriction
        });
      } else {
        setIsLoadingStream(false);
        setReconnectStatus('failed');
        setStreamError('Votre navigateur ne prend pas en charge la lecture HLS.');
      }
    } else {
      setQualityLabel('Flux Direct');
      video.src = selectedStream.url;
      video.play().catch(() => {
        // Ignore autoplay restriction
      });
    }

    return () => {
      cancelled = true;
      clearReconnectTimers();
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('playing', handlePlaying);
      video.removeEventListener('waiting', handleWaiting);
      video.removeEventListener('error', handleNativeError);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
    // Intentionally keep volume/isMuted/isLooping/playbackRate synced via dedicated effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStreamId, selectedMediaKind, manualReloadNonce]);

  // Trigger queued PiP once video metadata becomes ready
  useEffect(() => {
    if (!pendingPip) return;
    const video = mainVideoRef.current;
    if (!video || (selectedMediaKind !== 'hls' && selectedMediaKind !== 'video')) return;

    const onCanPlay = () => {
      requestPipOnVideo(video).finally(() => setPendingPip(false));
    };

    if (video.readyState >= 1) {
      onCanPlay();
      return;
    }

    video.addEventListener('loadedmetadata', onCanPlay, { once: true });
    video.addEventListener('canplay', onCanPlay, { once: true });
    return () => {
      video.removeEventListener('loadedmetadata', onCanPlay);
      video.removeEventListener('canplay', onCanPlay);
    };
  }, [pendingPip, requestPipOnVideo, selectedMediaKind]);

  // Keep audio/video volume, mute, loop and playback rate in sync
  useEffect(() => {
    const media =
      selectedMediaKind === 'audio' ? mainAudioRef.current : mainVideoRef.current;
    if (!media) return;
    media.muted = isMuted;
    media.volume = volume;
    media.loop = isLooping;
    media.playbackRate = playbackRate;
  }, [isMuted, volume, isLooping, playbackRate, selectedMediaKind, selectedStreamId]);

  // Cleanup PiP & HLS on unmount
  useEffect(() => {
    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      if (typeof document !== 'undefined' && document.pictureInPictureElement) {
        document.exitPictureInPicture().catch(() => {});
      }
    };
  }, []);

  const navigatePlaylist = useCallback(
    (direction: -1 | 1) => {
      const pool = filteredStreams.length > 0 ? filteredStreams : activeStreams;
      if (pool.length === 0) return;

      const currentIndex = selectedStream
        ? pool.findIndex((s) => s.id === selectedStream.id)
        : -1;

      const nextIndex =
        currentIndex === -1
          ? 0
          : (currentIndex + direction + pool.length) % pool.length;

      setSelectedStreamId(pool[nextIndex].id);
    },
    [activeStreams, filteredStreams, selectedStream]
  );

  // Auto-advance slideshow for images
  useEffect(() => {
    if (!isSlideshowPlaying || selectedMediaKind !== 'image') return;
    const pool = filteredStreams.length > 0 ? filteredStreams : activeStreams;
    const imagePool = pool.filter((s) => detectMediaKind(s.url) === 'image');
    const sourcePool = imagePool.length > 1 ? imagePool : pool;
    if (sourcePool.length <= 1) return;

    const timer = window.setInterval(() => {
      const idx = sourcePool.findIndex((s) => s.id === selectedStreamId);
      const nextIdx = idx === -1 ? 0 : (idx + 1) % sourcePool.length;
      setSelectedStreamId(sourcePool[nextIdx].id);
    }, 4000);

    return () => window.clearInterval(timer);
  }, [activeStreams, filteredStreams, isSlideshowPlaying, selectedMediaKind, selectedStreamId]);

  // Keyboard shortcut: P toggles PiP
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key.toLowerCase() === 'p' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (selectedStream && (selectedMediaKind === 'hls' || selectedMediaKind === 'video')) {
          e.preventDefault();
          togglePip();
        } else if (selectedStream && selectedMediaKind === 'audio') {
          e.preventDefault();
          toggleFloatingMode();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedMediaKind, selectedStream, toggleFloatingMode, togglePip]);

  // Media Session API integration
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !selectedStream) {
      return;
    }

    const mediaSession = navigator.mediaSession;
    try {
      mediaSession.metadata = new MediaMetadata({
        title: selectedStream.title,
        artist: getStreamGroup(selectedStream),
        album: 'PMB Event — IPTV & Streaming',
        artwork: selectedStream.logoUrl
          ? [{ src: selectedStream.logoUrl, sizes: '512x512' }]
          : [],
      });

      mediaSession.setActionHandler('play', () => {
        const el =
          selectedMediaKind === 'audio' ? mainAudioRef.current : mainVideoRef.current;
        el?.play().catch(() => {});
      });
      mediaSession.setActionHandler('pause', () => {
        const el =
          selectedMediaKind === 'audio' ? mainAudioRef.current : mainVideoRef.current;
        el?.pause();
      });
      mediaSession.setActionHandler('previoustrack', () => navigatePlaylist(-1));
      mediaSession.setActionHandler('nexttrack', () => navigatePlaylist(1));
    } catch {
      // Browser may not support all Media Session actions
    }

    return () => {
      try {
        mediaSession.setActionHandler('play', null);
        mediaSession.setActionHandler('pause', null);
        mediaSession.setActionHandler('previoustrack', null);
        mediaSession.setActionHandler('nexttrack', null);
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [navigatePlaylist, selectedMediaKind, selectedStream]);

  const handleSelectStream = useCallback((stream: M3uStreamItem) => {
    networkRetryRef.current = 0;
    mediaRecoveryRef.current = 0;
    setSelectedStreamId(stream.id);
    setPendingPip(false);
    setCastMessage(null);
  }, []);

  const handleQuickPip = useCallback(
    async (stream: M3uStreamItem) => {
      if (selectedStreamId === stream.id && (isPipActive || isFloatingMode)) {
        await exitPipIfActive();
        setIsFloatingMode(false);
        return;
      }
      networkRetryRef.current = 0;
      mediaRecoveryRef.current = 0;
      setSelectedStreamId(stream.id);
      if (isPipSupported) {
        setPendingPip(true);
      } else {
        setIsFloatingMode(true);
      }
    },
    [exitPipIfActive, isFloatingMode, isPipActive, isPipSupported, selectedStreamId]
  );

  const handleClosePlayer = useCallback(async () => {
    clearReconnectTimers();
    networkRetryRef.current = 0;
    mediaRecoveryRef.current = 0;
    setReconnectStatus('idle');
    setReconnectAttempt(0);
    setReconnectCountdown(0);
    setStreamError(null);
    setIsSlideshowPlaying(false);
    setIsFloatingMode(false);
    setPendingPip(false);
    setCastMessage(null);
    await exitPipIfActive();
    if (document.fullscreenElement === playerContainerRef.current) {
      await document.exitFullscreen().catch(() => {});
    }
    setSelectedStreamId(null);
  }, [clearReconnectTimers, exitPipIfActive]);

  const handleToggleFullscreen = useCallback(async () => {
    const container = playerContainerRef.current;
    if (!container) return;
    try {
      if (document.fullscreenElement === container) {
        await document.exitFullscreen();
      } else {
        await container.requestFullscreen();
      }
    } catch {
      // Fullscreen may be blocked in some embedded contexts
    }
  }, []);

  const handleCast = useCallback(async () => {
    if (!selectedStream || selectedMediaKind === 'image') return;
    const media =
      selectedMediaKind === 'audio' ? mainAudioRef.current : mainVideoRef.current;

    if (media && media.remote && typeof media.remote.prompt === 'function') {
      try {
        await media.remote.prompt();
        return;
      } catch {
        showCastNotice(
          "Diffusion annulée ou aucun écran détecté. Utilisez le menu « Caster » de Chrome/Edge ou AirPlay sur Safari."
        );
        return;
      }
    }

    showCastNotice(
      "Le casting natif n'est pas disponible sur ce navigateur. Utilisez l'option « Caster » de Chrome/Edge ou AirPlay sur Safari."
    );
  }, [selectedMediaKind, selectedStream, showCastNotice]);

  const handleVolumeChange = (nextVolume: number) => {
    setVolume(nextVolume);
    if (nextVolume > 0 && isMuted) {
      setIsMuted(false);
    } else if (nextVolume === 0 && !isMuted) {
      setIsMuted(true);
    }
  };

  const handleZoomOut = () => {
    const idx = ZOOM_LEVELS.indexOf(imageZoom);
    if (idx > 0) setImageZoom(ZOOM_LEVELS[idx - 1]);
  };

  const handleZoomIn = () => {
    const idx = ZOOM_LEVELS.indexOf(imageZoom);
    if (idx < ZOOM_LEVELS.length - 1) setImageZoom(ZOOM_LEVELS[idx + 1]);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('ALL');
  };

  if (activeStreams.length === 0) {
    return null;
  }

  const outerFrameClass =
    theme === 'light'
      ? 'border-slate-300/80 shadow-xl shadow-slate-300/40'
      : 'border-white/10 shadow-2xl shadow-black/50';

  const selectedLikeStats = selectedStream ? getLikeStats(selectedStream.id) : null;
  const selectedStatusMeta = selectedStream
    ? STATUS_CONFIG[selectedStream.status] ?? STATUS_CONFIG.live
    : null;
  const selectedKindMeta = selectedMediaKind ? MEDIA_KIND_CONFIG[selectedMediaKind] : null;
  const canUsePip =
    Boolean(selectedStream) &&
    isPipSupported &&
    (selectedMediaKind === 'hls' || selectedMediaKind === 'video');
  const canUseFloatingMode =
    Boolean(selectedStream) &&
    (selectedMediaKind === 'hls' ||
      selectedMediaKind === 'video' ||
      selectedMediaKind === 'audio');
  const canCast =
    Boolean(selectedStream) &&
    (selectedMediaKind === 'hls' ||
      selectedMediaKind === 'video' ||
      selectedMediaKind === 'audio');

  return (
    <section
      aria-label="Lecteur IPTV et Streaming PMB Event"
      className={`rounded-3xl bg-[#0b0d14] text-slate-100 border overflow-hidden mb-8 ${outerFrameClass}`}
    >
      {/* Top IPTV Header & Smart Playlist Controls */}
      <div className="p-5 sm:p-6 bg-gradient-to-r from-[#0f111a] via-[#131726] to-[#0f111a] border-b border-white/10">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold uppercase tracking-wider">
                <Tv className="w-3.5 h-3.5" />
                PMB Event TV & Médias
              </span>
              {liveCount > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  {liveCount} en direct
                </span>
              )}
              <span className="text-xs text-slate-400 font-medium">
                {activeStreams.length} média{activeStreams.length > 1 ? 's' : ''} actif
                {activeStreams.length > 1 ? 's' : ''}
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Directs Live, Playlists M3U & Galerie Multimédia
            </h3>
            <p className="text-xs sm:text-sm text-slate-400">
              Survolez une carte vidéo pour un aperçu instantané. Cliquez pour ouvrir le lecteur
              complet avec mode PiP, casting TV, audio et diaporama.
            </p>
          </div>

          {/* Search & Category Filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher une chaîne ou catégorie…"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0b0d14] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70 focus:ring-1 focus:ring-amber-400/40"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filtrer par catégorie"
              className="px-3 py-2 rounded-xl bg-[#0b0d14] border border-white/15 text-sm text-slate-100 focus:outline-none focus:border-amber-400/70 focus:ring-1 focus:ring-amber-400/40"
            >
              <option value="ALL">Toutes catégories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Multimedia Player Panel */}
      {selectedStream && selectedMediaKind && (
        <>
          {/* Docked placeholder when in-app floating mini-player is active */}
          {isFloatingMode && (
            <div className="px-5 py-6 bg-[#090c13] border-b border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300 shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    Fenêtre flottante active : {selectedStream.title}
                  </p>
                  <p className="text-xs text-slate-400">
                    Continuez à parcourir les autres chaînes pendant la lecture.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsFloatingMode(false)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  Ramener dans le lecteur
                </button>
                <button
                  type="button"
                  onClick={handleClosePlayer}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-rose-600 text-white text-xs font-semibold transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  Fermer
                </button>
              </div>
            </div>
          )}

          <div
            ref={playerContainerRef}
            className={
              isFloatingMode
                ? `fixed ${FLOATING_CORNER_CLASSES[floatingCorner]} z-50 w-[290px] sm:w-[370px] rounded-2xl border border-amber-400/50 bg-[#0b0d14] shadow-2xl shadow-black/80 overflow-hidden flex flex-col transition-all duration-300`
                : 'bg-[#080a10] border-b border-white/10 flex flex-col'
            }
          >
            {/* Floating Mini-Player Top Bar */}
            {isFloatingMode && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#121521] border-b border-white/10">
                <div className="flex items-center gap-2 min-w-0">
                  {selectedStatusMeta?.pulse && (
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
                  )}
                  <span className="text-xs font-bold text-white truncate">
                    {selectedStream.title}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={cycleFloatingCorner}
                    title="Changer le coin de l'écran"
                    className="p-1.5 rounded-lg text-slate-300 hover:text-amber-300 hover:bg-white/10 transition-colors"
                  >
                    <Move className="w-3.5 h-3.5" />
                  </button>
                  {canUsePip && (
                    <button
                      type="button"
                      onClick={togglePip}
                      title="Ouvrir en fenêtre PiP du navigateur"
                      className="p-1.5 rounded-lg text-slate-300 hover:text-emerald-300 hover:bg-white/10 transition-colors"
                    >
                      <PictureInPicture2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsFloatingMode(false)}
                    title="Agrandir le lecteur"
                    className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleClosePlayer}
                    title="Fermer le lecteur"
                    className="p-1.5 rounded-lg text-slate-300 hover:text-rose-300 hover:bg-rose-500/20 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Media Viewport */}
            <div
              className={
                isFloatingMode && selectedMediaKind === 'audio'
                  ? 'relative w-full bg-[#0b0d14] p-3 flex flex-col items-center gap-2'
                  : isFloatingMode
                  ? 'relative w-full aspect-video bg-black overflow-hidden flex items-center justify-center'
                  : 'relative w-full aspect-video max-h-[70vh] bg-black overflow-hidden flex items-center justify-center'
              }
            >
              {selectedMediaKind === 'hls' || selectedMediaKind === 'video' ? (
                <>
                  <video
                    ref={mainVideoRef}
                    controls
                    playsInline
                    disablePictureInPicture={false}
                    poster={selectedStream.logoUrl}
                    className="w-full h-full object-contain bg-black"
                    {...AIRPLAY_ATTRS}
                  />

                  {/* Loading & Auto-Reconnect / Codec Recovery Overlay */}
                  {(isLoadingStream ||
                    reconnectStatus === 'reconnecting' ||
                    reconnectStatus === 'recovering_codec') &&
                    !streamError && (
                      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/65 px-4 text-center">
                        <div
                          className={`rounded-full border-2 border-t-transparent animate-spin mb-2.5 ${
                            isFloatingMode ? 'w-7 h-7' : 'w-10 h-10'
                          } ${
                            reconnectStatus === 'recovering_codec'
                              ? 'border-sky-400'
                              : 'border-amber-400'
                          }`}
                        />
                        {isBrowserOffline && reconnectStatus === 'reconnecting' ? (
                          <div className="space-y-1.5">
                            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                              <WifiOff className="w-3.5 h-3.5" />
                              Hors connexion — reprise automatique au retour du réseau
                            </p>
                          </div>
                        ) : reconnectStatus === 'reconnecting' ? (
                          <div className="space-y-2">
                            <p className="text-xs font-semibold text-amber-200">
                              Reconnexion automatique ({reconnectAttempt}/{MAX_RECONNECT_ATTEMPTS})
                              {reconnectCountdown > 0 ? ` dans ${reconnectCountdown}s…` : '…'}
                            </p>
                            {!isFloatingMode && (
                              <button
                                type="button"
                                onClick={triggerManualReconnect}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold transition-colors"
                              >
                                <RefreshCw className="w-3 h-3" />
                                Réessayer maintenant
                              </button>
                            )}
                          </div>
                        ) : reconnectStatus === 'recovering_codec' ? (
                          <p className="text-xs font-semibold text-sky-200">
                            Récupération du décodage vidéo/audio ({reconnectAttempt}/
                            {MAX_MEDIA_RECOVERY_ATTEMPTS})…
                          </p>
                        ) : (
                          <span className="text-xs font-medium text-amber-200">
                            Chargement du flux…
                          </span>
                        )}
                      </div>
                    )}

                  {streamError && (
                    <div
                      className={`absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0b0d14]/95 text-center ${
                        isFloatingMode ? 'p-3' : 'p-6'
                      }`}
                    >
                      <AlertCircle
                        className={`text-rose-400 ${isFloatingMode ? 'w-6 h-6 mb-1.5' : 'w-10 h-10 mb-3'}`}
                      />
                      <p className="text-xs sm:text-sm font-semibold text-white mb-1">
                        Lecture interrompue
                      </p>
                      {!isFloatingMode && (
                        <p className="text-xs text-slate-300 max-w-md mb-4">{streamError}</p>
                      )}
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={triggerManualReconnect}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Reconnecter
                        </button>
                        {!isFloatingMode && (
                          <>
                            <button
                              type="button"
                              onClick={() => navigatePlaylist(1)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors"
                            >
                              <SkipForward className="w-3.5 h-3.5" />
                              Chaîne suivante
                            </button>
                            <a
                              href={selectedStream.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              Lien direct
                            </a>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {pendingPip && !isPipActive && !streamError && (
                    <div className="absolute top-3 left-3 z-20 px-3 py-1.5 rounded-xl bg-amber-500/90 text-slate-950 text-xs font-semibold shadow-lg">
                      Activation de la fenêtre flottante (PiP)…
                    </div>
                  )}

                  {isPipActive && (
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0b0d14]/92 backdrop-blur-sm p-6 text-center">
                      <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 mb-3">
                        <PictureInPicture2 className="w-7 h-7" />
                      </div>
                      <h4 className="text-base font-bold text-white mb-1">
                        Lecture en fenêtre flottante (PiP)
                      </h4>
                      <p className="text-xs text-slate-300 max-w-sm mb-4">
                        « {selectedStream.title} » continue de jouer pendant votre navigation sur le
                        site.
                      </p>
                      <button
                        type="button"
                        onClick={exitPipIfActive}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
                      >
                        <Minimize2 className="w-4 h-4" />
                        Ramener dans le lecteur
                      </button>
                    </div>
                  )}
                </>
            ) : selectedMediaKind === 'audio' ? (
              <div
                className={
                  isFloatingMode
                    ? 'relative w-full flex flex-col items-center gap-2.5 text-center'
                    : 'relative w-full h-full flex flex-col items-center justify-center p-6 sm:p-10 bg-gradient-to-br from-emerald-950/70 via-[#0f1320] to-[#080a10] text-center'
                }
              >
                <div
                  className={
                    isFloatingMode
                      ? 'flex items-center gap-3 w-full text-left'
                      : 'flex flex-col items-center'
                  }
                >
                  <div
                    className={
                      isFloatingMode
                        ? 'relative w-12 h-12 rounded-xl overflow-hidden border border-emerald-400/30 shrink-0 bg-[#121521] flex items-center justify-center'
                        : 'relative w-28 h-28 sm:w-36 sm:h-36 rounded-3xl overflow-hidden border border-emerald-400/30 shadow-2xl shadow-emerald-950/60 mb-5 bg-[#121521] flex items-center justify-center'
                    }
                  >
                    {selectedStream.logoUrl ? (
                      <MediaImage
                        src={selectedStream.logoUrl}
                        alt={selectedStream.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Headphones
                        className={isFloatingMode ? 'w-6 h-6 text-emerald-300' : 'w-14 h-14 text-emerald-300'}
                      />
                    )}
                  </div>
                  <div className={isFloatingMode ? 'min-w-0 flex-1' : 'flex flex-col items-center'}>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-300 mb-0.5 block">
                      {getStreamGroup(selectedStream)}
                    </span>
                    <h4
                      className={
                        isFloatingMode
                          ? 'text-sm font-bold text-white truncate'
                          : 'text-lg sm:text-xl font-bold text-white mb-5 max-w-xl truncate'
                      }
                    >
                      {selectedStream.title}
                    </h4>
                  </div>
                </div>
                <audio
                  ref={mainAudioRef}
                  src={selectedStream.url}
                  controls
                  autoPlay
                  className={isFloatingMode ? 'w-full h-9' : 'w-full max-w-xl'}
                  {...AIRPLAY_ATTRS}
                />
              </div>
            ) : (
              <div className="relative w-full h-full overflow-auto flex items-center justify-center bg-black p-2">
                <img
                  src={selectedStream.url}
                  alt={selectedStream.title}
                  onClick={() =>
                    setImageZoom((prev) => (prev === 1 ? 1.5 : prev === 1.5 ? 2 : 1))
                  }
                  className={`max-w-full max-h-full object-contain transition-transform duration-300 origin-center ${
                    ZOOM_SCALE_CLASS[imageZoom]
                  } ${imageZoom > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
                />

                {/* Image overlay controls */}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-black/75 backdrop-blur-md border border-white/15 shadow-xl">
                  <button
                    type="button"
                    onClick={handleZoomOut}
                    disabled={imageZoom === 1}
                    title="Zoom arrière"
                    className="p-1.5 rounded-lg text-white hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-semibold text-amber-300 min-w-[3rem] text-center">
                    {imageZoom}x
                  </span>
                  <button
                    type="button"
                    onClick={handleZoomIn}
                    disabled={imageZoom === 2}
                    title="Zoom avant"
                    className="p-1.5 rounded-lg text-white hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  {imageZoom > 1 && (
                    <button
                      type="button"
                      onClick={() => setImageZoom(1)}
                      title="Réinitialiser le zoom"
                      className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/15"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}
                  <span className="w-px h-4 bg-white/15 mx-1" />
                  <button
                    type="button"
                    onClick={() => setIsSlideshowPlaying((p) => !p)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      isSlideshowPlaying
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    {isSlideshowPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        Pause diapo
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Diaporama
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Floating Mini-Player Compact Footer Controls */}
          {isFloatingMode && (
            <div className="px-3 py-2 bg-[#121521] border-t border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => navigatePlaylist(-1)}
                  disabled={activeStreams.length <= 1}
                  title="Précédent"
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-200 disabled:opacity-40 transition-colors"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => navigatePlaylist(1)}
                  disabled={activeStreams.length <= 1}
                  title="Suivant"
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-200 disabled:opacity-40 transition-colors"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsMuted((prev) => !prev)}
                  title={isMuted ? 'Activer le son' : 'Couper le son'}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-200 transition-colors"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-3.5 h-3.5 text-rose-300" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-amber-300" />
                  )}
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                {(reconnectStatus === 'reconnecting' || reconnectStatus === 'failed') && (
                  <button
                    type="button"
                    onClick={triggerManualReconnect}
                    title="Reconnecter le flux"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/20 text-amber-200 border border-amber-400/30 text-[10px] font-semibold"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Réessayer
                  </button>
                )}
                <span className="px-2 py-0.5 rounded-md bg-white/10 text-[10px] font-semibold text-amber-300">
                  {qualityLabel}
                </span>
              </div>
            </div>
          )}

          {/* Discreet Cast Feedback Banner */}
          {!isFloatingMode && castMessage && (
            <div className="px-4 py-2 bg-sky-950/80 border-t border-sky-500/30 text-sky-200 text-xs flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <Cast className="w-3.5 h-3.5 shrink-0" />
                {castMessage}
              </span>
              <button
                type="button"
                onClick={() => setCastMessage(null)}
                aria-label="Fermer le message"
                className="text-sky-300 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Complete Control Bar */}
          {!isFloatingMode && (
          <div className="p-4 bg-[#0f111a] border-t border-white/10 space-y-3.5">
            {/* Row 1: Stream Metadata & Primary Actions */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  {selectedStatusMeta && (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide ${selectedStatusMeta.badgeClass}`}
                    >
                      {selectedStatusMeta.pulse && (
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      )}
                      {selectedStatusMeta.label}
                    </span>
                  )}
                  {selectedKindMeta && (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${selectedKindMeta.badgeClass}`}
                    >
                      {renderMediaKindIcon(selectedMediaKind, 'w-3 h-3')}
                      {selectedKindMeta.label}
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white/10 text-amber-300 border border-white/10">
                    {qualityLabel}
                  </span>
                  {isPipActive && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-600 text-white">
                      <PictureInPicture2 className="w-3 h-3" />
                      PiP actif
                    </span>
                  )}
                </div>
                <h4 className="text-base sm:text-lg font-bold text-white truncate">
                  {selectedStream.title}
                </h4>
                <p className="text-xs text-slate-400">
                  Catégorie : {getStreamGroup(selectedStream)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {selectedLikeStats && (
                  <button
                    type="button"
                    onClick={() => onToggleLike(selectedStream)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      selectedLikeStats.hasLiked
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                        : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${selectedLikeStats.hasLiked ? 'fill-current' : ''}`}
                    />
                    J&apos;aime ({selectedLikeStats.count})
                  </button>
                )}

                {canUseFloatingMode && (
                  <button
                    type="button"
                    onClick={toggleFloatingMode}
                    title="Réduire en fenêtre flottante intégrée (compatible tous navigateurs)"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-400/35 transition-colors"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    PiP flottante
                  </button>
                )}

                {canUsePip && (
                  <button
                    type="button"
                    onClick={togglePip}
                    title="Fenêtre flottante système du navigateur (Raccourci : P)"
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      isPipActive
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400'
                        : 'bg-white/5 hover:bg-white/15 text-slate-200 border-white/15'
                    }`}
                  >
                    <PictureInPicture2 className="w-3.5 h-3.5" />
                    {isPipActive ? 'Quitter PiP' : 'PiP navigateur'}
                  </button>
                )}

                {canCast && (
                  <button
                    type="button"
                    onClick={handleCast}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-sky-600/20 hover:bg-sky-600/35 text-sky-200 border border-sky-400/35 transition-colors"
                  >
                    <Cast className="w-3.5 h-3.5" />
                    Caster (TV)
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  title={isFullscreen ? 'Quitter le plein écran' : 'Plein écran'}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/15 text-slate-200 border border-white/10 transition-colors"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">
                    {isFullscreen ? 'Réduire' : 'Plein écran'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleClosePlayer}
                  title="Fermer le lecteur"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-rose-500/15 hover:bg-rose-600 text-rose-200 hover:text-white border border-rose-400/30 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  Fermer
                </button>
              </div>
            </div>

            {/* Row 2: IPTV Navigation, Loop, Speed & Volume */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigatePlaylist(-1)}
                  disabled={activeStreams.length <= 1}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-200 text-xs font-semibold border border-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                  Précédent
                </button>
                <button
                  type="button"
                  onClick={() => navigatePlaylist(1)}
                  disabled={activeStreams.length <= 1}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-200 text-xs font-semibold border border-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Suivant
                  <SkipForward className="w-3.5 h-3.5" />
                </button>

                {selectedMediaKind !== 'image' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsLooping((prev) => !prev)}
                      aria-pressed={isLooping}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        isLooping
                          ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                          : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/15'
                      }`}
                    >
                      <Repeat className="w-3.5 h-3.5" />
                      Boucle
                    </button>

                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-400 ml-1">
                      <span>Vitesse</span>
                      <select
                        value={playbackRate}
                        onChange={(e) => setPlaybackRate(Number(e.target.value))}
                        aria-label="Vitesse de lecture"
                        className="px-2 py-1.5 rounded-lg bg-[#0b0d14] border border-white/15 text-xs font-semibold text-white focus:outline-none focus:border-amber-400/70"
                      >
                        {PLAYBACK_SPEEDS.map((speed) => (
                          <option key={speed} value={speed}>
                            {speed}x
                          </option>
                        ))}
                      </select>
                    </label>
                  </>
                )}
              </div>

              {selectedMediaKind !== 'image' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsMuted((prev) => !prev)}
                    aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-200 border border-white/10 transition-colors"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="w-4 h-4 text-rose-300" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-amber-300" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    aria-label="Volume"
                    className="w-24 sm:w-28 accent-amber-400 cursor-pointer"
                  />
                  <span className="text-[11px] font-medium text-slate-400 w-9 text-right">
                    {Math.round((isMuted ? 0 : volume) * 100)}%
                  </span>
                </div>
              )}
            </div>

            {/* Quick Channel Switcher Pills */}
            {filteredStreams.length > 1 && (
              <div className="flex items-center gap-2 pt-2 border-t border-white/5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => navigatePlaylist(-1)}
                  aria-label="Chaîne précédente"
                  className="shrink-0 p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 border border-white/10"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                {filteredStreams.map((item) => {
                  const active = item.id === selectedStream.id;
                  const kind = detectMediaKind(item.url);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectStream(item)}
                      className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {renderMediaKindIcon(kind, 'w-3 h-3')}
                      <span className="max-w-[160px] truncate">{item.title}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => navigatePlaylist(1)}
                  aria-label="Chaîne suivante"
                  className="shrink-0 p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 border border-white/10"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
          )}
        </div>
        </>
      )}

      {/* Playlist Grid */}
      <div className="p-5 sm:p-6">
        {filteredStreams.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-[#121521]/60 p-8 text-center">
            <Search className="w-8 h-8 text-slate-500 mx-auto mb-2.5" />
            <p className="text-sm font-semibold text-white mb-1">
              Aucun média ne correspond à votre recherche
            </p>
            <p className="text-xs text-slate-400 mb-4">
              Essayez un autre mot-clé ou réinitialisez le filtre de catégorie.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredStreams.map((stream) => {
              const stats = getLikeStats(stream.id);
              const isSelected = selectedStream?.id === stream.id;
              return (
                <StreamHoverCard
                  key={stream.id}
                  stream={stream}
                  isSelected={isSelected}
                  isPipActiveOnThis={isSelected && (isPipActive || isFloatingMode)}
                  isPipSupported={isPipSupported}
                  likeCount={stats.count}
                  hasLiked={stats.hasLiked}
                  onSelect={handleSelectStream}
                  onQuickPip={handleQuickPip}
                  onToggleLike={onToggleLike}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default M3uStreamPlayer;
