'use client';

import { useLanguage } from './language-context';
import { type Language } from './i18n';

export function useLanguageSafe(): { language: Language; setLanguage: (lang: Language) => void } {
  try {
    return useLanguage();
  } catch (error) {
    // Return default values if context is not available
    return {
      language: 'en',
      setLanguage: () => {},
    };
  }
}
