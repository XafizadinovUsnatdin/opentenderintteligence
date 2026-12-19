'use client';

import { useLanguage } from '@/lib/language-context';

import { useEffect, useRef, useState } from 'react';
import { X, FileText, Users, ExternalLink, Download } from 'lucide-react';
import { formatPurchasePrice as formatPrice, getOfficialDetailUrl } from '../../lib/utils';

interface TenderDetailProps {
  tender: any | null;
  onClose: () => void;
}

export function TenderDetail({ tender, onClose }: TenderDetailProps) {
  const { copy } = useLanguage();
  const [activeTab, setActiveTab] = useState<'overview' | 'documents' | 'participants'>('overview');

  const dialogRef = useRef<HTMLDialogElement>(null);
  const isOpen = Boolean(tender);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) return;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [isOpen]);

  if (!tender) return null;

  const info = tender.lot_information || {};

  const showDocs = !!(tender.contract_file_path || tender.additional_protocol_file_path);

  const TABS = [
    { id: 'overview', label: copy("Umumiy", "Overview", "Обзор"), icon: null },
    ...(showDocs ? [{ id: 'documents', label: copy("Hujjatlar", "Documents", "Документы"), icon: FileText }] : []),
    { id: 'participants', label: copy("Ishtirokchilar", "Participants", "Участники"), icon: Users },
  ] as const;

  return (
      <dialog ref={dialogRef} aria-labelledby="tender-detail-title"
        onCancel={(event) => { event.preventDefault(); onClose(); }}
        onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh w-full max-h-none max-w-full overflow-y-auto border-l border-border bg-card text-foreground shadow-2xl backdrop:bg-black/55 md:max-w-[450px]"
      >
        {/* Header */}
        <div className="sticky top-0 bg-white/90 dark:bg-black/90 backdrop-blur-md border-b border-black/10 dark:border-white/10 p-6 flex items-start justify-between z-10">
          <div className="pr-4">
            <h2 id="tender-detail-title" className="text-xl font-bold text-foreground">{tender.lot_display_no || tender.lot_id || 'Lot ID mavjud emas'}</h2>
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{tender.product_name}</p>
          </div>
          <button
            aria-label={copy("Lot tafsilotlarini yopish", "Close lot details", "Закрыть детали лота")}
            onClick={onClose}
            className="p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg transition-colors flex-shrink-0"
          >
            <X size={20} className="text-muted-foreground" />
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b border-black/10 dark:border-white/10 px-6 flex gap-4 overflow-x-auto no-scrollbar">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 pb-20">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Asl nusxani ochish va yuklab olish */}
              <div className="flex flex-col gap-2">
                {(() => {
                  const targetUrl = getOfficialDetailUrl(tender);
                  if (!targetUrl) return null;
                  return (
                    <a 
                      href={targetUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="w-full flex items-center justify-center gap-2 py-3 bg-primary hover:bg-primary/90 text-primary-foreground font-medium rounded-lg transition-all duration-200"
                    >
                      <ExternalLink size={18} />
                      Rasmiy saytda ko'rish
                    </a>
                  );
                })()}
                {tender.contract_file_path && (
                  <a 
                    href={tender.contract_file_path} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    download
                    className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-all duration-200"
                  >
                    <Download size={18} />
                    Shartnomani yuklab olish
                  </a>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{copy("Manba", "Source", "Источник")}</p>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-500/10 text-blue-500 border border-blue-500/20">
                    {tender.source_name || '-'}
                  </span>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{copy("Buyurtmachi", "Buyer", "Заказчик")}</p>
                  <p className="text-sm font-medium text-foreground">{tender.customer_name || '-'}</p>
                  <p className="text-xs text-muted-foreground">{copy('STIR', 'Tax ID', 'ИНН')}: {tender.customer_inn || '-'}</p>
                </div>
                {tender.provider_name && (
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{copy("Yetkazib beruvchi (G'olib)", "Supplier (winner)", "Поставщик (победитель)")}</p>
                    <p className="text-sm font-medium text-foreground">{tender.provider_name}</p>
                    <p className="text-xs text-muted-foreground">{copy('STIR', 'Tax ID', 'ИНН')}: {tender.provider_inn}</p>
                  </div>
                )}
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{copy("Kategoriya", "Category", "Категория")}</p>
                  <p className="text-sm font-medium text-foreground capitalize">{tender.category_name || '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{copy("Tovar/Xizmat nomi", "Product or service", "Товар или услуга")}</p>
                  <p className="text-sm font-medium text-foreground mb-3">{tender.product_name || '-'}</p>
                  
                  {tender.condition && (
                    <div className="mb-3">
                      <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-0.5">{copy("Xarakteristikasi", "Specifications", "Характеристики")}</p>
                      <p className="text-sm font-medium text-foreground">{tender.condition}</p>
                    </div>
                  )}
                  
                  {tender.manufacturer_country && (
                    <div>
                      <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-0.5">{copy("Ishlab chiqarilgan mamlakat", "Country of manufacture", "Страна производства")}</p>
                      <p className="text-sm font-medium text-foreground">{tender.manufacturer_country}</p>
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{copy("Holati (Status)", "Status", "Статус")}</p>
                  <p className="text-sm font-medium text-foreground">{tender.deal_status_name || '-'}</p>
                </div>
                {tender.month_name && (
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{copy("Oy nomi", "Month", "Месяц")}</p>
                    <p className="text-sm font-medium text-foreground">{tender.month_name}</p>
                  </div>
                )}
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{copy("Boshlang'ich Narx", "Starting price", "Начальная цена")}</p>
                  <p className="text-sm font-medium text-foreground">{formatPrice(tender.start_cost ?? info.start_cost, tender.currency)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{copy("Shartnoma Summasi (Yutuq)", "Contract value", "Сумма договора")}</p>
                  <p className="text-sm font-medium text-green-500">{formatPrice(tender.deal_cost, tender.currency)}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{copy("Boshlanish", "Start", "Начало")}</p>
                    <p className="text-sm font-medium text-foreground">{tender.begin_date || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{copy("Tugash", "End", "Окончание")}</p>
                    <p className="text-sm font-medium text-foreground">{tender.end_date || '-'}</p>
                  </div>
                </div>
                {tender.lot_information && (
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{copy("Lot ma'lumoti", "Lot information", "Информация о лоте")}</p>
                    <p className="text-sm font-medium text-foreground whitespace-pre-wrap">{tender.lot_information}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'documents' && showDocs && (
            <div className="space-y-3">
              {tender.contract_file_path ? (
                <a href={tender.contract_file_path} target="_blank" rel="noreferrer" download className="flex items-center gap-3 p-3 bg-white/50 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer">
                  <FileText size={18} className="text-primary" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{copy("Shartnoma fayli (Yuklab olish)", "Download contract", "Скачать договор")}</p>
                  </div>
                </a>
              ) : (
                <p className="text-sm text-muted-foreground">{copy("Shartnoma fayli mavjud emas.", "Contract file unavailable.", "Файл договора недоступен.")}</p>
              )}

              {tender.additional_protocol_file_path && (
                <a href={tender.additional_protocol_file_path} target="_blank" rel="noreferrer" className="flex items-center gap-3 p-3 bg-white/50 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer">
                  <FileText size={18} className="text-orange-400" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{copy("Qo'shimcha bayonnoma", "Additional protocol", "Дополнительный протокол")}</p>
                  </div>
                </a>
              )}
            </div>
          )}

          {activeTab === 'participants' && (
            <div className="space-y-3">
              <p className="text-sm text-foreground font-medium">{copy('Ishtirokchilar soni', 'Number of participants', 'Число участников')}: {tender.participants_count ?? info.participants_count ?? '—'}</p>
              <div className="p-3 bg-white/50 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg text-sm text-muted-foreground">
                Hozirgi platformada batafsil ishtirokchilar ro'yxati bazada to'liq saqlanmagan bo'lishi mumkin. To'liq ro'yxatni ko'rish uchun "Rasmiy saytda ko'rish" tugmasidan foydalaning.
              </div>
            </div>
          )}
        </div>
      </dialog>
  );
}
