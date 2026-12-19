'use client';

import { useEffect, useRef, useState } from 'react';
import { LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { API_BASE_URL, getAuthHeaders } from '@/lib/api';
import { useLanguage } from '@/lib/language-context';
import { LanguageSwitcher } from './LanguageSwitcher';

interface HeaderProps {
  isMobileMenuOpen: boolean;
  onMenuToggle: (isOpen: boolean) => void;
}

export function Header({ isMobileMenuOpen, onMenuToggle }: HeaderProps) {
  const router = useRouter();
  const { copy } = useLanguage();
  const [isDark, setIsDark] = useState(true);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [username, setUsername] = useState('');
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));

    const controller = new AbortController();
    fetch(`${API_BASE_URL}/auth/me`, { headers: getAuthHeaders(), signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(profile => { if (profile) setUsername(profile.username); })
      .catch(() => { /* Signing out remains available if the profile request fails. */ });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!isUserMenuOpen) return;
    function closeOutside(event: PointerEvent) {
      if (!userMenuRef.current?.contains(event.target as Node)) setIsUserMenuOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsUserMenuOpen(false);
    }
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isUserMenuOpen]);

  function toggleTheme() {
    const nextDark = !document.documentElement.classList.contains('dark');
    setIsDark(nextDark);
    document.documentElement.classList.toggle('dark', nextDark);
    localStorage.setItem('theme', nextDark ? 'dark' : 'light');
  }

  function handleLogout() {
    document.cookie = 'auth_token=; path=/; max-age=0';
    localStorage.removeItem('username');
    localStorage.removeItem('user_role');
    router.replace('/login');
  }

  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-border bg-background/95 backdrop-blur-md md:left-[var(--sidebar-size)] sidebar-header-motion">
      <div className="flex items-center justify-between px-4 md:justify-end md:px-8 py-4">
        {/* Mobile Hamburger */}
        <button
          onClick={() => onMenuToggle(!isMobileMenuOpen)}
          className="md:hidden text-foreground hover:text-primary transition-colors"
          aria-label={isMobileMenuOpen ? copy('Menyuni yopish', 'Close menu', 'Закрыть меню') : copy('Menyuni ochish', 'Open menu', 'Открыть меню')}
          aria-expanded={isMobileMenuOpen}
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        {/* Right Actions */}
        <div className="flex items-center gap-2 md:gap-4">


          <LanguageSwitcher />

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="text-foreground hover:text-primary transition-colors"
            aria-label={isDark ? copy('Och mavzu', 'Light mode', 'Светлая тема') : copy('Qorong‘i mavzu', 'Dark mode', 'Тёмная тема')}
          >
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          {/* User Menu */}
          <div className="relative" ref={userMenuRef}>
            <button
              onClick={() => setIsUserMenuOpen(open => !open)}
              aria-label={copy('Hisob menyusi', 'Account menu', 'Меню аккаунта')}
              aria-expanded={isUserMenuOpen}
              className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-primary/60 hover:from-primary/90 hover:to-primary/50 transition-all flex items-center justify-center text-primary-foreground font-semibold text-sm"
            >
              {username.charAt(0).toUpperCase() || '•'}
            </button>
            {isUserMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-[#0a0a0a] border border-black/10 dark:border-white/10 rounded-lg shadow-lg z-50">
                <div className="px-4 py-3 border-b border-black/10 dark:border-white/10">
                  <p className="text-sm font-medium text-foreground">{username || copy('Hisob', 'Account', 'Аккаунт')}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors flex items-center gap-2 rounded-b-lg"
                >
                  <LogOut size={16} />
                  {copy('Tizimdan chiqish', 'Sign out', 'Выйти')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
