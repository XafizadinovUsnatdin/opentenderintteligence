'use client';

import { Globe2 } from 'lucide-react';
import { type Language } from '@/lib/i18n';
import { useLanguage } from '@/lib/language-context';

export function LanguageSwitcher() {
  const { language, setLanguage, copy } = useLanguage();

  return (
    <label className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-2 py-1 text-sm text-foreground">
      <Globe2 size={16} aria-hidden="true" />
      <select aria-label={copy('Til', 'Language', 'Язык')} value={language}
        onChange={event => setLanguage(event.target.value as Language)}
        className="bg-card py-0.5 text-xs font-semibold text-foreground">
        <option value="uz" lang="uz">UZ</option>
        <option value="ru" lang="ru">RU</option>
        <option value="en" lang="en">EN</option>
      </select>
    </label>
  );
}
