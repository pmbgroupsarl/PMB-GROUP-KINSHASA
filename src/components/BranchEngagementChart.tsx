import { useState } from 'react';
import { BarChart3, Filter, Heart, Trophy, X } from 'lucide-react';
import { MediaImage } from './MediaImage';

export interface BranchEngagementDatum {
  id: string;
  name: string;
  shortName: string;
  logo: string;
  accentColor: string;
  total: number;
  members: number;
  visitors: number;
  announcements: number;
  publications: number;
  situations: number;
}

interface BranchEngagementChartProps {
  data: BranchEngagementDatum[];
  groupLikesCount?: number;
  selectedBranchFilter: string;
  onSelectBranchFilter: (branchId: string) => void;
}

type ChartBreakdownMode = 'audience' | 'content';

export function BranchEngagementChart({
  data,
  groupLikesCount = 0,
  selectedBranchFilter,
  onSelectBranchFilter,
}: BranchEngagementChartProps) {
  const [mode, setMode] = useState<ChartBreakdownMode>('audience');
  const [hoveredBranchId, setHoveredBranchId] = useState<string | null>(null);

  const totalBranchLikes = data.reduce((sum, item) => sum + item.total, 0);
  const maxVal = Math.max(4, ...data.map((item) => item.total));
  // Round Y-axis ceiling to a clean multiple of 2 or 4
  const yMax = maxVal <= 4 ? 4 : Math.ceil(maxVal / 4) * 4;
  const yTicks = [0, Math.round(yMax * 0.25), Math.round(yMax * 0.5), Math.round(yMax * 0.75), yMax];

  const topBranch = [...data].sort((a, b) => b.total - a.total)[0];
  const focusedBranch =
    data.find((b) => b.id === (hoveredBranchId || (selectedBranchFilter !== 'all' ? selectedBranchFilter : ''))) ||
    topBranch;

  // SVG coordinate space
  const svgWidth = 720;
  const svgHeight = 230;
  const padLeft = 38;
  const padRight = 16;
  const padTop = 24;
  const padBottom = 42;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;
  const slotWidth = plotWidth / Math.max(1, data.length);
  const barWidth = Math.min(52, slotWidth * 0.52);

  return (
    <div className="rounded-xl bg-[#121212] border border-white/10 p-4 sm:p-5 space-y-4">
      {/* En-tête du graphique */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
            <h4 className="text-sm font-bold text-white">
              Graphique récapitulatif des interactions par branche
            </h4>
          </div>
          <p className="text-xs text-zinc-400">
            Comparatif visuel des Likes sur les 6 branches (cliquez sur une barre pour filtrer le journal).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedBranchFilter !== 'all' && selectedBranchFilter !== 'group' && (
            <button
              type="button"
              onClick={() => onSelectBranchFilter('all')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F59E0B]/15 border border-[#F59E0B]/40 text-[#F59E0B] text-[11px] font-semibold cursor-pointer hover:bg-[#F59E0B]/25"
            >
              <Filter className="w-3 h-3" aria-hidden="true" />
              <span>Branche filtrée</span>
              <X className="w-3 h-3" aria-hidden="true" />
            </button>
          )}

          <div
            role="group"
            aria-label="Mode d'affichage du graphique"
            className="inline-flex rounded-lg bg-[#1c1c1e] border border-white/10 p-0.5"
          >
            <button
              type="button"
              onClick={() => setMode('audience')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                mode === 'audience'
                  ? 'bg-[#229ED9] text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Membres / Visiteurs
            </button>
            <button
              type="button"
              onClick={() => setMode('content')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                mode === 'content'
                  ? 'bg-[#F59E0B] text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Types de contenus
            </button>
          </div>
        </div>
      </div>

      {/* Légende dynamique selon le mode */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        {mode === 'audience' ? (
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-zinc-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
              Membres connectés
            </span>
            <span className="inline-flex items-center gap-1.5 text-zinc-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#229ED9] inline-block" />
              Non-membres / Visiteurs
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-zinc-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B] inline-block" />
              Annonces
            </span>
            <span className="inline-flex items-center gap-1.5 text-zinc-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#229ED9] inline-block" />
              Publications
            </span>
            <span className="inline-flex items-center gap-1.5 text-zinc-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" />
              Situations du jour
            </span>
          </div>
        )}

        {topBranch && topBranch.total > 0 && (
          <span className="inline-flex items-center gap-1.5 text-[#F59E0B] font-semibold">
            <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              Branche la plus engagée : {topBranch.name} ({topBranch.total})
            </span>
          </span>
        )}
      </div>

      {/* Graphique SVG interactif en barres empilées */}
      <div className="w-full overflow-x-auto">
        <div className="min-w-[540px]">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            role="img"
            aria-label="Graphique en barres des Likes par branche PMB GROUP SARL"
            className="w-full h-auto select-none"
          >
            {/* Lignes horizontales et repères Y */}
            {yTicks.map((tick) => {
              const ratio = yMax > 0 ? tick / yMax : 0;
              const y = padTop + plotHeight * (1 - ratio);
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={svgWidth - padRight}
                    y2={y}
                    stroke="rgba(255,255,255,0.08)"
                    strokeDasharray={tick === 0 ? undefined : '4 4'}
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="#71717a"
                    fontSize="10"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Barres des 6 branches */}
            {data.map((branch, idx) => {
              const slotX = padLeft + idx * slotWidth;
              const barX = slotX + (slotWidth - barWidth) / 2;
              const baselineY = padTop + plotHeight;
              const isSelected = selectedBranchFilter === branch.id;
              const isHovered = hoveredBranchId === branch.id;
              const isDimmed =
                selectedBranchFilter !== 'all' &&
                selectedBranchFilter !== 'group' &&
                !isSelected;

              const segments =
                mode === 'audience'
                  ? [
                      { key: 'members', value: branch.members, color: '#10B981' },
                      { key: 'visitors', value: branch.visitors, color: '#229ED9' },
                    ]
                  : [
                      { key: 'announcements', value: branch.announcements, color: '#F59E0B' },
                      { key: 'publications', value: branch.publications, color: '#229ED9' },
                      { key: 'situations', value: branch.situations, color: '#F43F5E' },
                    ];

              const totalHeight = yMax > 0 ? (branch.total / yMax) * plotHeight : 0;
              const barTopY = baselineY - totalHeight;
              const pct =
                totalBranchLikes > 0
                  ? Math.round((branch.total / totalBranchLikes) * 100)
                  : 0;

              let currentY = baselineY;

              return (
                <g
                  key={branch.id}
                  className="cursor-pointer"
                  opacity={isDimmed ? 0.42 : 1}
                  onMouseEnter={() => setHoveredBranchId(branch.id)}
                  onMouseLeave={() => setHoveredBranchId(null)}
                  onClick={() =>
                    onSelectBranchFilter(selectedBranchFilter === branch.id ? 'all' : branch.id)
                  }
                >
                  {/* Zone de clic & survol */}
                  <rect
                    x={slotX + 4}
                    y={padTop - 8}
                    width={slotWidth - 8}
                    height={plotHeight + 44}
                    rx={8}
                    fill={
                      isSelected
                        ? 'rgba(245, 158, 11, 0.10)'
                        : isHovered
                          ? 'rgba(255, 255, 255, 0.04)'
                          : 'transparent'
                    }
                    stroke={isSelected ? 'rgba(245, 158, 11, 0.55)' : 'transparent'}
                  />

                  {/* Fond neutre de colonne */}
                  <rect
                    x={barX}
                    y={padTop}
                    width={barWidth}
                    height={plotHeight}
                    rx={6}
                    fill="rgba(255,255,255,0.03)"
                  />

                  {/* Segments empilés */}
                  {segments.map((seg) => {
                    if (seg.value <= 0 || yMax <= 0) return null;
                    const segH = (seg.value / yMax) * plotHeight;
                    currentY -= segH;
                    return (
                      <rect
                        key={seg.key}
                        x={barX}
                        y={currentY}
                        width={barWidth}
                        height={Math.max(2, segH)}
                        rx={2}
                        fill={seg.color}
                      />
                    );
                  })}

                  {/* Liseré couleur officielle de la branche sous la barre */}
                  <rect
                    x={barX}
                    y={baselineY + 3}
                    width={barWidth}
                    height={3}
                    rx={1.5}
                    fill={branch.accentColor}
                  />

                  {/* Total + % au-dessus de la barre */}
                  <text
                    x={barX + barWidth / 2}
                    y={Math.max(13, barTopY - 6)}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  >
                    {branch.total}
                    {totalBranchLikes > 0 ? ` (${pct}%)` : ''}
                  </text>

                  {/* Libellé de la branche */}
                  <text
                    x={barX + barWidth / 2}
                    y={baselineY + 20}
                    textAnchor="middle"
                    fill={isSelected || isHovered ? '#ffffff' : '#d4d4d8'}
                    fontSize="11"
                    fontWeight={isSelected ? '700' : '600'}
                  >
                    {branch.shortName}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Bandeau d'inspection de la branche survolée / sélectionnée */}
      {focusedBranch && (
        <div className="rounded-lg bg-[#1c1c1e] border border-white/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <MediaImage
              src={focusedBranch.logo}
              alt=""
              fallbackTitle={focusedBranch.shortName}
              accentColor={focusedBranch.accentColor}
              compact
              className="w-6 h-6 rounded object-contain bg-white p-0.5 shrink-0"
            />
            <span className="font-bold text-white truncate">{focusedBranch.name}</span>
            <span className="inline-flex items-center gap-1 text-rose-300 font-bold font-mono-tabular">
              <Heart className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              {focusedBranch.total}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono-tabular text-zinc-300">
            <span className="text-emerald-300">Membres : {focusedBranch.members}</span>
            <span className="text-[#60C6F7]">Visiteurs : {focusedBranch.visitors}</span>
            <span className="text-[#F59E0B]">Annonces : {focusedBranch.announcements}</span>
            <span className="text-sky-300">Publications : {focusedBranch.publications}</span>
            <span className="text-rose-300">Situations : {focusedBranch.situations}</span>
          </div>
        </div>
      )}

      {groupLikesCount > 0 && (
        <p className="text-[11px] text-zinc-400">
          Note : {groupLikesCount} interaction{groupLikesCount > 1 ? 's' : ''} transversale
          {groupLikesCount > 1 ? 's' : ''} « Groupe / Toutes les branches » non rattachée
          {groupLikesCount > 1 ? 's' : ''} à une seule branche.
        </p>
      )}
    </div>
  );
}
