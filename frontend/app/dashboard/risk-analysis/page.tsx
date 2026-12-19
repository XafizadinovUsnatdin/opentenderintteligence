'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  ExternalLink,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useLanguage } from '@/lib/language-context';
import {
  fetchRiskAnalysis,
  publicLink,
  riskExplanation,
  riskTitle,
  type RiskAnalysis,
  type RiskLot,
} from '@/lib/risk-analysis';
import { formatPurchasePrice } from '@/lib/utils';
import type { Queue } from '@/lib/risk-analysis';
import { guidance } from '@/lib/risk-impact';
import { Decision, Evidence, ModelStatus, Parties } from './Insights';

type View = 'analysis' | 'monitoring' | 'investigations';
type ReviewStatus = 'open' | 'reviewed';
interface Review {
  note: string;
  status: ReviewStatus;
}

const REVIEW_KEY = 'xaridscan.reviews.v1';
const PAGE_SIZE = 12;

export default function RiskAnalysisPage() {
  const { copy, language } = useLanguage();
  const [data, setData] = useState<RiskAnalysis | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [view, setView] = useState<View>('monitoring');
  const [query, setQuery] = useState('');
  const [rule, setRule] = useState('');
  const [queue, setQueue] = useState<Queue>('signals');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [reviews, setReviews] = useState<Record<string, Review>>({});
  const [loading, setLoading] = useState(true);
  const detailsRef = useRef<HTMLDivElement>(null);
  const savedIds = useMemo(
    () =>
      view === 'investigations' && queue !== 'expert'
        ? Object.keys(reviews).map(Number).filter(Number.isSafeInteger)
        : undefined,
    [reviews, view, queue],
  );
  const activeRule = view === 'monitoring' ? rule : '';

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    setLoading(true);
    const timer = setTimeout(
      () => {
        fetchRiskAnalysis({ page, query, rule: activeRule, queue, saved_ids: savedIds }, controller.signal)
          .then((result) => {
            if (controller.signal.aborted) return;
            setData(result);
            setPage((value) => Math.min(value, Math.max(1, Math.ceil(result.matches / PAGE_SIZE))));
          })
          .catch(() => {
            if (!controller.signal.aborted) setFailed(true);
          })
          .finally(() => {
            if (!controller.signal.aborted) setLoading(false);
          });
      },
      query ? 220 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [activeRule, attempt, page, query, savedIds, queue]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(REVIEW_KEY) ?? '{}');
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) setReviews(saved);
    } catch {
      /* Reviews are optional and stored in this browser. */
    }
  }, []);

  useEffect(() => {
    if (selectedId && detailsRef.current) {
      detailsRef.current.scrollTop = 0;
      detailsRef.current.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
  }, [selectedId]);

  const selected = data?.lots.find((lot) => lot.id === selectedId);
  const reviewed = data?.methods.reduce((sum, method) => sum + method.reviewed, 0) ?? 0;
  const single = data?.methods.reduce((sum, method) => sum + method.single_bid, 0) ?? 0;
  const matches = data?.matches ?? 0;
  const pages = Math.max(1, Math.ceil(matches / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const tabs = [
    { id: 'analysis', name: copy('Tender tahlili', 'Tender Analysis', 'Анализ тендеров'), icon: BarChart3 },
    {
      id: 'monitoring',
      name: copy('Xavf monitoringi', 'Risk Monitoring', 'Мониторинг рисков'),
      icon: Activity,
    },
    {
      id: 'investigations',
      name: copy('Tekshiruv markazi', 'Investigation Center', 'Центр проверок'),
      icon: ClipboardList,
    },
  ] as const;

  function changeView(next: View) {
    setQueue('signals');
    setQuery('');
    setView(next);
    setPage(1);
    setSelectedId(null);
  }

  function switchQueue(next: Queue) {
    setQueue(next);
    setRule('');
    setPage(1);
    setSelectedId(null);
  }

  function saveReview(id: number, review: Review) {
    const next = { ...reviews, [String(id)]: review };
    localStorage.setItem(REVIEW_KEY, JSON.stringify(next));
    setReviews(next);
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <section
        aria-labelledby="risk-title"
        className="rounded-2xl border border-border bg-card px-5 py-6 sm:px-8"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1
              id="risk-title"
              className="flex items-center gap-3 text-2xl font-semibold tracking-tight sm:text-3xl"
            >
              <ShieldAlert className="size-7 text-amber-600 dark:text-amber-400" />
              {copy('Xavf tahlili', 'Risk analysis', 'Анализ рисков')}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              {copy(
                'Tarixiy xaridlarni ko‘rib chiqing, signal sababini tekshiring va dalillarni ish jildiga saqlang.',
                'Review historical purchases, inspect the reason for each flag and save evidence to a case.',
                'Проверьте исторические закупки, причины сигналов и сохраните материалы проверки.',
              )}
            </p>
          </div>
          <span className="rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-medium">
            {copy(
              'Signal firibgarlikni isbotlamaydi',
              'Flags do not establish fraud',
              'Сигнал не доказывает мошенничество',
            )}
          </span>
        </div>
      </section>

      <div
        role="group"
        aria-label={copy('Xavf tahlili bo‘limlari', 'Risk analysis sections', 'Разделы анализа')}
        className="flex w-fit flex-wrap gap-1 rounded-xl border border-border bg-card p-1.5"
      >
        {tabs.map(({ id, name, icon: Icon }) => (
          <button
            type="button"
            key={id}
            aria-pressed={view === id}
            onClick={() => changeView(id)}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${view === id ? 'bg-amber-100 text-amber-950 dark:bg-amber-950/70 dark:text-amber-100' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
          >
            <Icon size={16} /> {name}
          </button>
        ))}
      </div>

      {failed ? (
        <div role="alert" className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm text-destructive">
            {copy(
              'Xavf tahlilini yuklab bo‘lmadi.',
              'Could not load risk analysis.',
              'Не удалось загрузить анализ рисков.',
            )}
          </p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="mt-3 rounded-lg border px-3 py-2 text-sm"
          >
            {copy('Qayta urinish', 'Retry', 'Повторить')}
          </button>
        </div>
      ) : !data ? (
        <p
          role="status"
          className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground"
        >
          {copy(
            'Arxivdan lotlar va signallar hisoblanmoqda…',
            'Checking lots and calculating signals from the archive…',
            'Проверяются лоты и рассчитываются сигналы по архиву…',
          )}
        </p>
      ) : (
        <>
          {data.insights?.unavailable.length ? (
            <p role="status" className="rounded-lg bg-amber-100 p-3 text-sm text-amber-950">
              {copy(
                'Ba’zi tahlillar vaqtincha mavjud emas',
                'Some checks are unavailable',
                'Часть проверок недоступна',
              )}{' '}
              · {data.insights.unavailable.join(', ')}
            </p>
          ) : null}
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              [
                copy('Kengaytirilgan tahlilda', 'Advanced screening', 'Расширенный анализ'),
                data.insights?.assessed ?? reviewed,
              ],
              [
                copy('Ustuvor lotlar · 30+ ball', 'Priority lots · 30+ points', 'Приоритет · 30+ баллов'),
                data.high ?? 0,
              ],
              [copy('Signal chiqqan lotlar', 'Lots with signals', 'Лоты с сигналами'), data.total],
              [
                copy('Saqlangan tekshiruvlar', 'Saved reviews', 'Сохранённые проверки'),
                Object.keys(reviews).length,
              ],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-border bg-card p-4 sm:p-5">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="mt-2 text-2xl font-semibold tabular-nums">{value.toLocaleString(language)}</dd>
              </div>
            ))}
          </dl>

          {view === 'analysis' ? (
            <>
              <ModelStatus data={data} />
              <div className="grid gap-4 lg:grid-cols-2">
                <section className="rounded-xl border border-border bg-card p-5">
                  <h2 className="text-lg font-semibold">
                    {copy('eTender bo‘yicha raqobat', 'eTender competition', 'Конкуренция на eTender')}
                  </h2>
                  <p className="mt-2 text-sm">
                    {copy('Bitta ishtirokchi', 'Single bidder', 'Один участник')} · {single}
                  </p>
                  {data.methods.map((method) => (
                    <div key={method.method} className="mt-4 rounded-lg border border-border p-4">
                      <h3 className="font-medium">
                        {method.method === 'Tender'
                          ? copy('Tender', 'Tender', 'Тендер')
                          : copy(
                              'Eng yaxshi takliflarni tanlash',
                              'Selection of best offers',
                              'Отбор лучших предложений',
                            )}
                      </h3>
                      <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                        <div>
                          <dt className="text-muted-foreground">
                            {copy('Baholangan', 'Reviewed', 'Проверено')}
                          </dt>
                          <dd className="font-semibold">{method.reviewed.toLocaleString(language)}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">
                            {copy('Bitta ishtirokchi', 'Single participant', 'Один участник')}
                          </dt>
                          <dd className="font-semibold">{method.single_bid}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">
                            {copy('48 soatgacha', 'Within 48 hours', 'До 48 часов')}
                          </dt>
                          <dd className="font-semibold">{method.short_window}</dd>
                        </div>
                      </dl>
                    </div>
                  ))}
                  <p className="mt-4 text-sm leading-6 text-muted-foreground">
                    {copy(
                      'Namuna yakunlangan va lot darajasida tomonlari, usuli, muddati va summasi mos kelgan xaridlarni qamrab oladi. 48 soat tahliliy mezon.',
                      'The sample covers completed lots with consistent parties, method, dates and amount. The 48-hour threshold is for screening.',
                      'В выборку вошли завершённые лоты с согласованными сторонами, способом, датами и суммой. 48 часов — порог для анализа.',
                    )}
                  </p>
                </section>
                <section className="rounded-xl border border-border bg-card p-5">
                  <h2 className="text-lg font-semibold">
                    {copy('Signal qoidalari', 'Signal rules', 'Правила сигналов')}
                  </h2>
                  <ul className="mt-3 divide-y divide-border">
                    {data.rules
                      .filter((item) => item.count > 0)
                      .map((item) => (
                        <li key={item.code}>
                          <button
                            type="button"
                            onClick={() => {
                              setRule(item.code);
                              setQuery('');
                              changeView('monitoring');
                            }}
                            className="flex w-full items-center justify-between gap-3 rounded-md py-2.5 text-left text-sm hover:bg-muted"
                          >
                            <span>{riskTitle(item.code, copy)}</span>
                            <span className="shrink-0 tabular-nums text-muted-foreground">
                              {item.count.toLocaleString(language)} · +{item.points}
                            </span>
                          </button>
                        </li>
                      ))}
                  </ul>
                  <p className="mt-3 text-sm text-muted-foreground">
                    {copy(
                      'Ball foydali tekshiruv tartibini beradi. Bir lotda bir nechta signal bo‘lishi mumkin.',
                      'Points set a review priority. One lot can have several signals.',
                      'Баллы задают приоритет проверки. Один лот может иметь несколько сигналов.',
                    )}
                  </p>
                </section>
              </div>
            </>
          ) : (
            <div
              className={`grid items-start gap-4 ${selected ? 'lg:grid-cols-[minmax(0,1fr)_minmax(19rem,26rem)]' : ''}`}
            >
              <section
                aria-labelledby="risk-list-title"
                aria-busy={loading}
                className="min-w-0 rounded-xl border border-border bg-card p-4 sm:p-5"
              >
                <h2 id="risk-list-title" className="text-lg font-semibold">
                  {view === 'investigations'
                    ? copy('Saqlangan ish jildlari', 'Saved cases', 'Сохранённые дела')
                    : copy('Tekshiruv uchun ajratilgan lotlar', 'Lots queued for review', 'Лоты на проверку')}
                </h2>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(view === 'investigations'
                    ? (['signals', ...(data.can_review ? ['expert'] : [])] as Queue[])
                    : ([
                        'signals',
                        'high',
                        'ai',
                        'sample',
                        ...(data.insights?.classifier?.state === 'active' ? ['uncertain'] : []),
                      ] as Queue[])
                  ).map((key) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={queue === key}
                      onClick={() => switchQueue(key)}
                      className={`rounded-lg border px-3 py-1.5 text-sm ${queue === key ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-muted'}`}
                    >
                      {
                        {
                          signals:
                            view === 'investigations'
                              ? copy('Shu brauzerda', 'This browser', 'В браузере')
                              : copy('Barcha signallar', 'All flags', 'Все сигналы'),
                          high: copy('Avval tekshiring', 'Priority', 'Приоритет'),
                          ai: copy('AI ajratgan', 'AI flagged', 'Отбор ИИ'),
                          sample: copy('Nazorat namunasi', 'Control sample', 'Контрольная выборка'),
                          uncertain: copy('Model ikkilanmoqda', 'Uncertain', 'Неопределённые'),
                          expert: copy('Ekspert xulosalari', 'Expert decisions', 'Заключения'),
                        }[key]
                      }
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-sm text-muted-foreground">
                  {queue === 'sample'
                    ? copy(
                        'Signali yo‘q tasodifiy lotlar. O‘tkazib yuborilgan xavflarni topish uchun tekshiring.',
                        'Random unflagged lots for checking missed risks.',
                        'Случайные лоты без сигналов для поиска пропусков.',
                      )
                    : copy(
                        'Lotni tanlang. Ball tekshiruv navbatini bildiradi. 30 balldan boshlab ustuvor.',
                        'Select a lot. Points set priority, starting at 30 for priority review.',
                        'Выберите лот. От 30 баллов — приоритетная проверка.',
                      )}
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-input bg-background px-3">
                    <Search size={16} className="shrink-0 text-muted-foreground" />
                    <input
                      type="search"
                      maxLength={160}
                      value={query}
                      onChange={(event) => {
                        setQuery(event.target.value);
                        setPage(1);
                        setSelectedId(null);
                      }}
                      aria-label={copy(
                        'Lot, tashkilot yoki STIR',
                        'Lot, organization or tax ID',
                        'Лот, организация или ИНН',
                      )}
                      placeholder={copy(
                        'Lot, tashkilot yoki STIR',
                        'Lot, organization or tax ID',
                        'Лот, организация или ИНН',
                      )}
                      className="h-10 w-full min-w-0 bg-transparent text-sm outline-none"
                    />
                  </label>
                  {view === 'monitoring' && (queue === 'signals' || queue === 'high') && (
                    <select
                      value={rule}
                      onChange={(event) => {
                        setRule(event.target.value);
                        setPage(1);
                        setSelectedId(null);
                      }}
                      aria-label={copy('Signal turi', 'Signal type', 'Тип сигнала')}
                      className="h-10 max-w-full rounded-lg border border-input bg-background px-2 text-sm"
                    >
                      <option value="">{copy('Barcha signallar', 'All signals', 'Все сигналы')}</option>
                      {data.rules
                        .filter((item) => item.count > 0)
                        .map((item) => (
                          <option value={item.code} key={item.code}>
                            {riskTitle(item.code, copy)} ({item.count})
                          </option>
                        ))}
                    </select>
                  )}
                </div>
                {loading ? (
                  <p role="status" className="py-10 text-center text-sm text-muted-foreground">
                    {copy('Lotlar yuklanmoqda…', 'Loading lots…', 'Загрузка лотов…')}
                  </p>
                ) : data.lots.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">
                    {view === 'investigations' && queue !== 'expert' && !Object.keys(reviews).length
                      ? copy(
                          'Risk monitoringidan lotni ochib, ish jildiga saqlang.',
                          'Open a lot from Risk Monitoring and save it here.',
                          'Откройте лот в разделе мониторинга и сохраните его для проверки.',
                        )
                      : copy('Mos yozuv topilmadi.', 'No matching records.', 'Подходящих записей нет.')}
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-border">
                    {data.lots.map((lot) => (
                      <li key={lot.id} className="flex min-w-0 items-start gap-2 py-3">
                        <button
                          type="button"
                          aria-pressed={selectedId === lot.id}
                          onClick={() => setSelectedId(lot.id)}
                          className={`min-w-0 flex-1 rounded-lg p-2 text-left hover:bg-muted ${selectedId === lot.id ? 'bg-muted' : ''}`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-1">
                            <span className="break-all text-sm font-semibold">
                              {copy('Lot', 'Lot', 'Лот')} {lot.lot}
                            </span>
                            <span
                              className={`rounded-md px-2 py-1 text-xs font-semibold ${lot.score >= 30 ? 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-100' : 'bg-muted text-foreground'}`}
                            >
                              {lot.score} {copy('ball', 'pts', 'балл.')}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-1 break-words text-sm">
                            {lot.product || lot.buyer || lot.source}
                          </p>
                          <p className="mt-1 truncate text-xs text-muted-foreground">
                            {lot.buyer} → {lot.supplier}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {[
                              lot.source,
                              lot.date,
                              reviews[String(lot.id)]?.status === 'reviewed'
                                ? copy('Ko‘rib chiqilgan', 'Reviewed', 'Проверено')
                                : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                          <p className="mt-1.5 text-xs font-medium text-foreground/85">
                            {lot.reasons.map((reason) => riskTitle(reason.code, copy)).join(' · ')}
                          </p>
                          {lot.reasons.length > 0 && (
                            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                              {riskExplanation(
                                lot.reasons.find((r) => r.code === rule) ?? lot.reasons[0],
                                copy,
                              )}
                            </p>
                          )}
                        </button>
                        {publicLink(lot.url) && (
                          <a
                            href={publicLink(lot.url)!}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`${copy('Lotni manbada ochish', 'Open source lot', 'Открыть лот в источнике')} ${lot.lot}`}
                            className="mt-1 shrink-0 rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                          >
                            <ExternalLink size={16} />
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3 text-sm text-muted-foreground">
                  <span>
                    {matches.toLocaleString(language)} {copy('ta lot', 'lots', 'лотов')} · {currentPage} /{' '}
                    {pages}
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      disabled={loading || currentPage <= 1}
                      onClick={() => {
                        setPage(currentPage - 1);
                        setSelectedId(null);
                      }}
                      aria-label={copy('Oldingi sahifa', 'Previous page', 'Предыдущая страница')}
                      className="rounded-lg p-2 hover:bg-muted disabled:opacity-40"
                    >
                      <ChevronLeft size={17} />
                    </button>
                    <button
                      type="button"
                      disabled={loading || currentPage >= pages}
                      onClick={() => {
                        setPage(currentPage + 1);
                        setSelectedId(null);
                      }}
                      aria-label={copy('Keyingi sahifa', 'Next page', 'Следующая страница')}
                      className="rounded-lg p-2 hover:bg-muted disabled:opacity-40"
                    >
                      <ChevronRight size={17} />
                    </button>
                  </div>
                </div>
              </section>
              {selected && !loading && (
                <div
                  ref={detailsRef}
                  className="order-first min-w-0 scroll-mt-20 lg:sticky lg:top-20 lg:order-last lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto"
                >
                  <LotEvidence
                    key={selected.id}
                    lot={selected}
                    data={data}
                    review={reviews[String(selected.id)]}
                    onDecision={(outcome, note) =>
                      setData((old) =>
                        old
                          ? {
                              ...old,
                              lots: old.lots.map((d) =>
                                d.id === selected.id ? { ...d, decision: { outcome, note } } : d,
                              ),
                            }
                          : null,
                      )
                    }
                    onSave={(review) => saveReview(selected.id, review)}
                    onClose={() => setSelectedId(null)}
                  />
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function LotEvidence({
  lot,
  data,
  review,
  onSave,
  onClose,
  onDecision,
}: {
  onDecision: (outcome: string, note: string) => void;
  lot: RiskLot;
  data: RiskAnalysis;
  review?: Review;
  onSave: (review: Review) => void;
  onClose: () => void;
}) {
  const { copy } = useLanguage();
  const [note, setNote] = useState(review?.note || '');
  const [status, setStatus] = useState<ReviewStatus>(review?.status || 'open');
  const [saved, setSaved] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const rulePoints = new Map(data.rules.map((rule) => [rule.code, rule.points]));

  const links = [
    [copy('Lotni manbada ochish', 'Open source lot', 'Открыть лот в источнике'), publicLink(lot.url)],
    [copy('Shartnoma', 'Contract', 'Договор'), publicLink(lot.contract_url)],
    [copy('Bayonnoma', 'Protocol', 'Протокол'), publicLink(lot.protocol_url)],
  ].filter((item): item is [string, string] => Boolean(item[1]));

  const related = Array.from(
    new Set(lot.reasons.flatMap((reason) => (reason.facts.related_ids ?? []) as number[])),
  ).flatMap((id) => (data.related[String(id)] ? [data.related[String(id)]] : []));

  function exportReport() {
    const text = [
      `XaridScan · ${copy('Tekshiruv hisoboti', 'Review report', 'Отчёт о проверке')}`,
      `Lot: ${lot.lot} · ${lot.source} · ${lot.date || '—'}`,
      lot.product || '',
      `${lot.buyer || '—'} → ${lot.supplier || '—'}`,
      `${copy('Xavf balli', 'Risk score', 'Баллы риска')}: ${lot.score}`,
      '',
      copy(
        'Signal firibgarlikni isbotlamaydi.',
        'Flags do not establish fraud.',
        'Сигнал не доказывает мошенничество.',
      ),
      ...lot.reasons.flatMap((reason) => {
        const g = guidance(reason.code, copy);
        return [
          riskTitle(reason.code, copy),
          riskExplanation(reason, copy),
          g.why,
          g.effect,
          g.check,
          reason.facts.delta
            ? copy('Shartli farq', 'Estimated difference', 'Расчётная разница') +
              ' ' +
              formatPurchasePrice(Number(reason.facts.delta), 'UZS')
            : '',
          publicLink(String(reason.facts.reference ?? '')) ?? '',
          '',
        ];
      }),
      '',
      ...links.map(([label, url]) => `${label}: ${url}`),
      ...related.map((record) => `Lot ${record.lot}: ${publicLink(record.url) ?? '—'}`),
      lot.decision
        ? copy('Ekspert xulosasi', 'Expert decision', 'Заключение') +
          ' · ' +
          lot.decision.outcome +
          ' · ' +
          lot.decision.note
        : '',
      '',
      `${copy('Auditor izohi', 'Reviewer note', 'Заметка проверяющего')}: ${note || '—'}`,
    ].join('\n');
    const objectUrl = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const download = document.createElement('a');
    download.href = objectUrl;
    download.download = `XaridScan-lot-${lot.id}.txt`;
    download.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  return (
    <section aria-labelledby="case-title" className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="case-title" className="break-all text-lg font-semibold">
            {copy('Lot', 'Lot', 'Лот')} {lot.lot}
          </h2>
          <p className="mt-1 break-words text-sm text-muted-foreground">{lot.product || lot.source}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={copy('Tafsilotlarni yopish', 'Close details', 'Закрыть детали')}
          className="rounded-lg p-2 hover:bg-muted"
        >
          <X size={18} />
        </button>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-muted-foreground">{copy('Buyurtmachi', 'Buyer', 'Заказчик')}</dt>
          <dd className="break-words">{lot.buyer || '—'}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{copy('Yetkazib beruvchi', 'Supplier', 'Поставщик')}</dt>
          <dd className="break-words">{lot.supplier || '—'}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{copy('Sana', 'Date', 'Дата')}</dt>
          <dd>{lot.date || '—'}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">
            {copy('Bitim summasi', 'Contract amount', 'Сумма договора')}
          </dt>
          <dd>{formatPurchasePrice(lot.amount, lot.currency)}</dd>
        </div>
      </dl>
      <Parties lot={lot} />
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        {copy(
          'Ball tekshiruv ustuvorligini bildiradi. Bir hodisaga oid ballardan eng kattasi olinadi.',
          'Points indicate review priority. Overlapping rules use the highest weight.',
          'Баллы задают приоритет. У связанных правил берётся больший вес.',
        )}
      </p>
      {!lot.reasons.length && (
        <p className="mt-3 text-sm">
          {copy(
            'Signal topilmadi. Mustaqil tekshiring.',
            'No flags. Review independently.',
            'Сигналов нет. Проверьте независимо.',
          )}
        </p>
      )}
      <ul className="mt-4 space-y-2">
        {lot.reasons.map((reason) => (
          <li key={reason.code} className="rounded-lg border border-border bg-muted/40 p-3">
            <div className="flex items-start justify-between gap-2 text-sm font-semibold">
              <span>{riskTitle(reason.code, copy)}</span>
              <span className="shrink-0 tabular-nums">
                +{reason.points ?? rulePoints.get(reason.code) ?? 0}
              </span>
            </div>
            <Evidence reason={reason} data={data} />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        {links.map(([label, href]) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted"
          >
            <ExternalLink size={14} /> {label}
          </a>
        ))}
      </div>
      {data.can_review && !data.insights?.unavailable.includes('advanced') && (
        <Decision lot={lot} onSaved={onDecision} />
      )}
      <h3 className="mt-4 text-sm font-semibold">
        {copy(
          'Shaxsiy ish jildi · shu brauzerda',
          'Private case · this browser',
          'Личное дело · этот браузер',
        )}
      </h3>
      <div className="mt-4 border-t border-border pt-4">
        <label htmlFor="risk-note" className="text-sm font-medium">
          {copy('Auditor izohi', 'Reviewer note', 'Заметка проверяющего')}
        </label>
        <textarea
          id="risk-note"
          rows={3}
          maxLength={4000}
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
            setSaved(false);
          }}
          className="mt-1 w-full rounded-lg border border-input bg-background p-2 text-sm"
        />
        <label htmlFor="review-status" className="mt-2 block text-sm font-medium">
          {copy('Tekshiruv holati', 'Review status', 'Статус проверки')}
        </label>
        <select
          id="review-status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as ReviewStatus);
            setSaved(false);
          }}
          className="mt-1 w-full rounded-lg border border-input bg-background p-2 text-sm"
        >
          <option value="open">{copy('Tekshiruvda', 'In review', 'На проверке')}</option>
          <option value="reviewed">{copy('Ko‘rib chiqilgan', 'Reviewed', 'Проверено')}</option>
        </select>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              try {
                onSave({ note, status });
                setSaved(true);
                setSaveFailed(false);
              } catch {
                setSaved(false);
                setSaveFailed(true);
              }
            }}
            className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground"
          >
            {copy('Ish jildiga saqlash', 'Save to investigations', 'Сохранить в дела')}
          </button>
          <button
            type="button"
            onClick={exportReport}
            className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted"
          >
            <Download size={15} /> {copy('Hisobotni yuklash', 'Download report', 'Скачать отчёт')}
          </button>
        </div>
        {saved && (
          <p role="status" className="mt-2 text-sm text-muted-foreground">
            {copy(
              'Ish jildi shu brauzerda saqlandi.',
              'The case was saved in this browser.',
              'Дело сохранено в этом браузере.',
            )}
          </p>
        )}
        {saveFailed && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {copy(
              'Brauzerda saqlab bo‘lmadi.',
              'Could not save in this browser.',
              'Не удалось сохранить дело в браузере.',
            )}
          </p>
        )}
      </div>
    </section>
  );
}
