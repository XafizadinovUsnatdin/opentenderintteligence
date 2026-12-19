'use client';

import { BarChart as RechartsBar, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { useLanguage } from '@/lib/language-context';

const COLORS = {
  'e-tender': 'oklch(0.488 0.243 264.376)',
  'xt-xarid': 'oklch(0.67 0.245 39.338)',
  'cooperation': 'oklch(0.704 0.191 22.216)',
  'other': 'oklch(0.6 0.1 200)'
};

interface Props {
  data: Record<string, number>;
  title?: string;
  colorMap?: Record<string, string>;
  layout?: 'horizontal' | 'vertical';
  sortBy?: 'value' | 'name' | 'none';
  extraHeader?: React.ReactNode;
}

export function BarChartComponent({ 
  data, 
  title = "Manbalar bo'yicha statistika", 
  colorMap = COLORS,
  layout = 'vertical',
  sortBy = 'value',
  extraHeader
}: Props) {
  const { language, copy } = useLanguage();
  const chartData = Object.entries(data).map(([key, value]) => ({
    name: key,
    value: value,
    fill: colorMap[key as keyof typeof colorMap] || colorMap['other'] || 'oklch(0.6 0.1 200)'
  }));

  if (sortBy === 'value') {
    chartData.sort((a, b) => b.value - a.value);
  } else if (sortBy === 'name') {
    chartData.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  }

  const isVertical = layout === 'vertical';

  return (
    <div className="glassmorphism-card p-6 rounded-xl border border-white/10 dark:border-white/5 bg-white/50 dark:bg-black/20">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        {extraHeader}
      </div>
      <ResponsiveContainer width="100%" height={isVertical ? Math.max(380, chartData.length * 48) : 320}>
        <RechartsBar 
          data={chartData} 
          layout={layout} 
          margin={isVertical ? { top: 20, right: 90, left: 190, bottom: 20 } : { top: 30, right: 20, left: 20, bottom: 20 }}
        >
          {isVertical ? (
            <>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(150,150,150,0.1)" horizontal={false} />
              <XAxis type="number" stroke="oklch(0.708 0 0)" />
              <YAxis 
                dataKey="name" 
                type="category" 
                stroke="oklch(0.708 0 0)" 
                tick={{ fill: 'currentColor', fontSize: 12 }} 
                width={180} 
                interval={0}
                tickFormatter={(val: string) => (val && val.length > 24 ? `${val.substring(0, 24)}...` : val)}
              />
            </>
          ) : (
            <>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(150,150,150,0.1)" vertical={false} />
              <XAxis dataKey="name" stroke="oklch(0.708 0 0)" tick={{ fill: 'currentColor', fontSize: 12 }} interval={0} />
              <YAxis type="number" stroke="oklch(0.708 0 0)" />
            </>
          )}
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--popover)',
              border: '1px solid var(--border)',
              borderRadius: '0.5rem',
              color: 'var(--popover-foreground)'
            }}
            itemStyle={{ color: 'var(--popover-foreground)' }}
            labelStyle={{ color: 'var(--muted-foreground)', marginBottom: '4px' }}
            cursor={{ fill: 'rgba(150,150,150,0.05)' }}
            formatter={(value: any) => [Number(value).toLocaleString(language), copy('Soni', 'Count', 'Количество')]}
          />
          <Bar 
            dataKey="value" 
            name={copy('Soni', 'Count', 'Количество')}
            radius={isVertical ? [0, 8, 8, 0] : [8, 8, 0, 0]}
            barSize={24}
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
            <LabelList 
              dataKey="value" 
              position={isVertical ? "right" : "top"} 
              fill="currentColor" 
              fontSize={12} 
              style={{ fontWeight: 600 }}
              formatter={(val: any) => (val !== undefined && val !== null ? Number(val).toLocaleString(language) : '')}
            />
          </Bar>
        </RechartsBar>
      </ResponsiveContainer>
    </div>
  );
}
