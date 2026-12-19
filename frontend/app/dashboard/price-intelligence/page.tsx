'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useLanguage } from '@/lib/language-context';
import { fetchPriceObservations, priceGroup, summarizePrices, type PriceObservation, type PricePeer } from '@/lib/price-intelligence';
import { publicLink } from '@/lib/risk-analysis';

const panel = 'min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-6';
const field = 'block h-10 w-full rounded-lg border border-input bg-background px-3 text-sm';
const smallButton = 'rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-40';
const pageSize = 12;

export default function PriceIntelligencePage() {
  const { copy, language } = useLanguage();
  const [observations, setObservations] = useState<PriceObservation[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState('');
  const [onlySignals, setOnlySignals] = useState(false);
  const [month, setMonth] = useState('');
  const [page, setPage] = useState(0);
  const number = new Intl.NumberFormat({ uz: 'uz-UZ', en: 'en-US', ru: 'ru-RU' }[language], { maximumFractionDigits: 2 });

  useEffect(() => {
    const controller = new AbortController();
    fetchPriceObservations(controller.signal)
      .then(rows => { if (!controller.signal.aborted) setObservations(rows); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);

  const groups = useMemo(() => {
    const index = new Map<string, PriceObservation[]>();
    for (const row of observations ?? []) {
      const key = priceGroup(row);
      const group = index.get(key) ?? [];
      group.push(row);
      index.set(key, group);
    }
    return [...index.entries()].sort(([, a], [, b]) => b.length - a.length);
  }, [observations]);
  const normalized = query.trim().toLowerCase();
  const options = groups.filter(([, rows]) => rows.some(row => `${row.code} ${row.product ?? ''}`.toLowerCase().includes(normalized)));
  const active = options.find(([key]) => key === selection) ?? options[0];
  const product = active?.[1][0];
  const chosen = active?.[1] ?? [];
  const stats = summarizePrices(chosen);
  const flagged = (observations ?? []).filter(row => row.signal);
  const history = useMemo(() => {
    const months = new Map<string, PriceObservation[]>();
    for (const row of active?.[1] ?? []) {
      const key = row.day.slice(0, 7);
      const rows = months.get(key) ?? [];
      rows.push(row);
      months.set(key, rows);
    }
    return [...months.entries()].sort(([a], [b]) => a.localeCompare(b))
      .flatMap(([month, rows]) => {
        const summary = summarizePrices(rows);
        return summary ? [{ month, ...summary }] : [];
      });
  }, [active]);
  const shown = onlySignals ? flagged.filter(row => `${row.code} ${row.product ?? ''}`.toLowerCase().includes(normalized))
    : chosen.filter(row => !month || row.day.startsWith(month));
  const money = (value: number, row: PriceObservation) => `${number.format(value)} ${row.currency}`;
  const unitPrice = (value: number, row: PriceObservation) => `${money(value, row)} / ${row.unit}`;

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <section className={panel}>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{copy('Narx tahlili', 'Price Intelligence', 'Аналитика цен')}</h1>
        <p className="mt-2 max-w-4xl text-sm text-muted-foreground">{copy(
          'UZEX auksionidagi ro‘yxatdan o‘tgan shartnomalar bo‘yicha birlik narxi va tarixiy xaridlar. Hudud, sifat, QQS va yetkazish shartlari modelda hisobga olinmagan.',
          'Unit prices and purchase history for registered UZEX auction contracts. Region, quality, VAT and delivery terms are unavailable to the comparison.',
          'Цены за единицу и история закупок по зарегистрированным договорам аукциона UZEX. Регион, качество, НДС и условия доставки не учтены.',
        )}</p>
        {observations && <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => { setOnlySignals(false); setPage(0); }} aria-pressed={!onlySignals}
            className={`${smallButton} ${!onlySignals ? 'border-primary bg-primary text-primary-foreground hover:bg-primary' : ''}`}>{copy('Mahsulot narxlari', 'Product prices', 'Цены товаров')}</button>
          <button type="button" onClick={() => { setOnlySignals(true); setPage(0); }} aria-pressed={onlySignals}
            className={`${smallButton} ${onlySignals ? 'border-primary bg-primary text-primary-foreground hover:bg-primary' : ''}`}>{copy('Noodatiy narxlar', 'Unusual prices', 'Необычные цены')} · {number.format(flagged.length)}</button>
        </div>}
      </section>
      {failed && <p role="alert" className={panel}>{copy('Narxlarni yuklab bo‘lmadi.', 'Could not load prices.', 'Не удалось загрузить цены.')}</p>}
      {!failed && !observations && <p role="status" className={panel}>{copy('Narxlar yuklanmoqda…', 'Loading prices…', 'Загрузка цен…')}</p>}
      {observations && <>
        <section className={panel}>
          <div className="grid max-w-5xl gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-medium">{copy('Mahsulot nomi yoki kodi', 'Product name or code', 'Название или код товара')}
              <input className={field} value={query} onChange={event => { setQuery(event.target.value); setMonth(''); setPage(0); }}
                placeholder={copy('Qidirish', 'Search', 'Поиск')} />
            </label>
            {!onlySignals && <label className="min-w-0 space-y-1 text-sm font-medium">{copy('Mahsulot va o‘lchov birligi', 'Product and unit', 'Товар и единица измерения')}
              <select className={field} value={active?.[0] ?? ''} onChange={event => { setSelection(event.target.value); setMonth(''); setPage(0); }}>
                {!options.length && <option value="">{copy('Mahsulot topilmadi', 'No products found', 'Товары не найдены')}</option>}
                {options.map(([key, [row]]) => <option key={key} value={key}>{row.product || row.code} · {row.code} · {row.currency}/{row.unit}</option>)}
              </select>
            </label>}
          </div>
          {onlySignals && <p className="mt-4 max-w-4xl text-sm text-muted-foreground">{copy(
            'Signal uchun oldingi 180 kundagi boshqa buyurtmachilardan kamida 5 ta lot va 3 ta buyurtmachi kerak. Kod, birlik va valyuta bir xil, miqdor esa 0,5–2 baravar oralig‘ida bo‘lishi kerak. Narx medianadan kamida 25% farq qilib, statistik chegaradan tashqariga chiqqanda lot tekshiruvga ajratiladi.',
            'A signal needs at least 5 lots from 3 other buyers in the prior 180 days, with matching code, unit and currency and comparable quantity (0.5–2×). A lot is flagged when its price differs from the median by at least 25% and falls outside the statistical bounds.',
            'Для сигнала нужно минимум 5 лотов от 3 других заказчиков за предшествующие 180 дней. Код, единица и валюта совпадают, объём составляет 0,5–2×. Лот отмечается при отклонении от медианы минимум на 25% и выходе за статистические границы.',
          )}</p>}
        </section>
        {!onlySignals && product && stats && <section className={panel} aria-labelledby="price-history-title">
          <h2 id="price-history-title" className="text-xl font-semibold">{copy('Tarixiy narx dinamikasi', 'Historical price trend', 'История цен')}</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {[
              [copy('Mediana', 'Median', 'Медиана'), unitPrice(stats.median, product)],
              [copy('Narx oralig‘i', 'Price range', 'Диапазон цен'), `${number.format(stats.min)}–${unitPrice(stats.max, product)}`],
              [copy('Lotlar', 'Lots', 'Лоты'), number.format(stats.lots)],
            ].map(([label, value]) => <div key={label} className="rounded-xl border border-border bg-muted/35 p-3">
              <div className="text-xs text-muted-foreground">{label}</div><div className="mt-1 break-words font-semibold tabular-nums">{value}</div>
            </div>)}
          </div>
          <div className="mt-4 h-52 text-xs">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <LineChart data={history} margin={{ right: 15 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis dataKey="month" minTickGap={20} tick={{ fill: 'var(--muted-foreground)' }} />
                <YAxis width={68} tick={{ fill: 'var(--muted-foreground)' }} />
                <Tooltip formatter={value => unitPrice(Number(value), product)}
                  contentStyle={{ backgroundColor: 'var(--popover)', borderColor: 'var(--border)', color: 'var(--popover-foreground)' }} itemStyle={{ color: 'var(--foreground)' }} />
                <Line type="linear" dataKey="median" name={copy('Mediana', 'Median', 'Медиана')} stroke="var(--primary)" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <label className="mt-4 block max-w-xs space-y-1 text-sm font-medium">{copy('Lotlarni oy bo‘yicha ko‘rish', 'Filter lots by month', 'Фильтр лотов по месяцу')}
            <select className={field} value={month} onChange={event => { setMonth(event.target.value); setPage(0); }}>
              <option value="">{copy('Barcha oylar', 'All months', 'Все месяцы')}</option>
              {history.map(item => <option value={item.month} key={item.month}>{item.month} · {unitPrice(item.median, product)} · {item.lots}</option>)}
            </select>
          </label>
        </section>}
        <section className={panel} aria-labelledby="price-lots">
          <h2 id="price-lots" className="text-xl font-semibold">{onlySignals ? copy('Signal chiqqan lotlar', 'Flagged lots', 'Отмеченные лоты') : copy('Xarid lotlari', 'Purchase lots', 'Лоты закупок')}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{copy(`${shown.length} ta narx yozuvi`, `${shown.length} price observations`, `${shown.length} записей о ценах`)}</p>
          {!shown.length && <p className="mt-4 text-sm text-muted-foreground">{copy('Tanlangan filtr bo‘yicha yozuv topilmadi.', 'No records match this filter.', 'По этому фильтру записей нет.')}</p>}
          <ul className="mt-3 divide-y divide-border">{shown.slice(page * pageSize, (page + 1) * pageSize).map(row => <li key={row.id} className="space-y-2 py-3">
            <div className="flex flex-wrap justify-between gap-x-4 gap-y-2">
              <div className="min-w-0 flex-1 basis-56">
                <div className="flex flex-wrap items-center gap-x-2 text-sm font-semibold"><LotLink row={row} /><span className="break-words">{row.product ?? row.code}</span></div>
                <div className="mt-1 break-words text-xs text-muted-foreground">{row.buyer_name || row.buyer} · {row.day}</div>
              </div>
              <div className="text-sm tabular-nums">
                <div className="font-semibold">{unitPrice(row.unit_price, row)} <span className="font-normal text-muted-foreground">· {number.format(row.quantity)} {row.unit}</span></div>
                {row.lot_total !== null && <div className="mt-1 text-xs text-muted-foreground">{copy('Lot jami', 'Lot total', 'Сумма лота')} · {money(row.lot_total, row)}</div>}
              </div>
            </div>
            {row.signal && <details className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
              <summary className="cursor-pointer font-medium">{copy('Signal sababi', 'Signal reason', 'Причина сигнала')} · {row.signal.difference_pct > 0 ? '+' : ''}{number.format(row.signal.difference_pct)}%</summary>
              <p className="mt-2 text-muted-foreground">{copy(
                `Mediana ${unitPrice(row.signal.median, row)}. Narx ${row.signal.difference_pct > 0 ? 'yuqori' : 'quyi'} chegaradan (${unitPrice(Math.max(0, row.signal.difference_pct > 0 ? row.signal.upper_bound : row.signal.lower_bound), row)}) tashqarida. Asos: ${row.signal.sample_size} ta lot, ${row.signal.buyer_count} ta boshqa buyurtmachi.`,
                `Median ${unitPrice(row.signal.median, row)}. The price is beyond the ${row.signal.difference_pct > 0 ? 'upper' : 'lower'} bound (${unitPrice(Math.max(0, row.signal.difference_pct > 0 ? row.signal.upper_bound : row.signal.lower_bound), row)}). Basis: ${row.signal.sample_size} lots from ${row.signal.buyer_count} other buyers.`,
                `Медиана ${unitPrice(row.signal.median, row)}. Цена вышла за ${row.signal.difference_pct > 0 ? 'верхнюю' : 'нижнюю'} границу (${unitPrice(Math.max(0, row.signal.difference_pct > 0 ? row.signal.upper_bound : row.signal.lower_bound), row)}). Основание: ${row.signal.sample_size} лотов от ${row.signal.buyer_count} других заказчиков.`,
              )}</p>
              <ul className="mt-2 max-h-52 space-y-1 overflow-auto">{row.signal.peers.map(peer => <li className="flex flex-wrap gap-x-3 text-xs" key={peer.lot}>
                <LotLink row={peer} /><span className="text-muted-foreground">{peer.day} · {unitPrice(peer.unit_price, row)}</span>
              </li>)}</ul>
            </details>}
          </li>)}</ul>
          {shown.length > pageSize && <div className="mt-3 flex items-center gap-3">
            <button className={smallButton} disabled={page === 0} onClick={() => setPage(page - 1)}>{copy('Oldingi', 'Previous', 'Назад')}</button>
            <span className="text-sm tabular-nums text-muted-foreground">{page * pageSize + 1}–{Math.min((page + 1) * pageSize, shown.length)} / {shown.length}</span>
            <button className={smallButton} disabled={(page + 1) * pageSize >= shown.length} onClick={() => setPage(page + 1)}>{copy('Keyingi', 'Next', 'Далее')}</button>
          </div>}
        </section>
      </>}
    </div>
  );
}

function LotLink({ row }: { row: PricePeer }) {
  const { copy } = useLanguage();
  const url = publicLink(row.url);
  const label = `${copy('Lot', 'Lot', 'Лот')} ${row.lot}`;
  return url ? <a className="inline-flex items-center gap-1 underline underline-offset-4" href={url} target="_blank" rel="noreferrer">{label}<ArrowUpRight size={13} /></a> : <span>{label}</span>;
}
