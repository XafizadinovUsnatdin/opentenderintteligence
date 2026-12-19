export type TenderSource = 'e-tender' | 'xt-xarid' | 'cooperation';
export type TenderStatus = 'active' | 'canceled' | 'ended';
export type TenderCategory = 'goods' | 'works' | 'services';

export interface Tender {
  id: string;
  source: TenderSource;
  lotId: string;
  productName: string;
  startPrice: number;
  currentPrice?: number;
  status: TenderStatus;
  endDate: Date;
  category: TenderCategory;
  participants: number;
  documents: number;
}

export const MOCK_TENDERS: Tender[] = [
  {
    id: '1',
    source: 'e-tender',
    lotId: 'LOT-2024-001',
    productName: 'Office Supply Equipment',
    startPrice: 50000000,
    currentPrice: 45000000,
    status: 'active',
    endDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    category: 'goods',
    participants: 8,
    documents: 3,
  },
  {
    id: '2',
    source: 'xt-xarid',
    lotId: 'LOT-2024-002',
    productName: 'Road Construction Project',
    startPrice: 250000000,
    currentPrice: 240000000,
    status: 'active',
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    category: 'works',
    participants: 5,
    documents: 12,
  },
  {
    id: '3',
    source: 'cooperation',
    lotId: 'LOT-2024-003',
    productName: 'IT Consulting Services',
    startPrice: 75000000,
    currentPrice: 72000000,
    status: 'active',
    endDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    category: 'services',
    participants: 12,
    documents: 5,
  },
  {
    id: '4',
    source: 'e-tender',
    lotId: 'LOT-2024-004',
    productName: 'Medical Supplies',
    startPrice: 100000000,
    currentPrice: 95000000,
    status: 'active',
    endDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    category: 'goods',
    participants: 15,
    documents: 4,
  },
  {
    id: '5',
    source: 'xt-xarid',
    lotId: 'LOT-2024-005',
    productName: 'School Building Renovation',
    startPrice: 180000000,
    currentPrice: 170000000,
    status: 'active',
    endDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    category: 'works',
    participants: 6,
    documents: 8,
  },
  {
    id: '6',
    source: 'cooperation',
    lotId: 'LOT-2024-006',
    productName: 'Maintenance & Support Services',
    startPrice: 60000000,
    status: 'ended',
    endDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    category: 'services',
    participants: 9,
    documents: 6,
  },
  {
    id: '7',
    source: 'e-tender',
    lotId: 'LOT-2024-007',
    productName: 'Agricultural Equipment',
    startPrice: 85000000,
    status: 'canceled',
    endDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    category: 'goods',
    participants: 4,
    documents: 2,
  },
  {
    id: '8',
    source: 'xt-xarid',
    lotId: 'LOT-2024-008',
    productName: 'Water Supply Pipeline Installation',
    startPrice: 320000000,
    currentPrice: 310000000,
    status: 'active',
    endDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
    category: 'works',
    participants: 7,
    documents: 15,
  },
];

export const TENDER_SOURCES: TenderSource[] = ['e-tender', 'xt-xarid', 'cooperation'];
export const TENDER_CATEGORIES: TenderCategory[] = ['goods', 'works', 'services'];
export const TENDER_STATUSES: TenderStatus[] = ['active', 'canceled', 'ended'];

export const getTendersBySource = (): Record<TenderSource, number> => {
  const result: Record<TenderSource, number> = {
    'e-tender': 0,
    'xt-xarid': 0,
    cooperation: 0,
  };

  MOCK_TENDERS.forEach((tender) => {
    result[tender.source]++;
  });

  return result;
};

export const getTendersByCategory = (): Record<TenderCategory, number> => {
  const result: Record<TenderCategory, number> = {
    goods: 0,
    works: 0,
    services: 0,
  };

  MOCK_TENDERS.forEach((tender) => {
    result[tender.category]++;
  });

  return result;
};

export const getActiveTenders = (): Tender[] => {
  return MOCK_TENDERS.filter((t) => t.status === 'active');
};

export const getCompletedTenders = (): Tender[] => {
  return MOCK_TENDERS.filter((t) => t.status === 'ended' || t.status === 'canceled');
};

export const getTotalValue = (): number => {
  return MOCK_TENDERS.reduce((sum, t) => sum + t.startPrice, 0);
};

export const getTotalActiveTendersValue = (): number => {
  return getActiveTenders().reduce((sum, t) => sum + (t.currentPrice || t.startPrice), 0);
};
