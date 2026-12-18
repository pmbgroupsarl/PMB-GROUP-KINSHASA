import { useEffect, useRef } from 'react';
import { useHolidayClock } from '../lib/holidayPhase';
import { usePmbStore } from '../lib/pmbStore';

export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement | null>(null);
  const { theme } = usePmbStore();
  const { phase } = useHolidayClock();

  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const el = barRef.current;
      if (!el) return;

      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0;

      el.style.transform = `scaleX(${ratio})`;
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(scheduleUpdate)
        : null;
    if (resizeObserver && document.body) {
      resizeObserver.observe(document.body);
    }

    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      resizeObserver?.disconnect();
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  const isFestiveActive = phase !== 'ended' && theme !== 'eco';

  const gradient =
    theme === 'eco'
      ? 'linear-gradient(90deg, #10b981 0%, #34d399 55%, #C5B358 100%)'
      : isFestiveActive
        ? 'linear-gradient(90deg, #229ED9 0%, #C5B358 55%, #F6E2A5 100%)'
        : 'linear-gradient(90deg, #229ED9 0%, #C5B358 100%)';

  const glow =
    theme === 'eco'
      ? '0 0 8px rgba(16, 185, 129, 0.45)'
      : theme === 'light'
        ? '0 0 6px rgba(34, 158, 217, 0.35)'
        : '0 0 8px rgba(197, 179, 88, 0.45)';

  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed top-0 left-0 right-0 z-50 h-[2.5px] bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left will-change-transform"
        style={{
          transform: 'scaleX(0)',
          background: gradient,
          boxShadow: glow,
        }}
      />
    </div>
  );
}
