'use client';

import { useState } from 'react';
import { BarChart3, Calendar, List } from 'lucide-react';
import { DashboardResults, type DashboardView } from '@/components/dashboard/ProcurementResults';
import { BuyerStatistics } from '@/components/dashboard/BuyerStatistics';
import { useLanguage } from '@/lib/language-context';

export default function ProcurementDashboardPage() {
  const [view, setView] = useState<DashboardView>('records');
  const { copy } = useLanguage();
  const views = [
    { id: 'records', label: copy('Xaridlar reyestri', 'Procurement register', 'Реестр закупок'), icon: List },
    { id: 'analysis', label: copy('Tahlil', 'Analysis', 'Аналитика'), icon: BarChart3 },
    { id: 'today', label: copy('Bugungi xaridlar', 'Today’s purchases', 'Закупки сегодня'), icon: Calendar },
  ] as const;

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <section className="rounded-2xl border border-border bg-card px-5 py-6 sm:px-8" aria-labelledby="dashboard-title">
        <h1 id="dashboard-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Dashboard
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {copy('Barcha tashkilotlarning ochiq xaridlari va umumiy ko‘rsatkichlari.', 'Open procurement records and totals across all organizations.', 'Открытые закупки и общие показатели по всем организациям.')}
        </p>
      </section>
      <div aria-label={copy('Dashboard ko‘rinishi', 'Dashboard view', 'Вид панели')} role="group"
        className="flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1.5 sm:w-fit">
        {views.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${view === id ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-100' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>
      {view === 'analysis' && <BuyerStatistics />}
      <DashboardResults view={view} />
    </div>
  );
}
