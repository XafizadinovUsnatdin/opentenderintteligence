import { API_BASE_URL, getAuthHeaders } from './api';

export interface ComparisonLot {
  source: string;
  lot_id: string;
  lot: string;
  url: string | null;
  buyer: string;
  supplier: string | null;
  supplier_name: string | null;
  product: string | null;
  product_count: number;
  day: string | null;
  currency: string | null;
  total: number | null;
  method: string;
  participants: number | null;
}

export interface PriceEvidence {
  source: string;
  lot_id: string;
  lot: string;
  url: string | null;
  buyer: string;
  day: string;
  quantity: number;
  unit_price: number;
}

export interface PriceGroup {
  code: string;
  unit: string;
  product: string | null;
  region: string | null;
  month: string;
  currency: string;
  method: string;
  evidence: PriceEvidence[];
}

export interface ComparisonFilters {
  method: string;
  start: string;
  finish: string;
}

export interface Comparison {
  lots: ComparisonLot[];
  prices: PriceGroup[];
}

export async function fetchComparison(stirs: string[], filters: ComparisonFilters, signal: AbortSignal): Promise<Comparison> {
  const params = new URLSearchParams(stirs.map(stir => ['stir', stir]));
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  const response = await fetch(`${API_BASE_URL}/organizations/compare?${params}`, { headers: getAuthHeaders(), signal });
  if (!response.ok) throw new Error('Could not load comparison');
  return response.json();
}

export function summarizeLots(lots: ComparisonLot[]) {
  const suppliers = new Set<string>();
  const spend = new Map<string, { total: number; lots: number; suppliers: Map<string, number> }>();
  const competitive = lots.filter(lot => lot.participants !== null);
  const single = competitive.filter(lot => lot.participants === 1);
  for (const lot of lots) {
    if (lot.supplier) suppliers.add(lot.supplier);
    if (lot.total === null || !lot.currency) continue;
    const totals = spend.get(lot.currency) ?? { total: 0, lots: 0, suppliers: new Map<string, number>() };
    totals.total += lot.total;
    totals.lots += 1;
    if (lot.supplier) totals.suppliers.set(lot.supplier, (totals.suppliers.get(lot.supplier) ?? 0) + lot.total);
    spend.set(lot.currency, totals);
  }
  return { suppliers, spend, competitive, single };
}

export function median(prices: PriceEvidence[]) {
  const values = prices.map(item => item.unit_price).sort((a, b) => a - b);
  const middle = Math.floor(values.length / 2);
  return (values[Math.floor((values.length - 1) / 2)] + values[middle]) / 2;
}
