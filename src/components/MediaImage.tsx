import { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';

interface MediaImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  accentColor?: string;
  compact?: boolean;
  loading?: 'eager' | 'lazy';
}

export function MediaImage({
  src,
  alt,
  className = '',
  fallbackTitle = 'PMB GROUP SARL',
  accentColor = '#229ED9',
  compact = false,
  loading,
}: MediaImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const cleanSrc = typeof src === 'string' ? src.trim() : '';

  if (!cleanSrc || hasError) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackTitle}
        className={`flex flex-col items-center justify-center bg-[#1c1c1e] text-center ${
          compact ? 'p-1 gap-0.5' : 'p-4 gap-2'
        } ${className}`}
        style={{
          backgroundImage: `radial-gradient(circle at 50% 30%, ${accentColor}24, transparent 70%)`,
        }}
      >
        <Building2
          className={compact ? 'w-4 h-4 text-zinc-400 shrink-0' : 'w-7 h-7 text-zinc-400 shrink-0'}
          aria-hidden="true"
        />
        {!compact && (
          <span className="text-xs font-medium text-zinc-300 tracking-wide line-clamp-2">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={cleanSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
