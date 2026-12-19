export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';
export const API_ROOT_URL = API_BASE_URL.replace('/api/v1', '');

export function getAuthHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  const match = document.cookie.match(/(^| )auth_token=([^;]+)/);
  const token = match ? match[2] : '';
  return token ? { 'Authorization': `Bearer ${token}` } : {};
}

export interface OrganizationOption {
  stir: string;
  name: string | null;
}

export async function fetchOrganizations(query: string, signal: AbortSignal, buyersOnly = false): Promise<OrganizationOption[]> {
  const params = new URLSearchParams({ q: query, limit: '12' });
  if (buyersOnly) params.set('buyers_only', 'true');
  const response = await fetch(`${API_BASE_URL}/organizations?${params}`, {
    headers: getAuthHeaders(),
    signal,
  });
  if (!response.ok) throw new Error('Could not find organizations');
  return response.json();
}

export interface StatsResponse {
  total_tenders: number;
  customer_count: number;
  provider_count: number;
  total_value: number;
  total_start_cost: number;
  active_tenders: number;
  active_tenders_value: number;
  completed_tenders: number;
  by_source: Record<string, number>;
  by_category: Record<string, number>;
  by_region: Record<string, number>;
  top_providers: any[];
  top_customers: any[];
  top_products: any[];
  by_year: Record<string, number>;
  by_deal_status: Record<string, number>;
  by_payment_status: Record<string, number>;
  deal_status_options: string[];
  payment_status_options: string[];
  top_expensive_lots: any[];
  sources_years_distribution?: any[];
  rate_limited_sources?: any[];
}

export interface FetchStatsParams {
  customer_inn?: string;
  provider_inn?: string;
  participant_inn?: string;
  top_limit?: number;
  start_date?: string;
  end_date?: string;
  deal_status_name?: string;
  payment_status?: string;
  deal_status_values?: string[];
  payment_status_values?: string[];
  mode?: 'overview' | 'analysis' | 'providers';
}

export async function fetchPaymentStatuses(scope: Pick<FetchStatsParams, 'customer_inn' | 'provider_inn' | 'participant_inn'>): Promise<string[]> {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(scope)) {
    if (value) params.set(name, value);
  }
  const response = await fetch(`${API_BASE_URL}/payment-statuses?${params}`, { headers: getAuthHeaders(), cache: 'no-store' });
  if (!response.ok) throw new Error('Could not load payment statuses');
  return response.json();
}

export interface FetchTendersParams {
  count_mode?: 'full' | 'skip' | 'only';
  page?: number;
  page_size?: number;
  source_name?: string;
  procedure_type?: string;
  q?: string;
  customer_inn?: string;
  provider_inn?: string;
  participant_inn?: string;
  start_date?: string;
  end_date?: string;
  deal_status_name?: string;
  payment_status?: string;
  deal_status_values?: string[];
  payment_status_values?: string[];
  filter_end_date?: string;
  years?: string;
}

export async function fetchStats(params: FetchStatsParams = {}, signal?: AbortSignal): Promise<StatsResponse> {
  try {
    const searchParams = new URLSearchParams();
    params.deal_status_values?.forEach(value => searchParams.append('deal_status_values', value));
    params.payment_status_values?.forEach(value => searchParams.append('payment_status_values', value));
    if (params.customer_inn) searchParams.append('customer_inn', params.customer_inn);
    if (params.provider_inn) searchParams.append('provider_inn', params.provider_inn);
    if (params.participant_inn) searchParams.append('participant_inn', params.participant_inn);
    if (params.top_limit) searchParams.append('top_limit', params.top_limit.toString());
    if (params.mode) searchParams.set('mode', params.mode);
    if (params.start_date) searchParams.append('start_date', params.start_date);
    if (params.end_date) searchParams.append('end_date', params.end_date);
    if (params.deal_status_name) searchParams.append('deal_status_name', params.deal_status_name);
    if (params.payment_status) searchParams.append('payment_status', params.payment_status);

    const url = `${API_BASE_URL}/stats${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    const response = await fetch(url, {
      cache: 'no-store',
      signal,
      headers: {
        ...getAuthHeaders()
      }
    });
    if (!response.ok) {
      throw new Error('Failed to fetch stats');
    }
    const data = await response.json();
    
    const by_source: Record<string, number> = {};
    if (data.sources_distribution) {
      data.sources_distribution.forEach((item: any) => {
        if (item.source_name) {
          by_source[item.source_name] = item.count;
        }
      });
    }

    const by_category: Record<string, number> = {};
    if (data.categories_distribution) {
      data.categories_distribution.forEach((item: any) => {
        if (item.procedure_type) {
          by_category[item.procedure_type] = item.count;
        }
      });
    }

    const by_region: Record<string, number> = {};
    if (data.regions_distribution) {
      data.regions_distribution.forEach((item: any) => {
        if (item.region) {
          by_region[item.region] = item.count;
        }
      });
    }

    const by_year: Record<string, number> = {};
    if (data.years_distribution) {
      data.years_distribution.forEach((item: any) => {
        if (item.name) {
          by_year[item.name] = item.count;
        }
      });
    }

    const by_deal_status: Record<string, number> = {};
    if (data.deal_status_distribution) {
      data.deal_status_distribution.forEach((item: any) => {
        if (item.name) {
          const translatedName = formatStatus(item.name);
          by_deal_status[translatedName] = (by_deal_status[translatedName] || 0) + item.count;
        }
      });
    }

    const by_payment_status: Record<string, number> = {};
    if (data.payment_status_distribution) {
      data.payment_status_distribution.forEach((item: any) => {
        if (item.bucket === 'other') {
          by_payment_status.__other__ = item.count;
        } else if (item.name) {
          const translatedName = formatStatus(item.name);
          by_payment_status[translatedName] = (by_payment_status[translatedName] || 0) + item.count;
        }
      });
    }

    return {
      total_tenders: data.total_count || 0,
      customer_count: data.customer_count ?? 0,
      provider_count: data.provider_count ?? 0,
      total_value: data.total_cost || 0,
      total_start_cost: data.total_start_cost || 0,
      active_tenders: data.total_count || 0,
      active_tenders_value: data.total_cost || 0,
      completed_tenders: 0,
      by_source,
      by_category,
      by_region,
      top_providers: data.top_providers || [],
      top_customers: data.top_customers || [],
      top_products: data.top_products || [],
      by_year,
      by_deal_status,
      by_payment_status,
      deal_status_options: (data.deal_status_distribution ?? []).map((item: { name: string }) => item.name).filter(Boolean),
      payment_status_options: (data.payment_status_distribution ?? []).map((item: { name: string }) => item.name).filter(Boolean),
      top_expensive_lots: data.top_expensive_lots || [],
      sources_years_distribution: data.sources_years_distribution || [],
      rate_limited_sources: data.rate_limited_sources || []
    };
  } catch (error) {
    throw new Error('Could not load purchase statistics', { cause: error });
  }
}

export function formatStatus(status: string): string {
  const value = status?.trim();
  return /^[0-9]+$/.test(value) ? `Kod ${value}` : value || '';
}

export async function fetchTenders(params: FetchTendersParams, signal?: AbortSignal) {
  try {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.page_size) searchParams.append('page_size', params.page_size.toString());
    if (params.count_mode) searchParams.set('count_mode', params.count_mode);
    if (params.source_name && params.source_name !== 'all') searchParams.append('source_name', params.source_name);
    if (params.procedure_type && params.procedure_type !== 'all') searchParams.append('procedure_type', params.procedure_type);
    if (params.q) searchParams.append('q', params.q);
    params.deal_status_values?.forEach(value => searchParams.append('deal_status_values', value));
    params.payment_status_values?.forEach(value => searchParams.append('payment_status_values', value));
    if (params.customer_inn) searchParams.append('customer_inn', params.customer_inn);
    if (params.provider_inn) searchParams.append('provider_inn', params.provider_inn);
    if (params.participant_inn) searchParams.append('participant_inn', params.participant_inn);
    if (params.start_date) searchParams.append('start_date', params.start_date);
    if (params.end_date) searchParams.append('end_date', params.end_date);
    if (params.deal_status_name && params.deal_status_name !== 'all') searchParams.append('deal_status_name', params.deal_status_name);
    if (params.payment_status && params.payment_status !== 'all') searchParams.append('payment_status', params.payment_status);
    if (params.filter_end_date) searchParams.append('filter_end_date', params.filter_end_date);
    if (params.years && params.years !== 'all') searchParams.append('years', params.years);

    const response = await fetch(`${API_BASE_URL}/tenders?${searchParams.toString()}`, {
      cache: 'no-store',
      signal,
      headers: {
        ...getAuthHeaders()
      }
    });
    if (!response.ok) {
      throw new Error('Failed to fetch tenders');
    }
    const result = await response.json();
    if (result && Array.isArray(result.items)) {
      result.items = result.items.map((tender: any) => {
        tender.deal_status_name = formatStatus(tender.deal_status_name);
        tender.payment_status = formatStatus(tender.payment_status);
        return tender;
      });
    }
    return result;
  } catch (error) {
    if (!signal?.aborted) console.error("fetchTenders failed:", error);
    return { items: [], total: 0, error: true };
  }
}

export async function fetchTenderDetails(id: number) {
  try {
    const response = await fetch(`${API_BASE_URL}/tenders/${id}`, {
      cache: 'no-store',
      headers: {
        ...getAuthHeaders()
      }
    });
    if (!response.ok) {
      throw new Error('Failed to fetch tender details');
    }
    const result = await response.json();
    if (result) {
      result.deal_status_name = formatStatus(result.deal_status_name);
      result.payment_status = formatStatus(result.payment_status);
    }
    return result;
  } catch (error) {
    return null;
  }
}

