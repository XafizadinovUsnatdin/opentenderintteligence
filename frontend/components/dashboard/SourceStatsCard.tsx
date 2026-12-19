'use client';

import { memo } from 'react';
import { Database, ExternalLink, RefreshCw } from 'lucide-react';
export interface SourceTotalItem {
  key: string;
  label: string;
  total: number | null;
  error?: boolean | string;
  status?: string;
  last_fetched?: string;
}

// Map remote keys or DB keys to human-friendly labels and colors
const SOURCE_META: Record<string, { label: string; color: string; url?: string; dbKeys: string[] }> = {
  'xarid_shop_completed': { label: 'UZEX Shop (Yakunlangan)', color: 'oklch(0.5 0.18 250)', url: 'https://xarid.uzex.uz/completed-deals/shop', dbKeys: ['xarid.uzex.uz'] },
  'xarid_shop_active': { label: 'UZEX Shop (Aktiv)', color: 'oklch(0.6 0.2 250)', url: 'https://xarid.uzex.uz/not-completed-deals/shop', dbKeys: [] },
  'xarid_auction_completed': { label: 'UZEX Auksion (Yakunlangan)', color: 'oklch(0.55 0.2 30)', url: 'https://xarid.uzex.uz/completed-deals/auction', dbKeys: ['xarid.uzex.uz/auction', 'new-xarid.uzex.uz/completed-deals'] },
  'xarid_auction_active': { label: 'UZEX Auksion (Aktiv)', color: 'oklch(0.65 0.22 30)', url: 'https://xarid.uzex.uz/not-completed-deals/auction', dbKeys: [] },
  'xarid_national_completed': { label: 'UZEX Milliy (Yakunlangan)', color: 'oklch(0.5 0.18 160)', url: 'https://xarid.uzex.uz/completed-deals/national', dbKeys: ['xarid.uzex.uz/national'] },
  'xarid_national_active': { label: 'UZEX Milliy (Aktiv)', color: 'oklch(0.6 0.2 160)', url: 'https://xarid.uzex.uz/not-completed-deals/national', dbKeys: [] },
  'etender': { label: 'eTender', color: 'oklch(0.62 0.2 290)', url: 'https://etender.uzex.uz', dbKeys: ['etender.uzex.uz'] },
  'ebirja_total': { label: 'eBirja (Hammasi)', color: 'oklch(0.65 0.22 80)', url: 'https://ebirja.uz', dbKeys: ['xarid.ebirja.uz/e-shop', 'xarid.ebirja.uz/contracts/e-shop', 'xarid.ebirja.uz/national-shop', 'xarid.ebirja.uz/contracts/national-shop', 'xarid.ebirja.uz/auction', 'xarid.ebirja.uz/contracts/auction', 'xarid.ebirja.uz/selection', 'xarid.ebirja.uz/contracts/selection', 'xarid.ebirja.uz/offer-request', 'xarid.ebirja.uz/contracts/offer-request', 'xarid.ebirja.uz/tender'] },
  'cooperation': { label: 'Cooperation.uz (Katalog)', color: 'oklch(0.62 0.2 200)', url: 'https://new.cooperation.uz', dbKeys: ['new.cooperation.uz/e-catalog', 'new.cooperation.uz/e-shop', 'new.cooperation.uz/local-shop', 'new.cooperation.uz/auction'] },
  'stat_cooperation_all': { label: 'Stat Cooperation (Hammasi)', color: 'oklch(0.58 0.18 200)', url: 'https://stat-new.cooperation.uz', dbKeys: ['stat-new.cooperation.uz/all-contracts'] },
  'stat_cooperation_eshop': { label: 'Stat Cooperation (E-Shop)', color: 'oklch(0.6 0.18 200)', url: 'https://stat-new.cooperation.uz', dbKeys: ['stat-new.cooperation.uz/eshop-contracts'] },
  'stat_cooperation_auction': { label: 'Stat Cooperation (Auksion)', color: 'oklch(0.65 0.18 200)', url: 'https://stat-new.cooperation.uz', dbKeys: ['stat-new.cooperation.uz/auction-contracts'] },
};

const FALLBACK_COLORS = [
  'oklch(0.55 0.15 270)',
  'oklch(0.6 0.15 40)',
  'oklch(0.5 0.15 130)',
  'oklch(0.65 0.15 310)',
  'oklch(0.58 0.15 190)',
];

interface SourceStatsCardProps {
  bySource: Record<string, number>;
  remoteTotals?: SourceTotalItem[];
}

function SourceStatsCardComponent({ bySource, remoteTotals = [] }: SourceStatsCardProps) {
  const dbTotal = Object.values(bySource).reduce((a, b) => a + b, 0);

  // Combine remote and DB stats
  const combinedStats: any[] = [];
  const processedDbKeys = new Set<string>();

  // First add all remote totals
  if (remoteTotals && remoteTotals.length > 0) {
    remoteTotals.forEach((remote, index) => {
      const meta = SOURCE_META[remote.key];
      const label = meta?.label || remote.label;
      const color = meta?.color || FALLBACK_COLORS[index % FALLBACK_COLORS.length];
      const url = meta?.url;
      const dbKeys = meta?.dbKeys || [];

      // Sum DB counts for this remote source
      let dbCount = 0;
      dbKeys.forEach(k => {
        dbCount += bySource[k] || 0;
        processedDbKeys.add(k);
      });

      combinedStats.push({
        key: remote.key,
        label,
        color,
        url,
        dbCount,
        remoteCount: remote.total,
        remoteError: remote.error,
        isRemoteOnly: dbKeys.length === 0 && dbCount === 0
      });
    });
  }

  // Then add remaining DB sources that weren't mapped
  Object.entries(bySource).forEach(([dbKey, count], index) => {
    if (!processedDbKeys.has(dbKey) && count > 0) {
      combinedStats.push({
        key: dbKey,
        label: dbKey,
        color: FALLBACK_COLORS[index % FALLBACK_COLORS.length],
        url: undefined,
        dbCount: count,
        remoteCount: null,
        remoteError: null,
        isRemoteOnly: false
      });
    }
  });

  // Sort: sources with highest dbCount first, then remoteCount
  combinedStats.sort((a, b) => {
    if (b.dbCount !== a.dbCount) return b.dbCount - a.dbCount;
    return (b.remoteCount || 0) - (a.remoteCount || 0);
  });

  if (combinedStats.length === 0) {
    return (
      <div className="glassmorphism-card p-6 rounded-xl border border-white/10 dark:border-white/5 bg-white/50 dark:bg-black/20">
        <div className="flex items-center gap-2 mb-4">
          <Database size={18} className="text-primary" />
          <h3 className="text-md font-semibold text-foreground">Manbalar bo'yicha ma'lumot bazasi</h3>
        </div>
        <p className="text-sm text-muted-foreground">Ma'lumot yo'q</p>
      </div>
    );
  }

  return (
    <div className="glassmorphism-card p-6 rounded-xl border border-white/10 dark:border-white/5 bg-white/50 dark:bg-black/20">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Database size={18} className="text-primary" />
          <h3 className="text-md font-semibold text-foreground">Manbalar holati (Lokal vs API)</h3>
        </div>
        <span className="text-xs text-muted-foreground bg-primary/10 px-2.5 py-1 rounded-full font-medium">
          Lokal DB: {dbTotal.toLocaleString()} ta
        </span>
      </div>

      <div className="space-y-4">
        {combinedStats.map((stat) => {
          const hasRemote = stat.remoteCount !== null;
          const remoteCount = stat.remoteCount || 0;
          const maxCount = Math.max(stat.dbCount, remoteCount);
          const percent = maxCount > 0 ? (stat.dbCount / maxCount) * 100 : 0;

          return (
            <div key={stat.key} className="group">
              <div className="flex items-center justify-between mb-1.5 gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: stat.color }}
                  />
                  <span className="text-sm text-foreground font-medium truncate" title={stat.label}>
                    {stat.label}
                  </span>
                  {stat.url && (
                    <a
                      href={stat.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="opacity-0 group-hover:opacity-60 hover:!opacity-100 transition-opacity flex-shrink-0"
                    >
                      <ExternalLink size={12} className="text-muted-foreground" />
                    </a>
                  )}
                </div>
                
                <div className="flex items-center gap-3 flex-shrink-0 text-sm tabular-nums">
                  <div className="flex flex-col items-end">
                    <span className="text-xs text-muted-foreground leading-none mb-1">Lokal DB</span>
                    <span className="font-bold text-foreground">
                      {stat.dbCount > 0 ? stat.dbCount.toLocaleString() : '-'}
                    </span>
                  </div>
                  
                  <div className="w-px h-6 bg-white/10 mx-1"></div>
                  
                  <div className="flex flex-col items-end">
                    <span className="text-xs text-muted-foreground leading-none mb-1 flex items-center gap-1">
                      Manba API
                      {stat.remoteError && (
                        <span className="text-red-500 text-[10px]" title={stat.remoteError}>
                          (Xato)
                        </span>
                      )}
                    </span>
                    <span className={`font-bold ${hasRemote ? 'text-primary' : 'text-muted-foreground'}`}>
                      {hasRemote ? (remoteCount === -1 ? 'Mavjud emas' : remoteCount.toLocaleString()) : (stat.remoteError ? 'Xato' : 'Kutilmoqda...')}
                    </span>
                  </div>
                </div>
              </div>
              
              {/* Progress bar comparing DB count vs Remote count */}
              {!stat.isRemoteOnly && hasRemote && remoteCount > 0 && (
                <div className="h-1.5 w-full bg-black/5 dark:bg-white/5 rounded-full overflow-hidden mt-2 relative">
                  {/* Background representing total remote capacity */}
                  <div className="absolute inset-0 bg-primary/20" />
                  {/* Foreground representing how much we have in DB */}
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out absolute left-0 top-0"
                    style={{
                      width: `${percent}%`,
                      backgroundColor: stat.color,
                      opacity: 0.85,
                    }}
                  />
                </div>
              )}
              {!stat.isRemoteOnly && hasRemote && remoteCount > 0 && (
                 <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                    <span>Lokal: {percent.toFixed(1)}%</span>
                    <span>Qolgan: {Math.max(0, remoteCount - stat.dbCount).toLocaleString()}</span>
                 </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const SourceStatsCard = memo(SourceStatsCardComponent);
