import { Heart } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { usePmbStore } from '../lib/pmbStore';
import { CmsBranchScope, CmsLikeTargetType } from '../types/cms';

interface LikeButtonProps {
  targetType: CmsLikeTargetType;
  targetId: string;
  targetTitle: string;
  branchId: CmsBranchScope;
  branchName: string;
  size?: 'sm' | 'md';
}

export function LikeButton({
  targetType,
  targetId,
  targetTitle,
  branchId,
  branchName,
  size = 'sm',
}: LikeButtonProps) {
  const { toggleCmsLike, getLikesSummary, currentMember } = useCms();
  const { theme } = usePmbStore();
  const isLight = theme === 'light';
  const summary = getLikesSummary(targetType, targetId);

  const handleToggle = () => {
    toggleCmsLike({
      targetType,
      targetId,
      targetTitle,
      branchId,
      branchName,
    });
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={summary.likedByCurrent}
      aria-label={`${summary.likedByCurrent ? 'Retirer J’aime' : 'Aimer'} (${summary.total}) — ${targetTitle}`}
      title={
        currentMember
          ? `Connecté en tant que ${currentMember.fullName}`
          : 'Vote visiteur ou membre pris en compte'
      }
      className={`inline-flex items-center gap-1.5 rounded-lg border font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
        size === 'md' ? 'px-3 py-1.5 text-xs' : 'px-2.5 py-1 text-[11px]'
      } ${
        summary.likedByCurrent
          ? isLight
            ? 'bg-rose-50 border-rose-300 text-rose-700 hover:bg-rose-100'
            : 'bg-rose-500/20 border-rose-400/60 text-rose-200 hover:bg-rose-500/30'
          : isLight
            ? 'bg-zinc-100 border-zinc-300 text-zinc-800 hover:border-rose-400 hover:text-rose-700'
            : 'bg-[#121212]/90 border-white/15 text-zinc-200 hover:border-rose-400/50 hover:text-rose-200'
      }`}
    >
      <Heart
        className={`${size === 'md' ? 'w-3.5 h-3.5' : 'w-3 h-3'} shrink-0 transition-transform ${
          summary.likedByCurrent
            ? isLight
              ? 'fill-rose-600 text-rose-600 scale-110'
              : 'fill-rose-400 text-rose-400 scale-110'
            : ''
        }`}
        aria-hidden="true"
      />
      <span>{summary.likedByCurrent ? 'Aimé' : "J'aime"}</span>
      <span
        className={`font-mono-tabular px-1.5 py-0.5 rounded text-[10px] leading-none ${
          summary.likedByCurrent
            ? isLight
              ? 'bg-rose-200/80 text-rose-900'
              : 'bg-rose-400/25 text-rose-100'
            : isLight
              ? 'bg-zinc-200 text-zinc-800'
              : 'bg-white/10 text-zinc-200'
        }`}
      >
        {summary.total}
      </span>
    </button>
  );
}
