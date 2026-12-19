'use client';

import { useState } from 'react';
import { useLanguage } from '@/lib/language-context';
import { guidance } from '@/lib/risk-impact';
import {
  publicLink,
  riskExplanation,
  saveDecision,
  type RiskAnalysis,
  type RiskLot,
  type RiskReason,
} from '@/lib/risk-analysis';

const fmt = (n?: number | null) => n?.toLocaleString('ru-RU') ?? '—';

export function Evidence({ reason, data }: { reason: RiskReason; data: RiskAnalysis }) {
  const { copy: t } = useLanguage();
  const { why, effect, check } = guidance(reason.code, t);
  const delta = Number(reason.facts.delta);
  const ids = (reason.facts.related_ids ?? []) as number[];
  const reference = publicLink(String(reason.facts.reference ?? ''));
  return (
    <div className="space-y-3 pt-2 text-sm leading-5">
      <p className="font-medium">{riskExplanation(reason, t)}</p>
      <div>
        <strong>{t('Nega shubhali?', 'Why flagged?', 'Почему отмечено?')}</strong>
        <p>{why}</p>
      </div>
      <div className="rounded-lg border-l-2 border-amber-500 bg-amber-50 p-3 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
        <strong>{t('Ehtimoliy oqibat', 'Possible consequence', 'Возможное последствие')}</strong>
        <p>{effect}</p>
        {delta > 0 && (
          <p className="mt-2 text-xs">
            {t(
              'Shartlar teng bo‘lgandagi farq',
              'Difference if conditions match',
              'Разница при равных условиях',
            )}{' '}
            <b>{fmt(delta)} UZS</b>.{' '}
            {t('Zarar tasdiqlanmagan.', 'Loss is unverified.', 'Ущерб не подтверждён.')}
          </p>
        )}
      </div>
      <div>
        <strong>{t('Nimani tekshirish kerak?', 'What to check', 'Что проверить?')}</strong>
        <p>{check}</p>
      </div>
      {reference && (
        <a href={reference} target="_blank" rel="noreferrer" className="underline">
          {t('Qo‘shimcha dalil', 'Evidence source', 'Дополнительный источник')} ↗
        </a>
      )}
      {!!ids.length && (
        <div className="flex flex-wrap gap-2">
          {ids.map((id) => {
            const row = data.related[String(id)];
            if (!row) return null;
            const url = publicLink(row.url);
            return url ? (
              <a
                className="break-all rounded border bg-card px-2 py-1 text-xs underline underline-offset-2"
                href={url}
                target="_blank"
                rel="noreferrer"
                key={id}
                title={row.date ?? ''}
              >
                № {row.lot} ↗
              </a>
            ) : (
              <span key={id}>№ {row.lot}</span>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Parties({ lot }: { lot: RiskLot }) {
  const { copy: t } = useLanguage();
  const profile = lot.profile;
  if (!profile) return null;
  const { pair, buyer, supplier, network } = profile;
  return (
    <details className="mt-4 rounded-lg border border-border p-3 text-sm">
      <summary className="cursor-pointer font-semibold">
        {t('Tomonlar va aloqalar', 'Parties and connections', 'Стороны и связи')}
      </summary>
      <p className="mt-2 break-all font-mono text-xs">
        {lot.buyer_stir} → {lot.supplier_stir}
      </p>
      {pair && (
        <div className="my-3">
          <p className="font-medium">
            {fmt(pair.lots)} {t('o‘zaro bitim', 'shared contracts', 'совместных договоров')} ·{' '}
            {fmt(pair.total)} UZS
          </p>
          {(
            [
              [t('Buyurtmachi xarajatidan', 'Of buyer spending', 'Доля расходов'), pair.share],
              [t('Sotuvchi savdosidan', 'Of supplier sales', 'Доля продаж'), pair.dependence],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="mt-2">
              <div className="flex justify-between gap-2 text-xs">
                {label}
                <b>{value}%</b>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded bg-muted">
                <div className="h-full bg-teal-600" style={{ width: value + '%' }} />
              </div>
            </div>
          ))}
        </div>
      )}
      <table className="mt-3 w-full text-right text-xs">
        <thead>
          <tr>
            <th />
            <th>{t('Xaridor', 'Buyer', 'Заказчик')}</th>
            <th>{t('Sotuvchi', 'Seller', 'Продавец')}</th>
          </tr>
        </thead>
        <tbody>
          {(
            [
              [t('Bitimlar', 'Contracts', 'Договоры'), 'lots'],
              [t('Hamkorlar', 'Partners', 'Партнёры'), 'partners'],
              [t('Bekor qilingan', 'Cancelled', 'Отменено'), 'canceled'],
              [t('Bir ishtirokchi', 'Single bidder', 'Один участник'), 'single'],
              ['HHI', 'hhi'],
            ] as const
          ).map(([label, k]) => (
            <tr key={k} className="border-b border-border">
              <td className="py-1.5 text-left">{label}</td>
              <td>{fmt(buyer[k])}</td>
              <td>{fmt(supplier[k])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-muted-foreground">
        {t(
          'Shu manba va usul kesimida. HHI 10 000 ga yaqinlashsa, mablag‘ kamroq hamkorda jamlangan.',
          'Same source and procedure. HHI near 10,000 means higher concentration.',
          'По источнику и способу. HHI ближе к 10 000 означает большую концентрацию.',
        )}
      </p>
      {network && (
        <p className="mt-2 text-xs">
          {t('Sotuvchining tarmoqdagi o‘rni', 'Supplier network position', 'Место поставщика в сети')} ·
          PageRank #{network.rank} · {fmt(network.community)}{' '}
          {t('tashkilotli guruh', 'in community', 'в группе')}
        </p>
      )}
    </details>
  );
}

export function ModelStatus({ data }: { data: RiskAnalysis }) {
  const { copy: t } = useLanguage();
  const i = data.insights;
  const c = i?.classifier;
  const n = i?.network;
  if (!i) return null;
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="font-semibold">{t('Tahlil qamrovi', 'Analysis coverage', 'Охват анализа')}</h2>
      {i.timestamp && (
        <time className="text-xs text-muted-foreground">
          {t('Hisoblangan vaqt', 'Calculated', 'Расчёт')} · {new Date(i.timestamp).toLocaleString()}
        </time>
      )}
      <div className="mt-3 grid gap-5 text-sm leading-6 md:grid-cols-2 xl:grid-cols-3">
        <div>
          <h3 className="font-medium">
            {t('Xarid odatlari va narx', 'Behaviour and price', 'Поведение и цена')}
          </h3>
          <p>
            {t('Qo‘shimcha tahlildagi bitimlar', 'Additional screening sample', 'Дополнительная выборка')} ·{' '}
            {fmt(i.assessed)}
          </p>
          <p>
            Isolation Forest + LOF · {fmt(i.days)} {t('xarid kuni', 'buyer-days', 'дней закупок')}
          </p>
          <p>
            {t('Narxi taqqoslangan', 'Compared prices', 'Сравнение цен')} · {fmt(i.prices?.compared)}
          </p>
          <p>
            XGBoost · {fmt(i.prices?.predicted)} {t('narx taxmini', 'price estimates', 'прогнозов цен')}
          </p>
          <p className="text-xs text-muted-foreground">
            {t(
              'Model faqat yetarli o‘xshash bitimlar bo‘lsa ishlaydi. Solishtirish uchun arxivdagi oldingi narxlar olinadi.',
              'Estimates require sufficient comparable history. References use earlier archive prices.',
              'Для прогноза нужна достаточная история сопоставимых сделок. Сравнение по архиву.',
            )}
          </p>
        </div>
        {n && (
          <div>
            <h3 className="font-medium">
              {t('Tashkilotlar tarmog‘i', 'Organization network', 'Сеть организаций')}
            </h3>
            <p>
              {fmt(n.nodes)} {t('tashkilot', 'organizations', 'организаций')} · {fmt(n.edges)}{' '}
              {t('aloqa', 'links', 'связей')}
            </p>
            <p>
              {fmt(n.mutual)} {t('o‘zaro juftlik', 'reciprocal pairs', 'взаимных пар')} · {fmt(n.cycles)}{' '}
              {t('yopiq zanjir', 'cycles', 'циклов')}
            </p>
            <p>
              Louvain · {fmt(n.communities)} {t('guruh', 'communities', 'групп')}
            </p>
            <p className="text-xs text-muted-foreground">
              {t(
                'Aloqalar faqat bitimlardan tuzilgan. Umumiy mulkdorlar tasdiqlanmagan.',
                'Links reflect trades. Shared ownership is unverified.',
                'Связи по сделкам. Общие владельцы не подтверждены.',
              )}
            </p>
          </div>
        )}
        {c && (
          <div>
            <h3 className="font-medium">
              {t('Ekspert baholari', 'Expert labels', 'Экспертные оценки')} · {fmt(c.labels)}
            </h3>
            <p>
              {t('Asosli', 'Cleared', 'Обосновано')} · {c.labels - c.positive} /{' '}
              {t('E’tibor talab qiladi', 'Escalated', 'Требует внимания')} · {c.positive}
            </p>
            <p className="text-xs text-muted-foreground">
              {c.state === 'active'
                ? t(
                    'CatBoost va XGBoost faol. SHAP modelga ta’sir etgan omillarni ko‘rsatadi.',
                    'CatBoost and XGBoost active. SHAP explains contributions.',
                    'CatBoost и XGBoost активны. SHAP показывает вклад признаков.',
                  )
                : c.state === 'validation'
                  ? t(
                      'Model sinov mezonidan o‘tmadi.',
                      'Model did not pass validation.',
                      'Модель не прошла проверку.',
                    )
                  : t(
                      'Klassifikator kutmoqda. Kamida 100 baho, har sinfda kamida 30 ta misol va vaqt bo‘yicha sinov kerak.',
                      'Classifier pending. Requires 100 labels, 30 per class and temporal validation.',
                      'Нужно 100 оценок, от 30 на класс и проверка на более поздних данных.',
                    )}
            </p>
            {c.test && (
              <p className="mt-2 text-xs">
                {t('Sinov', 'Validation', 'Проверка')} · {c.test} · Precision {c.precision?.toFixed(2)} ·
                Recall {c.recall?.toFixed(2)} · F1 {c.f1?.toFixed(2)} · AP {c.ap?.toFixed(2)} · FPR{' '}
                {c.fpr?.toFixed(2)} · P@{c.k} {c.top?.toFixed(2)}
              </p>
            )}
          </div>
        )}
      </div>
      <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
        {t('Qo‘shimcha dalil bilan tekshirilganlar', 'Matched evidence', 'С дополнительными данными')} ·{' '}
        {fmt(i.evidence?.matched)}.{' '}
        {t(
          'Boshqa takliflar, bozor narxi, to‘lov va mulkdor bo‘yicha xulosa faqat manba mavjud bo‘lsa beriladi.',
          'Other bids, market quotes, payments and ownership require source evidence.',
          'Для других заявок, рынка, платежей и владельцев нужны подтверждающие данные.',
        )}{' '}
        {!i.limits && t('Limitlar sozlanmagan.', 'Limits are not configured.', 'Лимиты не настроены.')}
      </p>
    </section>
  );
}

export function Decision({
  lot,
  onSaved,
}: {
  lot: RiskLot;
  onSaved: (outcome: string, note: string) => void;
}) {
  const { copy: t } = useLanguage();
  const [value, choose] = useState(lot.decision?.outcome ?? 'open');
  const [note, edit] = useState(lot.decision?.note ?? '');
  const [state, change] = useState('');
  return (
    <form
      className="mt-4 space-y-2 rounded-xl border border-border p-3 text-sm"
      onSubmit={async (e) => {
        e.preventDefault();
        change('pending');
        try {
          await saveDecision(lot.id, value, note);
          change('saved');
          onSaved(value, note);
        } catch {
          change('error');
        }
      }}
    >
      <label className="block font-semibold">
        {t('Ekspert xulosasi', 'Expert decision', 'Экспертное заключение')}
        <select
          value={value}
          onChange={(e) => {
            choose(e.target.value);
            change('');
          }}
          className="mt-2 w-full rounded-lg border bg-background p-2 font-normal"
        >
          <option value="open">{t('Tekshiruvda', 'Under review', 'На проверке')}</option>
          <option value="clear">{t('Xarid asosli', 'Cleared', 'Обосновано')}</option>
          <option value="insufficient">
            {t('Ma’lumot yetarli emas', 'Insufficient evidence', 'Недостаточно данных')}
          </option>
          <option value="suspicious">
            {t('Chuqur tekshiruv zarur', 'Escalate for review', 'Нужна проверка')}
          </option>
          <option value="confirmed">
            {t(
              'Qoidabuzarlik hujjat bilan tasdiqlangan',
              'Documented violation',
              'Нарушение подтверждено документом',
            )}
          </option>
        </select>
      </label>
      <label className="block">
        {t('Asos va hujjat manbasi', 'Basis and evidence source', 'Основание и источник')}
        <textarea
          value={note}
          rows={3}
          maxLength={4000}
          onChange={(e) => {
            edit(e.target.value);
            change('');
          }}
          className="mt-1 w-full rounded-lg border bg-background p-2"
        />
      </label>
      <p className="text-xs text-muted-foreground">
        {t(
          'Serverda saqlanadi. Asos uchun kamida 10 belgi kiriting. Yakuniy baholar keyingi hisoblashda ishlatiladi.',
          'Stored on the server. Give at least 10 characters of evidence. Final labels feed the next run.',
          'Сохраняется на сервере. Укажите основание от 10 символов. Итоги учитываются при пересчёте.',
        )}
      </p>
      <button
        disabled={state === 'pending' || (value !== 'open' && note.trim().length < 10)}
        className="rounded-lg bg-primary px-3 py-2 text-primary-foreground disabled:opacity-50"
      >
        {t('Xulosani saqlash', 'Save decision', 'Сохранить заключение')}
      </button>
      {state === 'error' && (
        <p role="alert">
          {t('Saqlanmadi. Qayta urinib ko‘ring.', 'Failed to save. Retry.', 'Повторите сохранение.')}
        </p>
      )}
      {state === 'saved' && (
        <p role="status">{t('Xulosa saqlandi.', 'Decision saved.', 'Заключение сохранено.')}</p>
      )}
    </form>
  );
}
