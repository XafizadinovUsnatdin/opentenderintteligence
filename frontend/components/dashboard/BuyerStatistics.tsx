import { useEffect, useState } from 'react';
import { BarChartComponent } from '@/components/dashboard/BarChart';
import { API_BASE_URL, getAuthHeaders } from '@/lib/api';
import { useLanguage } from '@/lib/language-context';

interface Buyer {
  stir: string;
  name: string;
  lots: number;
  suppliers: number;
  sources: number;
}

interface BuyerData {
  by_lots: Buyer[];
  by_suppliers: Buyer[];
  by_year: Record<string, number>;
}

export function BuyerStatistics() {
  const { copy, language } = useLanguage();
  const [data, setData] = useState<BuyerData | null>(null);
  const [failed, setFailed] = useState(false);
  const [sort, setSort] = useState<'by_lots' | 'by_suppliers'>('by_lots');
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE_URL}/buyer-statistics`, { headers: getAuthHeaders(), signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('Buyer statistics unavailable');
        return response.json();
      })
      .then(result => { if (!controller.signal.aborted) setData(result); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);

  return <section aria-labelledby="buyers-title" className="min-w-0 space-y-4 rounded-2xl border border-border bg-card p-5">
    <div>
      <h2 id="buyers-title" className="text-xl font-semibold">{copy('Buyurtmachilar statistikasi', 'Buyer statistics', 'Статистика заказчиков')}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{copy('Buyurtmachilar STIR bo‘yicha, lotlar manba ichida bir marta sanaladi. Reyestrdagi barcha holatlar kiradi.', 'Buyers are grouped by tax ID. Lots are counted once per source across all register statuses.', 'Заказчики сгруппированы по ИНН. Лоты считаются один раз на источник по всем статусам реестра.')}</p>
    </div>
    {failed ? <p role="alert" className="text-sm text-destructive">{copy('Statistikani yuklab bo‘lmadi.', 'Could not load statistics.', 'Не удалось загрузить статистику.')}</p>
      : !data ? <p role="status" className="text-sm text-muted-foreground">{copy('Yuklanmoqda…', 'Loading…', 'Загрузка…')}</p>
      : <div className="grid gap-4 xl:grid-cols-2">
        <BarChartComponent data={data.by_year} layout="horizontal" sortBy="name"
          title={copy('Faol buyurtmachilar yillar bo‘yicha', 'Active buyers by year', 'Активные заказчики по годам')} />
        <div className="min-w-0 rounded-xl border border-border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">{copy('Top 20 buyurtmachi', 'Top 20 buyers', 'Топ-20 заказчиков')}</h3>
            <select value={sort} onChange={event => setSort(event.target.value as typeof sort)} className="rounded-lg border border-border bg-background px-2 py-1.5 text-xs"
              aria-label={copy('Buyurtmachilar tartibi', 'Rank buyers by', 'Сортировка заказчиков')}>
              <option value="by_lots">{copy('Lotlar soni', 'Lot count', 'Количество лотов')}</option>
              <option value="by_suppliers">{copy('Yetkazib beruvchilar soni', 'Supplier count', 'Количество поставщиков')}</option>
            </select>
          </div>
          <div className="mt-3 max-h-80 overflow-auto">
            <table className="w-full min-w-80 text-left text-xs">
              <thead className="sticky top-0 bg-card"><tr>
                <th scope="col" className="py-2">{copy('Buyurtmachi', 'Buyer', 'Заказчик')}</th>
                <th scope="col" className="px-2">{copy('Lotlar', 'Lots', 'Лоты')}</th>
                <th scope="col" className="px-2">{copy('Yetkazib beruvchilar', 'Suppliers', 'Поставщики')}</th>
                <th scope="col" className="px-2">{copy('Manbalar', 'Sources', 'Источники')}</th>
              </tr></thead>
              <tbody>{data[sort].map(item => <tr key={item.stir} className="border-t border-border">
                <th scope="row" className="py-2 pr-2 font-medium"><span>{item.name}</span><span className="block text-muted-foreground">{item.stir}</span></th>
                <td className="px-2 tabular-nums">{item.lots.toLocaleString(language)}</td>
                <td className="px-2 tabular-nums">{item.suppliers.toLocaleString(language)}</td>
                <td className="px-2 tabular-nums">{item.sources.toLocaleString(language)}</td>
              </tr>)}</tbody>
            </table>
          </div>
        </div>
      </div>}
  </section>;
}
