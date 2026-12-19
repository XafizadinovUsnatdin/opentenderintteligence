'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Settings, LogOut, X, ChevronLeft, ChevronRight, LayoutDashboard, Network, ShieldAlert, GitCompareArrows, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/lib/language-context';
import { useRef, useEffect } from 'react';

interface SidebarProps {
  isOpen: boolean;
  onClose?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function Sidebar({ isOpen, onClose, isCollapsed, onToggleCollapse }: SidebarProps) {
  const pathname = usePathname();
  const { copy } = useLanguage();
  const settings = copy('Sozlamalar', 'Settings', 'Настройки');
  const logout = copy('Chiqish', 'Sign out', 'Выйти');
  const appName = 'XaridScan';
  const router = useRouter();
  const touchStartX = useRef(0);

  const handleLogout = () => {
    document.cookie = 'auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    router.push('/login');
    router.refresh();
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleTouchStart = (e: TouchEvent) => {
      touchStartX.current = e.touches[0].clientX;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const touchEndX = e.changedTouches[0].clientX;
      const diff = touchStartX.current - touchEndX;
      
      if (diff > 50) {
        onClose?.();
      }
    };

    window.addEventListener('touchstart', handleTouchStart);
    window.addEventListener('touchend', handleTouchEnd);
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleEscape);

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  const NAVIGATION_ITEMS = [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: copy('Tashkilotlar tahlili', 'Organizations', 'Организации'), href: '/dashboard/organizations', icon: Network },
    { label: copy('Taqqoslash', 'Comparison', 'Сравнение'), href: '/dashboard/compare', icon: GitCompareArrows },
    { label: copy('Narx tahlili', 'Price Intelligence', 'Аналитика цен'), href: '/dashboard/price-intelligence', icon: TrendingUp },
    { label: copy('Xavf tahlili', 'Risk analysis', 'Анализ рисков'), href: '/dashboard/risk-analysis', icon: ShieldAlert },
  ];

  const handleLinkClick = () => {
    onClose?.();
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className={cn(
        "hidden md:flex fixed left-0 top-0 z-40 h-screen border-r border-sidebar-border bg-sidebar p-4 flex-col w-[var(--sidebar-size)] sidebar-panel-motion"
      )}>
        {/* Toggle Button */}
        <button 
          onClick={onToggleCollapse}
          aria-label={isCollapsed ? copy('Menyuni kengaytirish', 'Expand sidebar', 'Развернуть меню') : copy('Menyuni ixchamlash', 'Collapse sidebar', 'Свернуть меню')}
          aria-expanded={!isCollapsed}
          className="absolute -right-3 top-10 bg-primary text-primary-foreground rounded-full p-1 shadow-lg z-50 hover:scale-110 transition-transform"
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>

        <div className="flex h-10 items-center">
          {!isCollapsed && <Link href="/dashboard" className="pl-3 text-xl font-semibold tracking-tight text-foreground">{appName}</Link>}
        </div>

        {/* Navigation */}
        <nav className="space-y-2 flex-1 mt-4">
          {NAVIGATION_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.href === '/dashboard' 
              ? pathname === item.href 
              : pathname === item.href || pathname.startsWith(item.href + '/');

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={handleLinkClick}
                className={cn(
                  'flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-200 dark:border-emerald-800 dark:bg-emerald-900/45 dark:text-emerald-100'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground border border-transparent',
                  isCollapsed ? 'justify-center gap-0 px-0' : ''
                )}
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon size={18} />
                <span aria-hidden={isCollapsed} className={cn('truncate whitespace-nowrap sidebar-label-motion', isCollapsed ? 'w-0 -translate-x-1 opacity-0' : 'opacity-100')}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="space-y-2 mt-auto pt-8 border-t border-white/10">
          <Link
            href="/dashboard/settings"
            onClick={handleLinkClick}
            className={cn(
              'flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
              pathname === '/dashboard/settings'
                ? 'bg-emerald-100 text-emerald-900 border-emerald-200 dark:border-emerald-800 dark:bg-emerald-900/45 dark:text-emerald-100'
                : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground border border-transparent',
              isCollapsed ? "justify-center px-0" : ""
            )}
            aria-label={settings}
            title={isCollapsed ? settings : undefined}
          >
            <Settings size={18} />
            {!isCollapsed && <span className="truncate">{settings}</span>}
          </Link>

          <button 
            onClick={handleLogout}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-destructive hover:bg-destructive/10 border border-transparent transition-all duration-200",
              isCollapsed ? "justify-center px-0" : ""
            )}
            aria-label={logout}
            title={isCollapsed ? logout : undefined}
          >
            <LogOut size={18} />
            {!isCollapsed && <span className="truncate">{logout}</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Overlay Menu */}
      <div aria-hidden={!isOpen} inert={!isOpen}
        className={cn('fixed inset-0 z-[60] md:hidden sidebar-backdrop-motion', isOpen ? 'opacity-100' : 'pointer-events-none opacity-0')}>
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Menu Panel */}
          <aside className={cn('absolute left-0 top-0 flex h-dvh w-64 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar p-6 sidebar-drawer-motion', isOpen ? 'translate-x-0' : '-translate-x-full')}>
            {/* Header with Logo and Close Button */}
            <div className="flex items-center justify-between mb-8">
              <Link href="/dashboard" onClick={handleLinkClick} className="text-lg font-semibold tracking-tight text-foreground">
                {appName}
              </Link>
              <button
                onClick={onClose}
                className="flex-shrink-0 p-2 text-foreground hover:text-primary hover:bg-white/10 rounded-lg transition-all"
                aria-label={copy('Yon menyuni yopish', 'Close navigation', 'Закрыть навигацию')}
              >
                <X size={24} />
              </button>
            </div>

            {/* Navigation Content */}
            <nav className="space-y-2 flex-1">
              {NAVIGATION_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = item.href === '/dashboard' 
                  ? pathname === item.href 
                  : pathname === item.href || pathname.startsWith(item.href + '/');

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={handleLinkClick}
                    className={cn(
                      'flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
                      isActive
                        ? 'bg-emerald-100 text-emerald-900 border-emerald-200 dark:border-emerald-800 dark:bg-emerald-900/45 dark:text-emerald-100'
                        : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground border border-transparent'
                    )}
                  >
                    <Icon size={18} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Bottom Actions */}
            <div className="space-y-2 mt-auto pt-8 border-t border-white/10">
              <Link
                href="/dashboard/settings"
                onClick={handleLinkClick}
                className={cn(
                  'flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
                  pathname === '/dashboard/settings'
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-200 dark:border-emerald-800 dark:bg-emerald-900/45 dark:text-emerald-100'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground border border-transparent'
                )}
              >
                <Settings size={18} />
                <span>{settings}</span>
              </Link>

              <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-destructive hover:bg-destructive/10 border border-transparent transition-all duration-200">
                <LogOut size={18} />
                <span>{logout}</span>
              </button>
            </div>
          </aside>
        </div>
    </>
  );
}
