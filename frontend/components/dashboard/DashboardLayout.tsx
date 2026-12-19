'use client';

import { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { ChatWidget } from './ChatWidget';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-background [--sidebar-size:16rem] data-[sidebar=collapsed]:[--sidebar-size:5rem]" data-sidebar={isSidebarCollapsed ? "collapsed" : "expanded"}>
      <Sidebar 
        isOpen={isMobileMenuOpen} 
        onClose={() => setIsMobileMenuOpen(false)} 
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />
      <Header
        isMobileMenuOpen={isMobileMenuOpen}
        onMenuToggle={setIsMobileMenuOpen}
      />
      <main className="min-w-0 pt-16 md:ml-[var(--sidebar-size)] sidebar-content-motion">
        <div className="p-4 md:p-8">
          {children}
        </div>
      </main>
      <ChatWidget />
    </div>
  );
}
