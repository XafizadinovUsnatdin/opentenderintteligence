'use client';

import { PieChart as RechartsPieChart, Pie as RechartsPie, Cell, Legend, Tooltip, ResponsiveContainer } from 'recharts';
import { useLanguage } from '@/lib/language-context';

const COLORS = [
  'oklch(0.488 0.243 264.376)', // Primary Blue
  'oklch(0.67 0.245 39.338)',   // Secondary Orange
  'oklch(0.704 0.191 22.216)',  // Red
  'oklch(0.6 0.1 200)',         // Teal
  'oklch(0.8 0.1 100)',         // Yellowish
  'oklch(0.65 0.15 150)',       // Light Green
  'oklch(0.55 0.2 320)',        // Purple
  'oklch(0.75 0.12 180)',       // Mint
  'oklch(0.5 0.15 30)',         // Dark Orange/Brown
  'oklch(0.7 0.15 350)',        // Pink
];

interface Props {
  data: Record<string, number>;
  title?: string;
}

export function PieChartComponent({ data, title = "E'lon turlari" }: Props) {
  const { language } = useLanguage();
  // Sort entries descending
  const sortedEntries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const chartData = sortedEntries.map(([name, value]) => ({ name, value }));
  const total = chartData.reduce((acc, curr) => acc + curr.value, 0);

  return (
    <div className="glassmorphism-card p-6 rounded-xl border border-white/10 dark:border-white/5 bg-white/50 dark:bg-black/20 h-[500px] flex flex-col">
      <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
      
      {/* Fixed-height container for the chart to guarantee it renders cleanly and doesn't get covered */}
      <div className="h-[220px] w-full flex-shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <RechartsPieChart>
            <RechartsPie 
              data={chartData} 
              cx="50%" 
              cy="50%" 
              labelLine={false} 
              label={({ percent }) => (percent !== undefined && percent > 0.01) ? `${(percent * 100).toFixed(1)}%` : ''}
              outerRadius={80}
              innerRadius={40}
              dataKey="value"
            >
              {chartData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[index % COLORS.length]}
                />
              ))}
            </RechartsPie>
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--popover)',
                border: '1px solid var(--border)',
                borderRadius: '0.5rem',
                color: 'var(--popover-foreground)'
              }}
              formatter={(value: any, name: any) => [Number(value).toLocaleString(language), String(name || '')]}
            />
          </RechartsPieChart>
        </ResponsiveContainer>
      </div>

      {/* Scrollable single column legend showing max 6 elements cleanly before scrolling */}
      <div className="flex-1 overflow-y-auto mt-4 pr-1 border-t border-black/10 dark:border-white/10 pt-4 scrollbar-thin max-h-[198px]">
        <div className="flex flex-col gap-1.5 text-xs">
          {chartData.map((entry, index) => {
            const percent = total > 0 ? ((entry.value / total) * 100).toFixed(1) : '0';
            const color = COLORS[index % COLORS.length];
            return (
              <div key={index} className="flex items-center gap-2 hover:bg-black/5 dark:hover:bg-white/5 p-1 h-7 rounded transition-colors" title={entry.name}>
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                <span className="text-muted-foreground truncate flex-1">
                  {entry.name}
                </span>
                <span className="font-semibold text-foreground text-right flex-shrink-0 pl-1">
                  {entry.value.toLocaleString(language)} ({percent}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
