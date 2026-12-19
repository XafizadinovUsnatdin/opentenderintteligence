'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, GitCompareArrows, Plus, Search, X } from 'lucide-react';
import { fetchOrganizations, type OrganizationOption } from '@/lib/api';
import { useLanguage } from '@/lib/language-context';
import { fetchComparison, median, summarizeLots, type Comparison, type ComparisonFilters } from '@/lib/organization-comparison';
import { publicLink } from '@/lib/risk-analysis';

const panel = 'min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-6';
const field = 'h-11 w-full rounded-lg border border-input bg-background px-3 text-sm';
const secondary = 'rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted disabled:opacity-40';
const methods = ['Tender', 'Eng yaxshi takliflarni tanlash', 'auction', 'shop', 'national'];
const initialFilters = { method: '', start: '', finish: '' };
const perPage = 10;

type Metric = 'lots' | 'spend' | 'single' | 'suppliers' | 'concentration';
type EvidenceRow = { key: string; lot: string; url: string | null; day: string | null; detail: string; value: string };

export default function CompareOrganizationsPage() {
  const { copy, language } = useLanguage();
  const [query, setQuery] = useState('');
  const [choices, setChoices] = useState<OrganizationOption[] | null>(null);
  const [lookupError, setLookupError] = useState(false);
  const [selected, setSelected] = useState<OrganizationOption[]>([]);
  const [filters, setFilters] = useState<ComparisonFilters>(initialFilters);
  const [result, setResult] = useState<{ organizations: OrganizationOption[]; data: Comparison } | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [evidence, setEvidence] = useState<{ stir: string; metric: Metric } | null>(null);
  const [priceIndex, setPriceIndex] = useState(0);
  const request = useRef<AbortController | null>(null);
  const number = new Intl.NumberFormat({ uz: 'uz-UZ', en: 'en-US', ru: 'ru-RU' }[language], { maximumFractionDigits: 2 });
  const missing = '—';
  const invalidDates = Boolean(filters.start && filters.finish && filters.start > filters.finish);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (query.trim().length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchOrganizations(query.trim(), controller.signal, true)
        .then(options => { if (!controller.signal.aborted) setChoices(options); })
        .catch(() => { if (!controller.signal.aborted) setLookupError(true); });
    }, 220);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query]);

  function search(value: string) {
    setQuery(value);
    setChoices(null);
    setLookupError(false);
  }

  function resetResult() {
    request.current?.abort();
    setResult(null);
    setFailed(false);
    setLoading(false);
  }

  function changeSelection(next: OrganizationOption[]) {
    setSelected(next);
    search('');
    resetResult();
  }

  function changeFilter(key: keyof ComparisonFilters, value: string) {
    setFilters(current => ({ ...current, [key]: value }));
    resetResult();
  }

  async function compare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selected.length < 2 || selected.length > 10 || invalidDates) return;
    resetResult();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    try {
      const data = await fetchComparison(selected.map(item => item.stir), filters, controller.signal);
      if (controller.signal.aborted) return;
      setResult({ organizations: selected, data });
      setEvidence(null);
      setPriceIndex(0);
    } catch {
      if (!controller.signal.aborted) setFailed(true);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  const methodLabel = (method: string) => ({
    'Eng yaxshi takliflarni tanlash': copy('Eng yaxshi takliflarni tanlash', 'Selection of best bids', 'Отбор лучших предложений'),
    auction: copy('Auksion', 'Auction', 'Аукцион'),
    shop: copy('Elektron do‘kon', 'Electronic shop', 'Электронный магазин'),
    national: copy('Milliy do‘kon', 'National shop', 'Национальный магазин'),
    Tender: copy('Tender', 'Tender', 'Тендер'),
    unknown: missing,
  }[method] ?? method);
  const metrics: [Metric, string][] = [
    ['lots', copy('Yakunlangan xarid lotlari', 'Awarded purchase lots', 'Лоты с состоявшимися закупками')],
    ['spend', copy('Jami xarid summasi', 'Total purchase value', 'Общая сумма закупок')],
    ['single', copy('Bitta taklifli lotlar', 'Single-bid lots', 'Лоты с одним предложением')],
    ['suppliers', copy('Noyob yetkazib beruvchilar', 'Unique suppliers', 'Уникальные поставщики')],
    ['concentration', copy('Eng katta yetkazib beruvchi ulushi', 'Largest supplier share', 'Доля крупнейшего поставщика')],
  ];
  const summaries = result?.organizations.map(organization => {
    const lots = result.data.lots.filter(lot => lot.buyer === organization.stir);
    return { organization, lots, ...summarizeLots(lots) };
  }) ?? [];
  const focused = summaries.find(item => item.organization.stir === evidence?.stir);
  const group = result?.data.prices[priceIndex];
  const organizationName = (organization: OrganizationOption) => organization.name || organization.stir;
  const evidenceRows: EvidenceRow[] = (focused?.lots ?? [])
    .filter(lot => {
      if (evidence?.metric === 'spend') return lot.total !== null && lot.currency;
      if (evidence?.metric === 'single') return lot.participants !== null;
      if (evidence?.metric === 'suppliers') return lot.supplier;
      if (evidence?.metric === 'concentration') return lot.supplier && lot.total !== null && lot.currency;
      return true;
    })
    .map(lot => ({
      key: `${lot.source}/${lot.lot_id}`, lot: lot.lot, url: lot.url, day: lot.day,
      detail: [lot.product ?? (lot.product_count > 1 ? copy('Bir nechta mahsulot', 'Multiple products', 'Несколько товаров') : missing),
        methodLabel(lot.method), lot.supplier_name || lot.supplier,
        lot.participants === null ? null : copy(`${lot.participants} ta taklif`, `${lot.participants} bids`, `Предложений ${lot.participants}`)]
        .filter(Boolean).join(' · '),
      value: lot.total === null || !lot.currency ? missing : `${number.format(lot.total)} ${lot.currency}`,
    }));

  function metricValue(metric: Metric, summary: (typeof summaries)[number]): ReactNode {
    if (metric === 'lots') return number.format(summary.lots.length);
    if (metric === 'suppliers') return summary.suppliers.size ? number.format(summary.suppliers.size) : missing;
    if (metric === 'single') {
      const count = summary.competitive.length;
      return count ? `${summary.single.length} / ${count} · ${number.format(summary.single.length * 100 / count)}%` : missing;
    }
    const lines = [...summary.spend.entries()].sort(([a], [b]) => a.localeCompare(b)).flatMap(([currency, totals]) => {
      if (metric === 'spend') return [<span key={currency}>{number.format(totals.total)} {currency}</span>];
      const amounts = [...totals.suppliers.values()];
      if (!amounts.length) return [];
      const knownTotal = amounts.reduce((sum, value) => sum + value, 0);
      return [<span key={currency}>{number.format(Math.max(...amounts) * 100 / knownTotal)}% · {currency}</span>];
    });
    return lines.length ? <span className="grid gap-1">{lines}</span> : missing;
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <section className={panel}>
        <Link href="/dashboard/organizations" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft size={16} /> {copy('Tashkilotlar', 'Organizations', 'Организации')}
        </Link>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{copy('Tashkilotlarni taqqoslash', 'Compare organizations', 'Сравнение организаций')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{copy('2–10 ta buyurtmachini tanlang. Bir xil davr va xarid usulida ko‘rsatkichlar aniqroq taqqoslanadi.', 'Select 2–10 buyers. Use the same period and procurement method for a closer comparison.', 'Выберите от 2 до 10 заказчиков. Сопоставляйте показатели за один период и по одному способу закупки.')}</p>
        <form onSubmit={compare} className="mt-5 space-y-4">
          <div className="max-w-3xl">
            <label htmlFor="compare-query" className="mb-1.5 block text-sm font-medium">{copy('Tashkilot nomi yoki STIR', 'Organization name or tax ID', 'Название организации или ИНН')}</label>
            <div className="relative">
              <Search size={17} className="pointer-events-none absolute left-3 top-3.5 text-muted-foreground" />
              <input id="compare-query" autoComplete="off" maxLength={150} value={query} disabled={selected.length >= 10}
                placeholder={copy('Nom yoki 9 xonali STIR', 'Name or 9-digit tax ID', 'Название или 9-значный ИНН')}
                className={`${field} pl-10`} onChange={event => search(event.target.value)}
                onKeyDown={event => {
                  if (event.key !== 'Enter') return;
                  event.preventDefault();
                  const match = choices?.find(item => item.stir === query.trim()) ?? (choices?.length === 1 ? choices[0] : null);
                  if (match && !selected.some(item => item.stir === match.stir)) changeSelection([...selected, match]);
                }} />
            </div>
            {query.trim().length >= 2 && (
              <div className="mt-2 max-h-56 overflow-auto rounded-lg border border-border bg-background text-sm">
                {lookupError ? <p role="alert" className="p-3">{copy('Qidiruvni yuklab bo‘lmadi.', 'Search failed.', 'Ошибка поиска.')}</p>
                  : choices === null ? <p role="status" className="p-3">{copy('Qidirilmoqda…', 'Searching…', 'Поиск…')}</p>
                  : choices.length === 0 ? <p className="p-3">{copy('Buyurtmachi topilmadi.', 'No buyers found.', 'Заказчики не найдены.')}</p>
                  : choices.map(option => (
                    <button key={option.stir} type="button" disabled={selected.some(item => item.stir === option.stir)}
                      onClick={() => changeSelection([...selected, option])}
                      className="flex w-full items-center gap-2 border-b border-border px-3 py-2 text-left last:border-b-0 hover:bg-muted disabled:opacity-50">
                      <Plus size={16} className="shrink-0" /><span className="flex-1 break-words">{organizationName(option)}</span>
                      <span className="font-mono text-xs text-muted-foreground">{option.stir}</span>
                    </button>
                  ))}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium tabular-nums">{copy('Tanlangan', 'Selected', 'Выбрано')} {selected.length}/10</span>
            {selected.map(option => (
              <button key={option.stir} type="button" onClick={() => changeSelection(selected.filter(item => item.stir !== option.stir))}
                aria-label={`${copy('Olib tashlash', 'Remove', 'Убрать')} ${organizationName(option)}`} title={option.stir}
                className="inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-muted px-3 py-1.5 text-xs hover:bg-background">
                <span className="truncate">{organizationName(option)}</span><X size={14} className="shrink-0" />
              </button>
            ))}
          </div>
          <div className="grid max-w-4xl gap-3 sm:grid-cols-3">
            <label className="space-y-1.5 text-sm font-medium">{copy('Xarid usuli', 'Procurement method', 'Способ закупки')}
              <select className={field} value={filters.method} onChange={event => changeFilter('method', event.target.value)}>
                <option value="">{copy('Barcha usullar', 'All methods', 'Все способы')}</option>
                {methods.map(method => <option key={method} value={method}>{methodLabel(method)}</option>)}
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium">{copy('Boshlanish sanasi', 'From', 'С даты')}
              <input className={field} type="date" value={filters.start} onChange={event => changeFilter('start', event.target.value)} />
            </label>
            <label className="space-y-1.5 text-sm font-medium">{copy('Tugash sanasi', 'To', 'По дату')}
              <input className={field} type="date" value={filters.finish} onChange={event => changeFilter('finish', event.target.value)} />
            </label>
          </div>
          {invalidDates && <p role="alert" className="text-sm text-destructive">{copy('Tugash sanasi boshlanish sanasidan oldin.', 'The end date precedes the start date.', 'Дата окончания раньше даты начала.')}</p>}
          <button type="submit" disabled={selected.length < 2 || loading || invalidDates}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-45">
            <GitCompareArrows size={16} /> {copy('Taqqoslash', 'Compare', 'Сравнить')}
          </button>
          {loading && <p role="status" className="text-sm text-muted-foreground">{copy('Ko‘rsatkichlar hisoblanmoqda…', 'Calculating metrics…', 'Расчёт показателей…')}</p>}
          {failed && <p role="alert" className="text-sm text-destructive">{copy('Taqqoslashni yuklab bo‘lmadi. Qayta urinib ko‘ring.', 'Could not load the comparison. Try again.', 'Не удалось загрузить сравнение. Повторите попытку.')}</p>}
        </form>
      </section>

      {result && <>
        <section className={panel} aria-labelledby="comparison-metrics">
          <h2 id="comparison-metrics" className="text-xl font-semibold">{copy('Asosiy ko‘rsatkichlar', 'Key metrics', 'Ключевые показатели')}</h2>
          <p className="mt-2 max-w-4xl text-sm text-muted-foreground">{copy(
            'Qamrov: UZEX eTender, auksion, elektron va milliy do‘kondagi yakunlangan xaridlar. Raqobat ulushi takliflar soni ma’lum raqobatli lotlardan hisoblanadi. Yetkazib beruvchi ulushi STIRi va summasi ma’lum xaridlar bo‘yicha.',
            'Coverage: awarded purchases from UZEX eTender, auctions, electronic and national shops. Single-bid share covers competitive lots with a recorded bid count. Supplier share uses purchases with a known tax ID and value.',
            'Охват: состоявшиеся закупки UZEX eTender, аукционов, электронного и национального магазинов. Доля одного предложения считается по конкурентным лотам с известным числом предложений. Доля поставщика считается по закупкам с известными ИНН и суммой.',
          )}</p>
          <div className="mt-4 overflow-x-auto rounded-xl border border-border" tabIndex={0}>
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/60"><tr>
                <th scope="col" className="sticky left-0 z-10 min-w-[9rem] bg-muted px-3 py-3 sm:min-w-52">{copy('Ko‘rsatkich', 'Metric', 'Показатель')}</th>
                {summaries.map(({ organization }) => <th scope="col" key={organization.stir} className="min-w-44 max-w-60 px-3 py-3 align-top">
                  <span className="break-words">{organizationName(organization)}</span>
                  <span className="mt-1 block font-mono text-xs font-normal text-muted-foreground">{organization.stir}</span>
                </th>)}
              </tr></thead>
              <tbody>{metrics.map(([key, label]) => <tr key={key} className="border-t border-border">
                <th scope="row" className="sticky left-0 z-10 bg-card px-3 py-3 font-medium">{label}</th>
                {summaries.map(summary => {
                  const value = metricValue(key, summary);
                  const active = evidence?.metric === key && evidence.stir === summary.organization.stir;
                  return <td key={summary.organization.stir} className="px-3 py-2">
                    {value === missing || !summary.lots.length ? value : (
                      <button type="button" aria-pressed={active} aria-controls="comparison-evidence"
                        onClick={() => setEvidence({ metric: key, stir: summary.organization.stir })}
                        className={`rounded-md px-2 py-1 text-left font-semibold tabular-nums underline decoration-dotted underline-offset-4 ${active ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}>
                        {value}
                      </button>
                    )}
                  </td>;
                })}
              </tr>)}</tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">{copy('Lotlarni ochish uchun jadvaldagi qiymatni bosing.', 'Select a table value to see the underlying lots.', 'Нажмите на значение в таблице, чтобы открыть лоты.')}</p>
          <div id="comparison-evidence" className="scroll-mt-24">
            {focused && evidence && <EvidenceTable key={`${evidence.stir}:${evidence.metric}`}
              title={`${organizationName(focused.organization)} · ${metrics.find(([key]) => key === evidence.metric)?.[1]}`}
              rows={evidenceRows} />}
          </div>
        </section>

        <section className={panel} aria-labelledby="comparison-prices">
          <h2 id="comparison-prices" className="text-xl font-semibold">{copy('Birlik narxlari', 'Unit prices', 'Цены за единицу')}</h2>
          <p className="mt-2 max-w-4xl text-sm text-muted-foreground">{copy(
            'Kamida ikki tashkilotda mahsulot kodi, o‘lchov birligi, valyuta, xarid usuli va oy mos kelgandagi lotlar. Hududi ko‘rsatilgan yozuvlar o‘z hududida guruhlanadi. Sifat, hajm va yetkazish shartlarini manba lotlaridan tekshiring.',
            'Lots from at least two buyers with matching product code, unit, currency, method and month. Records with a known region are grouped within that region. Check quality, volumes and delivery terms in the source lots.',
            'Лоты минимум двух заказчиков с одинаковыми кодом товара, единицей измерения, валютой, способом закупки и месяцем. Записи с известным регионом сгруппированы по региону. Сверьте качество, объёмы и условия доставки в исходных лотах.',
          )}</p>
          {!group ? <p className="mt-4 rounded-lg bg-muted/55 p-4 text-sm">{copy('Tanlangan tashkilot va filtrlar bo‘yicha mos narx yozuvlari topilmadi.', 'No comparable prices for the selected buyers and filters.', 'Для выбранных заказчиков и фильтров сопоставимые цены не найдены.')}</p> : <>
            <label className="mt-4 block max-w-3xl space-y-1.5 text-sm font-medium">
              {copy('Mahsulot va davr', 'Product and period', 'Товар и период')}
              <select className={field} value={priceIndex} onChange={event => setPriceIndex(Number(event.target.value))}>
                {result.data.prices.map((item, index) => <option key={index} value={index}>
                  {item.product || item.code} · {item.month} · {item.unit} · {item.currency} · {methodLabel(item.method)}{item.region ? ` · ${item.region}` : ''}
                </option>)}
              </select>
            </label>
            <p className="mt-2 text-xs text-muted-foreground">{group.code} · {group.region || copy('Hudud ko‘rsatilmagan', 'Region unavailable', 'Регион не указан')}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {result.organizations.map(organization => {
                const rows = group.evidence.filter(item => item.buyer === organization.stir);
                const lotCount = new Set(rows.map(item => `${item.source}/${item.lot_id}`)).size;
                return <div key={organization.stir} className="rounded-xl border border-border bg-muted/30 p-4">
                  <h3 className="break-words text-sm font-medium">{organizationName(organization)}</h3>
                  <p className="mt-2 text-lg font-semibold tabular-nums">{rows.length ? `${number.format(median(rows))} ${group.currency} / ${group.unit}` : missing}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{rows.length
                    ? copy(`Mediana · ${lotCount} ta lot`, `Median · ${lotCount} lots`, `Медиана · лотов ${lotCount}`)
                    : copy('Mos yozuv yo‘q', 'No matching records', 'Нет подходящих записей')}</p>
                </div>;
              })}
            </div>
            <EvidenceTable key={priceIndex} title={copy('Narx hisobiga kirgan lotlar', 'Lots used for price comparison', 'Лоты для сравнения цен')}
              rows={group.evidence.map((item, index) => ({
                key: `${item.source}/${item.lot_id}/${index}`, lot: item.lot, url: item.url, day: item.day,
                detail: `${result.organizations.find(organization => organization.stir === item.buyer)?.name || item.buyer} · ${number.format(item.quantity)} ${group.unit}`,
                value: `${number.format(item.unit_price)} ${group.currency} / ${group.unit}`,
              }))} />
          </>}
        </section>
      </>}
    </div>
  );
}

function EvidenceTable({ title, rows }: { title: string; rows: EvidenceRow[] }) {
  const { copy } = useLanguage();
  const [page, setPage] = useState(0);
  return (
    <div className="mt-5 rounded-xl border border-border bg-background p-3 sm:p-4">
      <h3 className="break-words text-sm font-semibold">{title}</h3>
      <ul className="mt-2 divide-y divide-border">
        {rows.slice(page * perPage, (page + 1) * perPage).map(row => {
          const url = publicLink(row.url);
          return <li key={row.key} className="flex flex-wrap justify-between gap-x-5 gap-y-1 py-2.5 text-sm">
            <div className="min-w-0 flex-[2_1_15rem]">
              {url ? <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold underline underline-offset-4">
                {copy('Lot', 'Lot', 'Лот')} {row.lot} <ArrowUpRight size={14} />
              </a> : <span className="font-semibold">{copy('Lot', 'Lot', 'Лот')} {row.lot}</span>}
              <p className="mt-1 break-words text-xs text-muted-foreground">{row.detail}</p>
            </div>
            <div className="tabular-nums">
              <span className="font-medium">{row.value}</span>
              {row.day && <time dateTime={row.day} className="ml-2 text-xs text-muted-foreground">{row.day}</time>}
            </div>
          </li>;
        })}
      </ul>
      {rows.length > perPage && <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" className={secondary} onClick={() => setPage(page - 1)} disabled={page === 0}>{copy('Oldingi', 'Previous', 'Назад')}</button>
        <span className="text-xs tabular-nums text-muted-foreground">{page * perPage + 1}–{Math.min((page + 1) * perPage, rows.length)} / {rows.length}</span>
        <button type="button" className={secondary} onClick={() => setPage(page + 1)} disabled={(page + 1) * perPage >= rows.length}>{copy('Keyingi', 'Next', 'Далее')}</button>
      </div>}
    </div>
  );
}
