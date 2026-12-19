'use client';

import { useState, useEffect } from 'react';
import { X, Building2, Calendar } from 'lucide-react';
import { fetchTenders } from '@/lib/api';

interface CustomerDetailProps {
  customer: any | null;
  onClose: () => void;
  onSelectTender: (tender: any) => void;
}

export function CustomerDetail({ customer, onClose, onSelectTender }: CustomerDetailProps) {
  const [tenders, setTenders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!customer) return;

    async function loadCustomerTenders() {
      setLoading(true);
      try {
        const res = await fetchTenders({
          page: 1,
          page_size: 100,
          customer_inn: customer.inn || customer.customer_inn,
        });
        setTenders(res.items || []);
      } catch (err) {
        console.error("Error loading customer tenders:", err);
      } finally {
        setLoading(false);
      }
    }

    loadCustomerTenders();
  }, [customer]);

  if (!customer) return null;

  const formatCurrency = (val: number | undefined) => {
    if (!val) return '0 so\'m';
    if (val >= 1000000000) return `${(val / 1000000000).toFixed(2)} mlrd so'm`;
    if (val >= 1000000) return `${(val / 1000000).toFixed(2)} mln so'm`;
    return `${val.toLocaleString()} so'm`;
  };

  return (
    <>
      {/* Overlay */}
      {customer && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40" onClick={onClose} />
      )}

      {/* Slide-out Panel */}
      <div
        className={`fixed right-0 top-0 h-screen w-full md:w-[450px] bg-card border-l border-white/10 shadow-2xl transform transition-transform duration-300 z-50 overflow-y-auto bg-white dark:bg-[#0a0a0a] ${
          customer ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white/90 dark:bg-black/90 backdrop-blur-md border-b border-black/10 dark:border-white/10 p-6 flex items-start justify-between z-10">
          <div className="pr-4">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Building2 size={22} className="text-primary flex-shrink-0" />
              <span>Buyurtmachi</span>
            </h2>
            <p className="text-sm font-semibold text-foreground mt-2 line-clamp-2">{customer.name || 'Nomsiz'}</p>
            <p className="text-xs text-muted-foreground mt-1">STIR: {customer.inn || customer.customer_inn || '-'}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg transition-colors flex-shrink-0"
          >
            <X size={20} className="text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 pb-20">
          {/* Summary Stats */}
          <div className="grid grid-cols-2 gap-4 p-4 bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-xl">
            <div>
              <p className="text-xs text-muted-foreground">Shartnomalar soni</p>
              <p className="text-lg font-bold text-foreground mt-0.5">{customer.count || tenders.length} ta</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Jami xaridlar qiymati</p>
              <p className="text-lg font-bold text-primary mt-0.5">{formatCurrency(customer.total_value)}</p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-foreground mb-4">Sotib olingan tovar/xizmatlar (lotlar):</h3>
            
            {loading ? (
              <div className="flex flex-col items-center justify-center py-10 gap-3">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                <p className="text-sm text-muted-foreground">Xaridlar ro'yxati yuklanmoqda...</p>
              </div>
            ) : tenders.length > 0 ? (
              <div className="space-y-3">
                {tenders.map((tender) => (
                  <div 
                    key={tender.id} 
                    className="group flex flex-col border border-black/5 dark:border-white/5 pb-3 p-3 bg-white/30 dark:bg-white/5 hover:bg-black/5 dark:hover:bg-white/10 rounded-xl transition-all duration-300 cursor-pointer overflow-hidden" 
                    onClick={() => onSelectTender(tender)}
                    title={tender.lot_information || undefined}
                  >
                    <div className="flex justify-between items-start mb-1 gap-2">
                      <span className="text-xs font-bold text-primary">Lot: {tender.lot_display_no || tender.lot_id}</span>
                      <span className="text-xs font-medium text-foreground bg-black/5 dark:bg-white/10 px-2 py-0.5 rounded">
                        {tender.source_name}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-foreground line-clamp-2 mt-1">{tender.product_name || "Nomsiz tovar/xizmat"}</p>
                    {tender.month_name && (
                      <p className="text-xs text-muted-foreground mt-1">
                        <span className="font-semibold text-foreground/80">Oy:</span> {tender.month_name}
                      </p>
                    )}
                    {tender.condition && (
                      <p className="text-xs text-muted-foreground mt-1 whitespace-pre-wrap">
                        <span className="font-semibold text-foreground/80">Parametrlari:</span> {tender.condition} {tender.manufacturer_country && `(${tender.manufacturer_country})`}
                      </p>
                    )}

                    {/* Expanded details on hover */}
                    <div className="max-h-0 overflow-hidden group-hover:max-h-[300px] group-hover:mt-3 group-hover:pt-3 group-hover:border-t group-hover:border-black/5 group-hover:dark:border-white/5 transition-all duration-300 ease-in-out space-y-2 text-[11px]">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-muted-foreground block font-medium">Yetkazib beruvchi:</span>
                          <span className="font-semibold text-foreground line-clamp-1" title={tender.provider_name}>{tender.provider_name || '-'}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block font-medium">Jarayon turi:</span>
                          <span className="font-semibold text-foreground line-clamp-1" title={tender.procedure_type}>{tender.procedure_type || '-'}</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-muted-foreground block font-medium">Boshlang'ich narx:</span>
                          <span className="font-semibold text-foreground">{formatCurrency(tender.start_cost)}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block font-medium">Shartnoma summasi:</span>
                          <span className="font-semibold text-green-500">{formatCurrency(tender.deal_cost)}</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-muted-foreground block font-medium">Boshlanish sanasi:</span>
                          <span className="font-semibold text-foreground">{tender.begin_date || '-'}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block font-medium">Tugash sanasi:</span>
                          <span className="font-semibold text-foreground">{tender.end_date || '-'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between items-center mt-3 text-xs">
                      <span className="text-green-500 font-bold">{formatCurrency(tender.deal_cost)}</span>
                      <span className="text-muted-foreground flex items-center gap-1">
                        <Calendar size={12} />
                        {tender.begin_date || tender.deal_date || '-'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 bg-black/5 dark:bg-white/5 rounded-xl border border-dashed border-black/10 dark:border-white/10">
                <p className="text-sm text-muted-foreground">Xaridlar topilmadi.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
