import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const currencyCodes: Record<string, string> = {
  'СУМ': 'UZS', 'СЎМ': 'UZS', 'СУМ.': 'UZS', SUM: 'UZS', SOM: 'UZS', "SO'M": 'UZS',
  'ДОЛЛАР': 'USD', DOLLAR: 'USD', '$': 'USD', 'ЕВРО': 'EUR', 'РУБЛЬ': 'RUB', 'ЮАНЬ': 'CNY',
}

export function formatPurchasePrice(price?: number | string | null, currency?: string | null): string {
  if (price === '' || price == null) return '—'
  const amount = Number(price)
  if (!Number.isFinite(amount)) return String(price)
  const unit = currency?.trim().toUpperCase() || ''
  const code = currencyCodes[unit] ?? unit
  if (/^[A-Z]{3}$/.test(code)) {
    return new Intl.NumberFormat('uz-UZ', { style: 'currency', currency: code }).format(amount)
  }
  const number = new Intl.NumberFormat('uz-UZ', { maximumFractionDigits: 4 }).format(amount)
  return unit && unit !== '000' ? `${number} ${currency?.trim()}` : number
}

export function getSourceDisplayLabel(source: string): string {
  if (!source) return '-';
  const s = source.toLowerCase().trim();
  if (s === 'xarid.uzex.uz') return "Xarid.uzex.uz (Do‘kon)";
  if (s === 'xarid.uzex.uz/national') return "Xarid.uzex.uz (Milliy do‘kon)";
  if (s === 'xarid.uzex.uz/auction') return "Xarid.uzex.uz (Auksion)";
  if (s === 'new-xarid.uzex.uz/completed-deals') return "New-Xarid.uzex.uz (Bitimlar)";
  if (s === 'etender.uzex.uz') return "eTender.uzex.uz (Bitimlar)";
  
  // Xarid.uzex.uz
  if (s.includes('xarid.uzex.uz/completed-deals/shop/shop')) return "Xarid.uzex.uz (Do'kon)";
  if (s.includes('xarid.uzex.uz/completed-deals/shop/national')) return "Xarid.uzex.uz (Milliy Do'kon)";
  if (s.includes('xarid.uzex.uz/completed-deals/auction')) return "Xarid.uzex.uz (Auktsion)";
  if (s.includes('xarid.uzex.uz/completed-deals/green-xarid')) return "Xarid.uzex.uz (Yashil xarid)";
  
  // Etender.uzex.uz
  if (s.includes('etender.uzex.uz/deals-list')) return "Etender.uzex.uz (Shartnomalar)";
  if (s.includes('etender.uzex.uz/lots/1/0')) return "Etender.uzex.uz (Tender)";
  if (s.includes('etender.uzex.uz/lots/2/0')) return "Etender.uzex.uz (Tanlash)";
  if (s.includes('etender.uzex.uz/lots/3/0')) return "Etender.uzex.uz (Eng yaxshi taklif)";
  if (s.includes('etender.uzex.uz/lots/4/0')) return "Etender.uzex.uz (To'g'ridan-to'g'ri)";
  if (s.includes('etender.uzex.uz/lots/5/0')) return "Etender.uzex.uz (Hadli kelishuv)";
  if (s.includes('etender.uzex.uz/lots/6/0')) return "Etender.uzex.uz (Auktsion)";
  if (s.includes('etender.uzex.uz/lots/7/0')) return "Etender.uzex.uz (Raqobatli muloqot)";
  
  // Ebirja.uz
  if (s.includes('ebirja.uz/uz/contracts/shop')) return "Ebirja.uz (Do'kon)";
  if (s.includes('ebirja.uz/uz/contracts/national-shop')) return "Ebirja.uz (Milliy Do'kon)";
  if (s.includes('ebirja.uz/uz/contracts/auction')) return "Ebirja.uz (Auktsion)";
  if (s.includes('ebirja.uz/uz/contracts/local-auction')) return "Ebirja.uz (Mahalliy Auktsion)";
  if (s.includes('ebirja.uz/uz/contracts/tender')) return "Ebirja.uz (Tender)";
  if (s.includes('ebirja.uz/uz/contracts/selection')) return "Ebirja.uz (Tanlash)";
  if (s.includes('ebirja.uz/uz/contracts/offer-requests')) return "Ebirja.uz (Takliflar so'rovi)";
  
  // Cooperation.uz active
  if (s.includes('cooperation.uz/active-trades?tab=ecatalog')) return "Cooperation.uz (E-Katalog faol)";
  if (s.includes('cooperation.uz/active-trades?tab=eshop')) return "Cooperation.uz (E-Do'kon faol)";
  if (s.includes('cooperation.uz/active-trades?tab=localshop')) return "Cooperation.uz (Mahalliy faol)";
  
  // Cooperation.uz general
  if (s.includes('cooperation.uz/direct-contracts')) return "Cooperation.uz (To'g'ridan-to'g'ri)";
  if (s.includes('cooperation.uz/e-catalog?type=product')) return "Cooperation.uz (E-Katalog)";
  if (s.includes('cooperation.uz/auction')) return "Cooperation.uz (Auktsion)";
  if (s.includes('cooperation.uz/local-auction')) return "Cooperation.uz (Mahalliy Auktsion)";
  if (s.includes('cooperation.uz/bid-flow')) return "Cooperation.uz (Takliflar oqimi)";
  if (s.includes('cooperation.uz/e-shop')) return "Cooperation.uz (E-Do'kon)";
  if (s.includes('cooperation.uz/e-catalog/10')) return "Cooperation.uz (Katalog)";
  if (s.includes('cooperation.uz/local-shop')) return "Cooperation.uz (Mahalliy do'kon)";
  
  // Cooperation.uz stat-new
  if (s.includes('stat-new.cooperation.uz/all-deals?tab=auction')) return "Cooperation.uz (Stat: Auktsion)";
  if (s.includes('stat-new.cooperation.uz/all-deals?tab=eshop')) return "Cooperation.uz (Stat: E-Do'kon)";
  if (s.includes('stat-new.cooperation.uz/all-deals?tab=local-shop')) return "Cooperation.uz (Stat: Mahalliy)";
  if (s.includes('stat-new.cooperation.uz/all-deals?tab=e-catalog')) return "Cooperation.uz (Stat: E-Katalog)";
  
  // XT-Xarid procedures (jarayonlar)
  if (s.includes('xt-xarid.uz/procedure/tender')) return "XT-Xarid (Tender jarayoni)";
  if (s.includes('xt-xarid.uz/procedure/selection')) return "XT-Xarid (Tanlash jarayoni)";
  if (s.includes('xt-xarid.uz/procedure/reduction')) return "XT-Xarid (Auktsion jarayoni)";
  if (s.includes('xt-xarid.uz/procedure/local_reduction')) return "XT-Xarid (Mahalliy Auktsion jarayoni)";
  if (s.includes('xt-xarid.uz/procedure/ad')) return "XT-Xarid (Do'kon jarayoni)";
  if (s.includes('xt-xarid.uz/procedure/nad')) return "XT-Xarid (Milliy Do'kon jarayoni)";
  if (s.includes('xt-xarid.uz/procedure/master_agreement')) return "XT-Xarid (Hadli kelishuv jarayoni)";
  if (s.includes('xt-xarid.uz/procedure/request_proposals')) return "XT-Xarid (Takliflar so'rovi jarayoni)";
  
  // XT-Xarid concluded contracts (shartnomalar)
  if (s.includes('xt-xarid.uz/contract?tabid_tab=0')) return "XT-Xarid (Tender shartnomalari)";
  if (s.includes('xt-xarid.uz/contract?tabid_tab=3')) return "XT-Xarid (Auktsion shartnomalari)";
  if (s.includes('xt-xarid.uz/contract?tabid_tab=5')) return "XT-Xarid (Do'kon shartnomalari)";
  if (s.includes('xt-xarid.uz/contract')) return "XT-Xarid (Shartnomalar)";
  
  // Fallbacks
  if (s.includes('xarid.uzex.uz')) return "Xarid.uzex.uz";
  if (s.includes('etender.uzex.uz')) return "Etender.uzex.uz";
  if (s.includes('ebirja.uz')) return "Ebirja.uz";
  if (s.includes('cooperation.uz')) return "Cooperation.uz";
  if (s.includes('xt-xarid.uz')) return "XT-Xarid";
  
  return source;
}

export function getOfficialDetailUrl(tender: any): string {
  if (!tender) return '';
  const lotId = tender.lot_id || '';
  const sourceName = (tender.source_name || '').toLowerCase();
  const sourceUrl = (tender.source_url || '').toLowerCase();
  
  // 1. XT-Xarid
  if (sourceName.includes('xt-xarid.uz') || sourceUrl.includes('xt-xarid.uz')) {
    // If it is a contract
    if (sourceName.includes('/contract') || sourceUrl.includes('/contract') || tender.contract_number) {
      const id = tender.raw_payload?.id || lotId;
      if (id) {
        return `https://xt-xarid.uz/contract/${id}`;
      }
      return 'https://xt-xarid.uz/contract';
    }
    // If it is a procedure
    if (lotId) {
      return `https://xt-xarid.uz/procedure/${lotId}/core`;
    }
    return 'https://xt-xarid.uz';
  }
  
  // 2. Etender.uzex.uz
  if (sourceName.includes('etender.uzex.uz') || sourceUrl.includes('etender.uzex.uz')) {
    if (lotId) {
      return `https://etender.uzex.uz/lot/${lotId}`;
    }
    return 'https://etender.uzex.uz';
  }
  
  // 3. Xarid.uzex.uz
  if (sourceName.includes('xarid.uzex.uz') || sourceUrl.includes('xarid.uzex.uz')) {
    if (lotId) {
      return `https://xarid.uzex.uz/detail/${lotId}`;
    }
    return 'https://xarid.uzex.uz';
  }
  
  // 4. Ebirja.uz
  if (sourceName.includes('ebirja.uz') || sourceUrl.includes('ebirja.uz')) {
    if (lotId) {
      return `https://ebirja.uz/uz/contracts/detail/${lotId}`;
    }
    return 'https://ebirja.uz';
  }
  
  // 5. Cooperation.uz
  if (sourceName.includes('cooperation.uz') || sourceUrl.includes('cooperation.uz')) {
    if (lotId) {
      return `https://new.cooperation.uz/detail/${lotId}`;
    }
    return 'https://new.cooperation.uz';
  }
  
  // Fallbacks to source name or url if it's already an absolute URL
  const name = tender.source_name || '';
  const url = tender.source_url || '';
  if (url && (url.includes('?') || url.includes('/lot/') || url.includes('/details') || url.includes('/contracts/'))) {
    return url;
  }
  if (name.startsWith('http://') || name.startsWith('https://')) {
    return name;
  }
  return url || name;
}


