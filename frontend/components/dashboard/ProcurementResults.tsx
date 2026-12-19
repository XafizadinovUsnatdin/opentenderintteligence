'use client';

import { useLanguage } from '@/lib/language-context';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { KPICard } from '@/components/dashboard/KPICard';
import { BarChartComponent } from '@/components/dashboard/BarChart';
import { PieChartComponent } from '@/components/dashboard/PieChart';
import { Building2, Calendar, Database, List, Store } from 'lucide-react';
import { fetchPaymentStatuses, fetchStats, fetchTenders, fetchTenderDetails, formatStatus, type FetchStatsParams, type StatsResponse } from '@/lib/api';
import { TenderDetail } from '@/components/tenders/TenderDetail';
import { FilterSection } from '@/components/tenders/FilterSection';
import { ProviderDetail } from '@/components/tenders/ProviderDetail';

import { TendersTable } from '@/components/tenders/TendersTable';

export type DashboardView = 'records' | 'analysis' | 'today';
export type StirRole = 'participant_inn' | 'customer_inn' | 'provider_inn';
export type StirScope = Pick<FetchStatsParams, StirRole>;
const allOrganizations: StirScope = {};

function statusValues(selection: string) {
  if (selection === 'all') return undefined;
  if (selection === 'none') return [''];
  return selection.split(',').map(decodeURIComponent);
}

export function DashboardResults({ scope = allOrganizations, view }: { scope?: StirScope; view: DashboardView }) {
  const { copy } = useLanguage();
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [topLotsLimit, setTopLotsLimit] = useState<number>(10);
  const [topProvidersLimit, setTopProvidersLimit] = useState<number>(1000);

  // Tenders table state
  const [tenders, setTenders] = useState<any[]>([]);
  const [recordCount, setRecordCount] = useState<{ filters: object; value: number } | null>(null);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [isTableLoading, setIsTableLoading] = useState(true);
  const [tableError, setTableError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [source, setSource] = useState('all');
  const [type, setType] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [dealStatus, setDealStatus] = useState('all');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [years, setYears] = useState('all');

  // Today's tenders state
  const [todayTenders, setTodayTenders] = useState<any[]>([]);
  const [isTodayLoading, setIsTodayLoading] = useState(false);
  const [todayError, setTodayError] = useState('');

  // Top Providers filter states
  const [topProviders, setTopProviders] = useState<any[]>([]);
  const [topProvidersDealStatus, setTopProvidersDealStatus] = useState<string>('all');
  const [topProvidersPaymentStatus, setTopProvidersPaymentStatus] = useState<string>('all');

  // Selected drawers states
  const [selectedTender, setSelectedTender] = useState<any | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<any | null>(null);

  const [sourceOptions, setSourceOptions] = useState<string[]>([]);
  const [typeOptions, setTypeOptions] = useState<string[]>([]);
  const [dealStatusOptions, setDealStatusOptions] = useState<string[]>([]);
  const [paymentStatusOptions, setPaymentStatusOptions] = useState<string[]>([]);
  const [paymentStatusesState, setPaymentStatusesState] = useState<'idle' | 'loading' | 'loaded' | 'failed'>('idle');
  const statsMode = view === 'analysis' ? 'analysis' : 'overview';
  const [selectedSourceForYearStats, setSelectedSourceForYearStats] = useState<string>('xarid.uzex.uz');

  const loadStats = useCallback(async (signal: AbortSignal) => {
    try {
      const data = await fetchStats({
        ...scope,
        top_limit: 30, mode: statsMode,
      }, signal);
      if (signal.aborted) return;
      setStats(data);
      if (data) {
        const dbSources = Object.keys(data.by_source || {});
        setSourceOptions(dbSources);
        setTypeOptions(Object.keys(data.by_category));
        setDealStatusOptions(data.deal_status_options.map(encodeURIComponent));
      }
      setError(null);
    } catch (err) {
      if (signal.aborted) return;
      console.error("Error fetching stats:", err);
      setError("Ma'lumotlarni yuklashda xatolik yuz berdi.");
    }
  }, [scope, statsMode]);

  async function loadPaymentStatusOptions() {
    if (paymentStatusesState === 'loading' || paymentStatusesState === 'loaded') return;
    setPaymentStatusesState('loading');
    try {
      const options = await fetchPaymentStatuses(scope);
      setPaymentStatusOptions(options.filter(Boolean).map(encodeURIComponent));
      setPaymentStatusesState('loaded');
    } catch {
      setPaymentStatusesState('failed');
    }
  }

  const loadTopProviders = useCallback(async () => {
    try {
      const data = await fetchStats({
        ...scope,
        top_limit: 1000, mode: 'providers',
        deal_status_values: statusValues(topProvidersDealStatus),
        payment_status_values: statusValues(topProvidersPaymentStatus),
      });
      setTopProviders(data.top_providers || []);
    } catch (err) {
      console.error("Error loading top providers:", err);
    }
  }, [scope, topProvidersDealStatus, topProvidersPaymentStatus]);

  const listFilters = useMemo(() => ({
    ...scope,
    source_name: source,
    procedure_type: type,
    q: searchQuery,
    start_date: startDate,
    end_date: endDate,
    deal_status_values: statusValues(dealStatus),
    payment_status_values: statusValues(paymentStatus),
    filter_end_date: filterEndDate,
    years,
  }), [scope, source, type, searchQuery, startDate, endDate, dealStatus, paymentStatus, filterEndDate, years]);
  const totalItems = recordCount?.filters === listFilters ? recordCount.value : null;

  useEffect(() => {
    if (view !== 'records') return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const data = await fetchTenders({ ...listFilters, count_mode: 'only' }, controller.signal);
      if (!controller.signal.aborted && !data.error && typeof data.total === 'number') {
        setRecordCount({ filters: listFilters, value: data.total });
      }
    }, listFilters.q ? 450 : 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [listFilters, view]);

  useEffect(() => {
    if (view !== 'records') return;
    const controller = new AbortController();
    setIsTableLoading(true);
    setTableError('');
    const timer = setTimeout(() => {
      fetchTenders({ ...listFilters, page, page_size: pageSize, count_mode: 'skip' }, controller.signal).then((data) => {
        if (controller.signal.aborted) return;
        setTenders(data.items || []);
        setHasNextPage(data.has_next === true);
        setTableError(data.error ? 'Xaridlar ro‘yxatini yuklab bo‘lmadi.' : '');
        setIsTableLoading(false);
      });
    }, listFilters.q ? 260 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [listFilters, page, pageSize, view]);

  const getTodayDateString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const loadTodayTenders = useCallback(async () => {
    try {
      setIsTodayLoading(true);
      setTodayError('');
      const todayStr = getTodayDateString();

      const addedData = await fetchTenders({
        ...scope,
        page: 1,
        page_size: 100,

        start_date: todayStr,
        end_date: todayStr
      });

      const endingData = await fetchTenders({
        ...scope,
        page: 1,
        page_size: 100,

        filter_end_date: todayStr
      });

      if (addedData.error || endingData.error) throw new Error('Could not load today’s records');
      const added = addedData.items || [];
      const ending = endingData.items || [];

      const combined = [...added];
      const seenIds = new Set(added.map((item: any) => item.id || item.lot_id));
      for (const item of ending) {
        const key = item.id || item.lot_id;
        if (!seenIds.has(key)) {
          combined.push(item);
          seenIds.add(key);
        }
      }

      setTodayTenders(combined);
    } catch (err) {
      setTodayError('Bugungi yozuvlarni yuklab bo‘lmadi.');
      console.error("Error loading today's tenders:", err);
    } finally {
      setIsTodayLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    const controller = new AbortController();
    loadStats(controller.signal);
    return () => controller.abort();
  }, [loadStats]);
  useEffect(() => { if (view === 'analysis') loadTopProviders(); }, [view, loadTopProviders]);
  useEffect(() => { if (view === 'today') loadTodayTenders(); }, [view, loadTodayTenders]);

  const handleSelectTenderById = async (id: number) => {
    try {
      const details = await fetchTenderDetails(id);
      if (details) {
        setSelectedTender(details);
      }
    } catch (err) {
      console.error("Error fetching tender details:", err);
    }
  };

  const handleExportAll = async () => {
    const batchSize = 2000;
    const records = [];
    let hasNext = true;
    for (let exportPage = 1; hasNext; exportPage++) {
      const data = await fetchTenders({ ...listFilters, page: exportPage, page_size: batchSize, count_mode: 'skip' });
      if (data.error) {
        setTableError('Eksportni yakunlab bo‘lmadi.');
        throw new Error('Could not export all filtered records');
      }
      records.push(...data.items);
      hasNext = data.has_next === true;
    }
    return records;
  };

  const formatCurrency = (val: number | undefined) => {
    if (!val) return '0 so\'m';
    if (val >= 1000000000) return `${(val / 1000000000).toFixed(2)} mlrd so'm`;
    if (val >= 1000000) return `${(val / 1000000).toFixed(2)} mln so'm`;
    return `${val.toLocaleString()} so'm`;
  };

  const defaultStats = {
    total_tenders: 0,
    customer_count: 0,
    provider_count: 0,
    total_value: 0,
    total_start_cost: 0,
    active_tenders: 0,
    active_tenders_value: 0,
    completed_tenders: 0,
    by_source: {},
    by_category: {},
    by_region: {},
    top_providers: [],
    top_customers: [],
    top_products: [],
    by_year: {},
    by_deal_status: {},
    by_payment_status: {},
    deal_status_options: [],
    payment_status_options: [],
    top_expensive_lots: [],
    sources_years_distribution: [],
    rate_limited_sources: []
  };

  const data = stats || defaultStats;

  const uniqueSourcesWithYearStats = Array.from(new Set(
    (data.sources_years_distribution || []).map((item: any) => item.source_name)
  ));
  if (uniqueSourcesWithYearStats.length === 0) {
    uniqueSourcesWithYearStats.push('xarid.uzex.uz');
  }

  const yearStatsSource = uniqueSourcesWithYearStats.includes(selectedSourceForYearStats)
    ? selectedSourceForYearStats
    : uniqueSourcesWithYearStats[0];

  const selectedSourceYearStatsData: Record<string, number> = {};
  (data.sources_years_distribution || [])
    .filter((item: any) => item.source_name === yearStatsSource)
    .forEach((item: any) => {
      selectedSourceYearStatsData[item.year] = item.count;
    });

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="rounded-xl bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-300">{copy('Statistikani yuklab bo‘lmadi.', 'Could not load statistics.', 'Не удалось загрузить статистику.')}</p>}
      {stats ? (
        <section aria-label={copy("Xaridlar statistikasi", "Procurement statistics", "Статистика закупок")} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KPICard title={copy("Xarid yozuvlari", "Procurement records", "Записи о закупках")} value={data.total_tenders} icon={<List size={20} />} />
          <KPICard title={copy("Buyurtmachilar", "Buyers", "Заказчики")} value={data.customer_count} icon={<Building2 size={20} />} />
          <KPICard title={copy("Yetkazib beruvchilar", "Suppliers", "Поставщики")} value={data.provider_count} icon={<Store size={20} />} />
          <KPICard title={copy("Manba bo‘limlari", "Source sections", "Разделы источников")} value={Object.keys(data.by_source).length} icon={<Database size={20} />} />
        </section>
      ) : !error && <p role="status" className="text-sm text-muted-foreground">{copy("Statistika yuklanmoqda…", "Loading statistics…", "Загрузка статистики…")}</p>}

      {view === 'analysis' && (stats?.total_tenders === 0 ? (
        <p className="rounded-xl border border-border p-6 text-center text-muted-foreground">{copy("Tahlil uchun xarid yozuvlari topilmadi.", "No procurement records to analyze.", "Нет записей для анализа.")}</p>
      ) : (
      <div className="space-y-6">
      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BarChartComponent data={data.by_year} title={copy("Yillar bo'yicha statistika", "Records by year", "Записи по годам")} layout="horizontal" sortBy="name" />

        <BarChartComponent
          data={selectedSourceYearStatsData}
          title={copy("Manba yillar bo'yicha", "Source by year", "Источник по годам")}
          layout="horizontal"
          sortBy="name"
          extraHeader={
            <select
              value={yearStatsSource}
              onChange={(e) => setSelectedSourceForYearStats(e.target.value)}
              className="bg-white dark:bg-zinc-900 border border-white/10 dark:border-white/5 text-black dark:text-white text-xs font-bold rounded px-2 py-1 focus:ring-0 cursor-pointer max-w-[200px]"
            >
              {uniqueSourcesWithYearStats.map((src: any) => (
                <option key={src} value={src} className="bg-white dark:bg-zinc-900 text-black dark:text-white">
                  {src}
                </option>
              ))}
            </select>
          }
        />

        <PieChartComponent data={data.by_source} title={copy("Manbalar bo'yicha", "By source", "По источникам")} />
        <PieChartComponent data={data.by_deal_status} title={copy("Shartnoma holatlari", "Contract statuses", "Статусы договоров")} />
        <PieChartComponent data={Object.fromEntries(Object.entries(data.by_payment_status).map(([name, count]) => [
          name === '__other__' ? copy('Boshqa holatlar', 'Other statuses', 'Прочие статусы') : name, count,
        ]))} title={copy("To'lov holatlari", "Payment statuses", "Статусы оплаты")} />
      </div>

      {/* Top Lists Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Expensive Lots */}
        <div className="glassmorphism-card p-6 rounded-xl border border-white/10 dark:border-white/5 bg-white/50 dark:bg-black/20 flex flex-col h-[500px]">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-foreground">{copy("Eng katta summali yozuvlar (UZS)", "Highest-value records (UZS)", "Крупнейшие закупки (UZS)")}</h3>
            <select
              value={topLotsLimit}
              onChange={(e) => setTopLotsLimit(Number(e.target.value))}
              className="bg-transparent border border-white/10 dark:border-white/5 text-foreground text-xs font-bold rounded px-2 py-1 focus:ring-0 cursor-pointer"
            >
              <option value={10}>Top 10</option>
              <option value={20}>Top 20</option>
              <option value={30}>Top 30</option>
            </select>
          </div>
          <div className="overflow-y-auto flex-1 pr-2 space-y-3">
            {data.top_expensive_lots.length > 0 ? (
              data.top_expensive_lots.slice(0, topLotsLimit).map((lot, i) => (
                <div key={i} className="flex flex-col border-b border-white/5 pb-3 last:border-0 hover:bg-white/5 p-2 rounded-lg transition-colors cursor-pointer" onClick={() => handleSelectTenderById(lot.id)}>
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-xs font-bold text-primary">{copy('Lot', 'Lot', 'Лот')}: {lot.lot_display_no || lot.lot_id}</span>
                    <span className="text-sm font-bold text-green-500">{formatCurrency(lot.deal_cost)}</span>
                  </div>
                  <p className="text-sm font-medium text-foreground line-clamp-2">{lot.product_name || copy('Nomsiz mahsulot', 'Unnamed product', 'Товар без названия')}</p>
                  <div className="flex justify-between items-center mt-2 text-xs text-muted-foreground">
                    <span className="truncate w-1/2">{copy('Yetkazib beruvchi', 'Supplier', 'Поставщик')}: {lot.provider_name}</span>
                    <span>{lot.deal_date ? lot.deal_date.substring(0, 10) : ''}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground text-sm">{copy("Ma'lumot yo'q", "No data", "Нет данных")}</p>
            )}
          </div>
        </div>

        {/* Top Providers */}
        <div className="glassmorphism-card p-6 rounded-xl border border-white/10 dark:border-white/5 bg-white/50 dark:bg-black/20 flex flex-col h-[500px]">
          <div className="flex flex-col gap-2 mb-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold text-foreground">{copy("Yetkazib beruvchilar", "Suppliers", "Поставщики")}</h3>
              <select
                value={topProvidersLimit}
                onChange={(e) => setTopProvidersLimit(Number(e.target.value))}
                className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-foreground text-xs font-bold rounded px-2 py-1 focus:ring-0 cursor-pointer"
              >
                <option value={1000} className="bg-white dark:bg-zinc-900 text-foreground">{copy("Barchasi", "All", "Все")}</option>
                <option value={10} className="bg-white dark:bg-zinc-900 text-foreground">Top 10</option>
                <option value={20} className="bg-white dark:bg-zinc-900 text-foreground">Top 20</option>
                <option value={30} className="bg-white dark:bg-zinc-900 text-foreground">Top 30</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-1">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-muted-foreground mb-1 font-semibold">{copy("Shartnoma holati", "Contract status", "Статус договора")}</label>
                <select
                  value={topProvidersDealStatus}
                  onChange={(e) => setTopProvidersDealStatus(e.target.value)}
                  className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-foreground text-xs rounded px-2 py-1 focus:ring-0 cursor-pointer"
                >
                  <option value="all" className="bg-white dark:bg-zinc-900 text-foreground">{copy("Barchasi", "All", "Все")}</option>
                  {dealStatusOptions.map(opt => (
                    <option key={opt} value={opt} className="bg-white dark:bg-zinc-900 text-foreground">{formatStatus(decodeURIComponent(opt))}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-muted-foreground mb-1 font-semibold">{copy("To'lov holati", "Payment status", "Статус оплаты")}</label>
                <select
                  value={topProvidersPaymentStatus}
                  onFocus={() => { void loadPaymentStatusOptions(); }}
                  onChange={(e) => setTopProvidersPaymentStatus(e.target.value)}
                  className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-foreground text-xs rounded px-2 py-1 focus:ring-0 cursor-pointer"
                >
                  <option value="all" className="bg-white dark:bg-zinc-900 text-foreground">{copy("Barchasi", "All", "Все")}</option>
                  {paymentStatusOptions.map(opt => (
                    <option key={opt} value={opt} className="bg-white dark:bg-zinc-900 text-foreground">{formatStatus(decodeURIComponent(opt))}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="overflow-y-auto flex-1 pr-2 space-y-3">
            {topProviders && topProviders.length > 0 ? (
              topProviders.slice(0, topProvidersLimit).map((p: any, i: number) => (
                <div key={i} className="flex justify-between items-center border-b border-white/5 pb-3 last:border-0 p-2 hover:bg-white/5 rounded-lg transition-colors cursor-pointer" onClick={() => setSelectedProvider(p)}>
                  <div className="flex-1 pr-4">
                    <p className="text-sm font-medium text-foreground line-clamp-2">{p.name}</p>
                    <p className="text-xs text-muted-foreground mt-1">{p.count} {copy('ta xarid yozuvi', 'records', 'записей')}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground text-sm">{copy("Ma'lumot yo'q", "No data", "Нет данных")}</p>
            )}
          </div>
        </div>
      </div>

      </div>
      ))}

      {view === 'today' && (
      <div className="glassmorphism-card p-6 rounded-xl border border-white/10 dark:border-white/5 bg-white/50 dark:bg-black/20 mb-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Calendar className="text-primary" size={20} />
              {copy('Bugungi xaridlar', 'Today’s procurement', 'Закупки сегодня')} ({getTodayDateString()})
            </h2>
            <p className="text-sm text-muted-foreground mt-1">{copy("Bitim sanasi yoki yakunlanish muddati bugunga to‘g‘ri kelgan yozuvlar.", "Records dated or due today.", "Записи со сделкой или сроком окончания сегодня.")}</p>
          </div>

          <div className="bg-primary/10 text-primary px-3 py-1.5 rounded-lg text-xs font-semibold">
            {copy('Jami', 'Total', 'Всего')}: {todayTenders.length}
          </div>
        </div>

        {isTodayLoading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : todayError ? (
          <p role="alert" className="text-sm text-red-500">{copy('Bugungi yozuvlarni yuklab bo‘lmadi.', 'Could not load today’s records.', 'Не удалось загрузить записи на сегодня.')}</p>
        ) : todayTenders.length > 0 ? (
          <div className="mt-4">
            <TendersTable
              key="today-tenders"
              tenders={todayTenders}
              total={todayTenders.length}
              currentPage={1}
              pageSize={100}
              onPageChange={() => {}}
              onRowClick={(tender) => handleSelectTenderById(tender.id)}
            />
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground text-sm">
            {copy("Bu filtr bo‘yicha bugungi yozuv topilmadi.", "No records for today match these filters.", "На сегодня по этим фильтрам записей нет.")}
          </div>
        )}
      </div>

      )}

      {view === 'records' && (
      <section aria-labelledby="registry-title" className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <h2 id="registry-title" className="mb-4 text-xl font-semibold text-foreground">{copy("Xaridlar reyestri", "Procurement register", "Реестр закупок")}</h2>

        <FilterSection
          searchQuery={searchQuery}
          sourceValue={source}
          typeValue={type}
          sourceOptions={sourceOptions}
          typeOptions={typeOptions}
          onSearchChange={(val) => { setSearchQuery(val); setPage(1); }}
          onSourceChange={(val) => { setSource(val); setPage(1); }}
          onTypeChange={(val) => { setType(val); setPage(1); }}
          startDate={startDate}
          endDate={endDate}
          onStartDateChange={(val) => { setStartDate(val); setPage(1); }}
          onEndDateChange={(val) => { setEndDate(val); setPage(1); }}
          dealStatusValue={dealStatus}
          onDealStatusChange={(val) => { setDealStatus(val); setPage(1); }}
          dealStatusOptions={dealStatusOptions}
          paymentStatusValue={paymentStatus}
          onPaymentStatusChange={(val) => { setPaymentStatus(val); setPage(1); }}
          paymentStatusOptions={paymentStatusOptions}
          onOpenPaymentStatuses={() => { void loadPaymentStatusOptions(); }}
          paymentStatusesLoading={paymentStatusesState === 'loading'}
          paymentStatusesFailed={paymentStatusesState === 'failed'}
          filterEndDate={filterEndDate}
          onFilterEndDateChange={(val) => { setFilterEndDate(val); setPage(1); }}
          yearsValue={years}
          yearOptions={Object.keys(data.by_year).sort().reverse()}
          onYearsChange={(val) => { setYears(val); setPage(1); }}
          onClearFilters={() => {
            setSearchQuery('');
            setSource('all');
            setType('all');
            setStartDate('');
            setEndDate('');
            setDealStatus('all');
            setPaymentStatus('all');
            setFilterEndDate('');
            setYears('all');
            setPage(1);
          }}
        />

        <div className="mt-6" aria-busy={isTableLoading}>
          {isTableLoading && tenders.length === 0 ? (
            <p role="status" className="py-8 text-center text-sm text-muted-foreground">{copy("Xaridlar yuklanmoqda…", "Loading procurement records…", "Загрузка закупок…")}</p>
          ) : tableError && tenders.length === 0 ? (
            <p role="alert" className="py-8 text-center text-sm text-red-500">{copy('So‘rovni bajarib bo‘lmadi.', 'Could not complete the request.', 'Не удалось выполнить запрос.')}</p>
          ) : tenders.length === 0 && page === 1 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">{copy("Ushbu filtrlar bo‘yicha xarid topilmadi.", "No purchases match these filters.", "По этим фильтрам закупки не найдены.")}</p>
          ) : (
            <div inert={isTableLoading} className={isTableLoading ? 'opacity-60' : ''}>
              {tableError && <p role="alert" className="mb-3 text-sm text-red-500">{copy('So‘rovni bajarib bo‘lmadi.', 'Could not complete the request.', 'Не удалось выполнить запрос.')}</p>}
              <TendersTable
                tenders={tenders}
                total={totalItems}
                hasNext={hasNextPage}
                currentPage={page}
                pageSize={pageSize}
                onPageChange={setPage}
                onRowClick={setSelectedTender}
                onExportAll={handleExportAll}
              />
            </div>
          )}
        </div>
      </section>
      )}

      {selectedTender && (
        <TenderDetail
          tender={selectedTender}
          onClose={() => setSelectedTender(null)}
        />
      )}

      {selectedProvider && (
        <ProviderDetail
          provider={selectedProvider}
          onClose={() => setSelectedProvider(null)}
          onSelectTender={(tender) => handleSelectTenderById(tender.id)}
          participantInn={scope.participant_inn}
          customerInn={scope.customer_inn}
        />
      )}
    </div>
  );
}
