import { API_BASE_URL, getAuthHeaders } from './api';

export interface PricePeer {
  lot: string;
  url: string | null;
  day: string;
  unit_price: number;
}

export interface PriceObservation extends PricePeer {
  id: number;
  lot_id: string;
  buyer: string;
  buyer_name: string | null;
  code: string;
  product: string | null;
  unit: string;
  currency: string;
  quantity: number;
  lot_total: number | null;
  signal: {
    median: number;
    sample_size: number;
    buyer_count: number;
    lower_bound: number;
    upper_bound: number;
    difference_pct: number;
    peers: PricePeer[];
  } | null;
}

export async function fetchPriceObservations(signal: AbortSignal): Promise<PriceObservation[]> {
  const response = await fetch(`${API_BASE_URL}/price-intelligence`, { headers: getAuthHeaders(), signal });
  if (!response.ok) throw new Error('Could not load price observations');
  return response.json();
}

export const priceGroup = (row: PriceObservation) => JSON.stringify([row.code, row.unit, row.currency]);

export function summarizePrices(rows: PriceObservation[]) {
  if (!rows.length) return null;
  const values = rows.map(row => row.unit_price).sort((a, b) => a - b);
  const middle = Math.floor(values.length / 2);
  return {
    min: values[0],
    max: values[values.length - 1],
    median: (values[Math.floor((values.length - 1) / 2)] + values[middle]) / 2,
    lots: new Set(rows.map(row => row.lot_id)).size,
  };
}
