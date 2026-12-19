'use client';

import { useEffect, useState, memo } from 'react';
import { useLanguage } from '@/lib/language-context';

interface KPICardProps {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  trend?: number;
  suffix?: string;
}

function KPICardComponent({ title, value, icon, trend, suffix = '' }: KPICardProps) {
  const { language } = useLanguage();
  const [displayValue, setDisplayValue] = useState<number | string>(typeof value === 'number' ? 0 : value);

  useEffect(() => {
    if (typeof value !== 'number') {
      setDisplayValue(value);
      return;
    }

    let animationFrameId: number;
    let currentValue = 0;
    const increment = value / 60; // Animate over 60 frames (~1 second at 60fps)

    const animate = () => {
      currentValue += increment;
      if (currentValue < value) {
        setDisplayValue(Math.floor(currentValue));
        animationFrameId = requestAnimationFrame(animate);
      } else {
        setDisplayValue(value);
      }
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationFrameId);
  }, [value]);

  const formattedValue = typeof displayValue === 'number' ? displayValue.toLocaleString(language) : displayValue;

  return (
    <div className="glassmorphism-card p-6 rounded-xl border border-white/10 dark:border-white/5 bg-white/50 dark:bg-black/20 flex flex-col justify-between h-full hover:bg-white/60 dark:hover:bg-black/30 transition-colors">
      <div className="flex justify-between items-start mb-4 gap-2">
        <p className="text-sm font-medium text-muted-foreground truncate" title={title}>{title}</p>
        <div className="p-2 bg-primary/10 rounded-lg shrink-0">
          {icon}
        </div>
      </div>
      <div>
        <h3 className="text-lg sm:text-xl md:text-2xl font-bold text-foreground break-words" title={formattedValue.toString()}>
          {formattedValue}
          {suffix && <span className="text-sm font-normal text-muted-foreground ml-1">{suffix}</span>}
        </h3>
      </div>
    </div>
  );
}

export const KPICard = memo(KPICardComponent);
