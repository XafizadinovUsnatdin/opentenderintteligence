import { API_BASE_URL, getAuthHeaders } from '@/lib/api';
import { observation, titles } from './risk-guide';

type Copy = (uz: string, en: string, ru: string) => string;

export interface RiskReason {
  points?: number;
  code: string;
  facts: Record<string, string | number | number[] | string[] | boolean | { key: string; impact: number }[]>;
}

export interface RiskRule {
  code: string;
  points: number;
  count: number;
}

export interface RiskLot {
  profile?: {
    buyer: Party;
    supplier: Party;
    pair?: { lots: number; total: number; share: number; dependence: number };
    network?: { rank: number; community: number };
  };
  decision?: { outcome: string; note: string };
  id: number;
  source: string;
  lot: string;
  url: string | null;
  product: string | null;
  buyer: string | null;
  supplier: string | null;
  buyer_stir: string | null;
  supplier_stir: string | null;
  date: string | null;
  status: string | null;
  method: string | null;
  participants: number | null;
  amount: number | null;
  currency: string | null;
  contract_url: string | null;
  protocol_url: string | null;
  score: number;
  reasons: RiskReason[];
}

interface Party {
  lots: number;
  value: number;
  partners: number;
  canceled: number;
  single: number;
  hhi: number | null;
}
export type Queue = 'signals' | 'high' | 'ai' | 'sample' | 'uncertain' | 'expert';
export async function saveDecision(record_id: number, outcome: string, note: string) {
  const response = await fetch(`${API_BASE_URL}/risk-analysis/decision`, {
    method: 'POST',
    headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ record_id, outcome, note }),
  });
  if (!response.ok) throw new Error('Could not save decision');
}

export interface RiskAnalysis {
  can_review?: boolean;
  high?: number;
  insights?: {
    unavailable: string[];
    assessed?: number;
    days?: number;
    timestamp?: string;
    limits?: boolean;
    network?: { nodes: number; edges: number; mutual: number; cycles: number; communities: number };
    prices?: { compared: number; predicted: number };
    evidence?: { matched: number; skipped: number };
    classifier?: {
      labels: number;
      positive: number;
      state: string;
      ap?: number;
      precision?: number;
      recall?: number;
      f1?: number;
      top?: number;
      k?: number;
      test?: number;
      fpr?: number;
    };
  };
  methods: { method: string; reviewed: number; single_bid: number; short_window: number }[];
  rules: RiskRule[];
  lots: RiskLot[];
  related: Record<string, { lot: string; url: string | null; date: string | null; source: string }>;
  total: number;
  matches: number;
}

export async function fetchRiskAnalysis(
  filters: { page: number; query: string; rule: string; queue: Queue; saved_ids?: number[] },
  signal: AbortSignal,
): Promise<RiskAnalysis> {
  while (!signal.aborted) {
    const response = await fetch(`${API_BASE_URL}/risk-analysis/page`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(filters),
      signal,
    });
    if (response.status === 202) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      continue;
    }
    if (!response.ok) throw new Error('Risk analysis request failed');
    return response.json();
  }
  signal.throwIfAborted();
  throw new Error('Risk analysis request was cancelled');
}

export function publicLink(value?: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

export function riskTitle(code: string, copy: Copy) {
  switch (code) {
    case 'single_bid':
      return copy('Bitta ishtirokchi', 'Single participant', 'Один участник');
    case 'supplier_concentration':
      return copy('Takroriy g‘olib', 'Recurring winner', 'Повторяющийся победитель');
    case 'similar_after_cancellation':
      return copy(
        'Bekordan keyingi o‘xshash bitim',
        'Similar award after cancellation',
        'Похожая закупка после отмены',
      );
    case 'purchase_cluster':
      return copy('O‘xshash xaridlar ketma-ketligi', 'Cluster of similar purchases', 'Серия похожих закупок');
    case 'purchase_jump':
      return copy('Xarid summasi keskin oshgan', 'Purchase value jump', 'Резкий рост суммы закупки');
    case 'near_start_price':
      return copy('Boshlang‘ich narxga yaqin', 'Near the starting price', 'Близко к начальной цене');
    case 'high_advance':
      return copy('Yuqori avans sharti', 'High planned advance', 'Высокий предусмотренный аванс');
    case 'same_tax_id':
      return copy('Ikkala tomonda bir xil STIR', 'Same tax ID on both sides', 'Один ИНН у обеих сторон');
    default:
      return titles[code] ? copy(...titles[code]) : code;
  }
}

export function riskExplanation(reason: RiskReason, copy: Copy) {
  const f = reason.facts;
  switch (reason.code) {
    case 'single_bid':
      return copy(
        'Yakunlangan raqobatli lotda portal bitta ishtirokchini qayd etgan.',
        'The source recorded one participant for this completed competitive lot.',
        'Источник указал одного участника в завершённом конкурентном лоте.',
      );
    case 'supplier_concentration':
      return copy(
        `Shu buyurtmachi va xarid usulida yetkazib beruvchi ${f.awards} ta lotdan ${f.wins} tasini yutgan.`,
        `The supplier won ${f.wins} of ${f.awards} lots for this buyer and procedure.`,
        `Поставщик выиграл ${f.wins} из ${f.awards} лотов у этого заказчика по этому способу закупки.`,
      );
    case 'similar_after_cancellation':
      return copy(
        `Shu buyurtmachi, usul va mahsulot nomlari bilan keyingi 30 kun ichida ${f.matches} ta yakunlangan bitim topildi. Eng yaqin sana farqi ${f.days} kun.`,
        `The same buyer, procedure and product names appeared in ${f.matches} later awards within 30 days. The closest date was ${f.days} days later.`,
        `У того же заказчика найдено ${f.matches} последующих закупок за 30 дней с тем же способом и названиями товаров. Ближайшая — через ${f.days} дн.`,
      );
    case 'purchase_cluster':
      return copy(
        `Bir xil tomonlar va mahsulot kodi bo‘yicha 7 kun ichida ${f.lots} ta o‘xshash summali lot bor.`,
        `There were ${f.lots} lots with similar amounts, parties and product code within seven days.`,
        `За семь дней найдено ${f.lots} лотов с похожими суммами, сторонами и кодом товара.`,
      );
    case 'purchase_jump':
      return copy(
        `Bir xil tomonlar va mahsulot kodi bo‘yicha bazadagi birinchi xariddan ${f.days} kun keyin summa ${f.ratio} baravar bo‘lgan.`,
        `For the same parties and product code, the amount was ${f.ratio}× the first observed purchase ${f.days} days earlier.`,
        `При тех же сторонах и коде товара сумма в ${f.ratio} раза выше первой наблюдаемой закупки ${f.days} дн. назад.`,
      );
    case 'near_start_price':
      return copy(
        'Lot bo‘yicha bitim summasi boshlang‘ich summadan 0–1% past yoki unga teng.',
        'The lot’s contract amount was 0–1% below its starting amount.',
        'Сумма сделки по лоту равна начальной сумме или ниже неё не более чем на 1%.',
      );
    case 'high_advance':
      return copy(
        `Shartlarda ${f.percent}% avans ko‘rsatilgan. Bu rejalashtirilgan shart.`,
        `The terms specify a ${f.percent}% advance payment.`,
        `Условия предусматривают аванс в размере ${f.percent}%.`,
      );
    case 'same_tax_id':
      return copy(
        'Buyurtmachi va yetkazib beruvchi maydonlarida bir xil STIR bor. Manba hujjati orqali tomonlarni tekshiring.',
        'The buyer and supplier fields contain the same tax ID. Verify both parties in the source document.',
        'В полях заказчика и поставщика указан один ИНН. Сверьте стороны с исходным документом.',
      );
    default:
      return observation(reason, copy);
  }
}
