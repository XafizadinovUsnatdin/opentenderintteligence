'use client';

import { useLanguage } from '@/lib/language-context';

import React, { useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import { ChevronLeft, ChevronRight, Download, Columns } from 'lucide-react';
import { formatPurchasePrice as formatPrice, getSourceDisplayLabel } from '../../lib/utils';

interface TendersTableProps {
  tenders: any[];
  total: number | null;
  hasNext?: boolean;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onRowClick?: (tender: any) => void;
  onExportAll?: () => Promise<any[]>;
}

const getStatusColor = (status: string) => {
  const s = (status || '').toLowerCase();
  if (s.includes('active') || s.includes('kutilmoqda') || s.includes('jarayon')) {
    return 'bg-green-500/20 text-green-400 border-green-500/20';
  } else if (s.includes('ended') || s.includes('yakunlangan') || s.includes('g\'olib')) {
    return 'bg-blue-500/20 text-blue-400 border-blue-500/20';
  } else if (s.includes('cancel') || s.includes('bekor')) {
    return 'bg-red-500/20 text-red-400 border-red-500/20';
  }
  return 'bg-gray-500/20 text-gray-400 border-gray-500/20';
};

const getSourceBadgeColor = (source: string) => {
  const s = (source || '').toLowerCase();
  if (s.includes('e-tender')) return 'bg-blue-500/20 text-blue-400';
  if (s.includes('xt-xarid')) return 'bg-orange-500/20 text-orange-400';
  if (s.includes('cooperation')) return 'bg-purple-500/20 text-purple-400';
  return 'bg-gray-500/20 text-gray-400';
};

const TABLE_COLUMNS = [
  { id: 'lot_display_no', labels: ["Lot raqami", "Lot number", "Номер лота"] as const },
  { id: 'customer_name', labels: ["Buyurtmachi", "Buyer", "Заказчик"] as const },
  { id: 'customer_inn', labels: ["STIR (Buyurtmachi)", "Buyer tax ID", "ИНН заказчика"] as const },
  { id: 'source_name', labels: ["Manba", "Source", "Источник"] as const },
  { id: 'source_type', labels: ["Turi", "Type", "Тип"] as const },
  { id: 'procedure_type', labels: ["Jarayon turi", "Procedure", "Способ закупки"] as const },
  { id: 'category_name', labels: ["Kategoriya", "Category", "Категория"] as const },
  { id: 'product_name', labels: ["Mahsulot nomi", "Product name", "Наименование товара"] as const },
  { id: 'condition', labels: ["Xarakteristikasi", "Specifications", "Характеристики"] as const },
  { id: 'start_cost', labels: ["Boshlang'ich narx", "Starting price", "Начальная цена"] as const },
  { id: 'begin_date', labels: ["Boshlanish sanasi", "Start date", "Дата начала"] as const },
  { id: 'end_date', labels: ["Tugash sanasi", "Deadline", "Дата окончания"] as const },
  { id: 'deal_date', labels: ["Shartnoma sanasi", "Contract date", "Дата договора"] as const },
  { id: 'participants_count', labels: ["Ishtirokchilar", "Participants", "Участники"] as const },
  { id: 'contract_number', labels: ["Shartnoma raqami", "Contract number", "Номер договора"] as const },
  { id: 'provider_name', labels: ["Yetkazib beruvchi", "Supplier", "Поставщик"] as const },
  { id: 'provider_inn', labels: ["STIR (Yetkazib)", "Supplier tax ID", "ИНН поставщика"] as const },
  { id: 'amount', labels: ["Miqdor", "Quantity", "Количество"] as const },
  { id: 'measure', labels: ["O'lchov", "Unit", "Единица измерения"] as const },
  { id: 'unit_price', labels: ["Birlik narxi", "Unit price", "Цена за единицу"] as const },
  { id: 'currency', labels: ["Valyuta", "Currency", "Валюта"] as const },
  { id: 'deal_cost', labels: ["Shartnoma summasi", "Contract value", "Сумма договора"] as const },
  { id: 'deal_status_name', labels: ["Holati", "Status", "Статус"] as const },
  { id: 'payment_status', labels: ["To'lov holati", "Payment status", "Статус оплаты"] as const },
  { id: 'payment_date', labels: ["To'lov sanasi", "Payment date", "Дата оплаты"] as const },
  { id: 'penalty_amount', labels: ["Jarima", "Penalty", "Штраф"] as const },
  { id: 'region', labels: ["Hudud", "Region", "Регион"] as const },
  { id: 'delivery_term', labels: ["Yetkazib berish (kun)", "Delivery (days)", "Поставка (дни)"] as const },
  { id: 'guarantee_term', labels: ["Kafolat", "Warranty", "Гарантия"] as const },
  { id: 'payment_type_name', labels: ["To'lov turi", "Payment type", "Вид оплаты"] as const },
  { id: 'term_payment_days', labels: ["To‘lov muddati", "Payment term", "Срок оплаты"] as const },
  { id: 'month_name', labels: ["Oy nomi", "Month", "Месяц"] as const },
  { id: 'lot_information', labels: ["Lot ma'lumoti", "Lot information", "Информация о лоте"] as const }
];

const colWidths: Record<string, number> = {
  customer_name: 240,
  customer_inn: 120,
  source_name: 240,
  source_type: 120,
  procedure_type: 140,
  lot_display_no: 120,
  category_name: 180,
  product_name: 250,
  condition: 250,
  start_cost: 140,
  begin_date: 120,
  end_date: 120,
  deal_date: 120,
  participants_count: 90,
  contract_number: 140,
  provider_name: 220,
  provider_inn: 120,
  amount: 100,
  measure: 80,
  unit_price: 120,
  currency: 80,
  deal_cost: 140,
  deal_status_name: 140,
  payment_status: 140,
  payment_date: 120,
  penalty_amount: 120,
  region: 140,
  delivery_term: 100,
  guarantee_term: 100,
  payment_type_name: 140,
  term_payment_days: 100,
  month_name: 100,
  lot_information: 250
};

const DEFAULT_COLUMNS = new Set([
  'lot_display_no', 'product_name', 'customer_name', 'provider_name',
  'source_name', 'deal_cost', 'deal_date', 'deal_status_name',
]);
const COLUMN_STORAGE_KEY = 'procurement.registry.columns';

const sanitizeForExport = (val: any) => {
  if (val === null || val === undefined) return '';
  return String(val).replace(/[\r\n\t]+/g, ' ').trim();
};

const exportToExcel = (tenders: any[], visibleCols: Record<string, boolean>, columns: {id:string; label:string}[]) => {
  if (tenders.length === 0) return;
  const activeColumns = columns.filter(c => visibleCols[c.id]);
  
  let colgroupTags = '<colgroup>';
  activeColumns.forEach(c => {
    const w = colWidths[c.id] || 150;
    colgroupTags += `<col width="${w}" style="width: ${w}pt;" />`;
  });
  colgroupTags += '</colgroup>';

  // HTML workbook templates with styles and autofilter
  let excelTemplate = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>Tenders Data</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <style>
        table { border-collapse: collapse; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; font-size: 11pt; table-layout: fixed; width: 100%; }
        th { background-color: #0056B3; color: #FFFFFF; font-weight: bold; border: 1px solid #CCCCCC; padding: 8px; text-align: center; }
        td { border: 1px solid #E5E7EB; padding: 6px 8px; vertical-align: top; white-space: normal; word-wrap: break-word; }
        .text { mso-number-format: "\\@"; }
        .number { mso-number-format: "#,##0"; text-align: right; }
        .date { mso-number-format: "yyyy-mm-dd"; text-align: center; }
      </style>
    </head>
    <body>
      <table x:str>
        ${colgroupTags}
        <thead>
          <tr x:autofilter="all">
            ${activeColumns.map(c => `<th>${c.label}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
  `;

  tenders.forEach(t => {
    const info = t.lot_information || {};
    excelTemplate += '<tr>';
    
    activeColumns.forEach(c => {
      let value: any = '';
      let tdClass = 'text';

      if (c.id === 'customer_name') value = t.customer_name || '';
      else if (c.id === 'customer_inn') value = t.customer_inn || '';
      else if (c.id === 'source_name') value = t.source_name || '';
      else if (c.id === 'source_type') value = t.source_type || info.source_type || '';
      else if (c.id === 'procedure_type') value = t.procedure_type || '';
      else if (c.id === 'lot_display_no') value = t.lot_display_no || t.lot_id || '';
      else if (c.id === 'category_name') value = t.category_name || '';
      else if (c.id === 'product_name') value = t.product_name || '';
      else if (c.id === 'condition') value = `${t.condition || ''} ${t.manufacturer_country ? `(${t.manufacturer_country})` : ''}`;
      else if (c.id === 'start_cost') {
        value = t.start_cost !== undefined && t.start_cost !== null ? t.start_cost : (info.start_cost || 0);
        tdClass = 'number';
      }
      else if (c.id === 'begin_date') {
        value = t.begin_date ? t.begin_date.split('T')[0] : '';
        tdClass = 'date';
      }
      else if (c.id === 'end_date') {
        value = t.end_date ? t.end_date.split('T')[0] : '';
        tdClass = 'date';
      }
      else if (c.id === 'deal_date') {
        value = t.deal_date ? t.deal_date.split('T')[0] : '';
        tdClass = 'date';
      }
      else if (c.id === 'participants_count') {
        value = t.participants_count ?? info.participants_count ?? 0;
        tdClass = 'number';
      }
      else if (c.id === 'contract_number') value = t.contract_number || '';
      else if (c.id === 'provider_name') value = t.provider_name || '';
      else if (c.id === 'provider_inn') value = t.provider_inn || '';
      else if (c.id === 'amount') {
        value = t.amount || 0;
        tdClass = 'number';
      }
      else if (c.id === 'measure') value = t.measure || '';
      else if (c.id === 'unit_price') {
        value = t.unit_price !== undefined && t.unit_price !== null ? t.unit_price : (info.unit_price || 0);
        tdClass = 'number';
      }
      else if (c.id === 'currency') value = t.currency || '';
      else if (c.id === 'deal_cost') {
        value = t.deal_cost || 0;
        tdClass = 'number';
      }
      else if (c.id === 'deal_status_name') value = t.deal_status_name || '';
      else if (c.id === 'payment_status') value = t.payment_status || '';
      else if (c.id === 'payment_date') value = info.payment_date || '';
      else if (c.id === 'penalty_amount') {
        value = info.penalty_amount || 0;
        tdClass = 'number';
      }
      else if (c.id === 'region') value = t.region || '';
      else if (c.id === 'delivery_term') {
        value = info.delivery_term || 0;
        tdClass = 'number';
      }
      else if (c.id === 'guarantee_term') value = info.guarantee_term || '';
      else if (c.id === 'payment_type_name') value = info.payment_type_name || '';
      else if (c.id === 'term_payment_days') {
        value = info.term_payment_days || 0;
        tdClass = 'number';
      }
      else if (c.id === 'month_name') value = t.month_name || '';
      else if (c.id === 'lot_information') value = t.lot_information || '';
      else value = t[c.id] || '';

      const cleanVal = sanitizeForExport(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      excelTemplate += `<td class="${tdClass}">${cleanVal}</td>`;
    });
    
    excelTemplate += '</tr>';
  });

  excelTemplate += `
        </tbody>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob([excelTemplate], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tenders_${format(new Date(), 'yyyy-MM-dd')}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const exportToCSV = (tenders: any[], visibleCols: Record<string, boolean>, columns: {id:string; label:string}[]) => {
  if (tenders.length === 0) return;
  const activeColumns = columns.filter(c => visibleCols[c.id]);
  
  let csvContent = "\ufeff";
  
  const headers = activeColumns.map(c => `"${c.label.replace(/"/g, '""')}"`);
  csvContent += headers.join(";") + "\n";
  
  tenders.forEach(t => {
    const info = t.lot_information || {};
    const row = activeColumns.map(col => {
      let val = '';
      if (col.id === 'customer_name') val = t.customer_name || '';
      else if (col.id === 'customer_inn') val = t.customer_inn || '';
      else if (col.id === 'source_name') val = getSourceDisplayLabel(t.source_name) || '';
      else if (col.id === 'source_type') val = t.source_type || info.source_type || '';
      else if (col.id === 'procedure_type') val = t.procedure_type || '';
      else if (col.id === 'lot_display_no') val = t.lot_display_no || t.lot_id || '';
      else if (col.id === 'category_name') val = t.category_name || '';
      else if (col.id === 'product_name') val = t.product_name || '';
      else if (col.id === 'condition') val = `${t.condition || ''} ${t.manufacturer_country ? `(${t.manufacturer_country})` : ''}`;
      else if (col.id === 'start_cost') val = String(t.start_cost !== undefined && t.start_cost !== null ? t.start_cost : (info.start_cost || ''));
      else if (col.id === 'begin_date') val = t.begin_date ? t.begin_date.split('T')[0] : '';
      else if (col.id === 'end_date') val = t.end_date ? t.end_date.split('T')[0] : '';
      else if (col.id === 'deal_date') val = t.deal_date ? t.deal_date.split('T')[0] : '';
      else if (col.id === 'participants_count') val = String(t.participants_count ?? info.participants_count ?? '');
      else if (col.id === 'contract_number') val = t.contract_number || '';
      else if (col.id === 'provider_name') val = t.provider_name || '';
      else if (col.id === 'provider_inn') val = t.provider_inn || '';
      else if (col.id === 'amount') val = String(t.amount || '');
      else if (col.id === 'measure') val = t.measure || '';
      else if (col.id === 'unit_price') val = String(t.unit_price !== undefined && t.unit_price !== null ? t.unit_price : (info.unit_price || ''));
      else if (col.id === 'currency') val = t.currency || '';
      else if (col.id === 'deal_cost') val = String(t.deal_cost || '');
      else if (col.id === 'deal_status_name') val = t.deal_status_name || '';
      else if (col.id === 'payment_status') val = t.payment_status || '';
      else if (col.id === 'payment_date') val = info.payment_date || '';
      else if (col.id === 'penalty_amount') val = String(info.penalty_amount || '');
      else if (col.id === 'region') val = t.region || '';
      else if (col.id === 'delivery_term') val = String(info.delivery_term || '');
      else if (col.id === 'guarantee_term') val = info.guarantee_term || '';
      else if (col.id === 'payment_type_name') val = info.payment_type_name || '';
      else if (col.id === 'term_payment_days') val = String(info.term_payment_days || '');
      else if (col.id === 'month_name') val = t.month_name || '';
      else if (col.id === 'lot_information') val = t.lot_information || '';
      else val = String(t[col.id] || '');
      
      val = sanitizeForExport(val);
      return `"${val.replace(/"/g, '""')}"`;
    });
    csvContent += row.join(";") + "\n";
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tenders_${format(new Date(), 'yyyy-MM-dd')}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export function TendersTable({ tenders, total, hasNext, currentPage, pageSize, onPageChange, onRowClick, onExportAll }: TendersTableProps) {
  const { copy, language } = useLanguage();
  const columns = TABLE_COLUMNS.map(({ id, labels: [uz, en, ru] }) => ({ id, label: copy(uz, en, ru) }));
  const totalPages = total === null ? null : Math.max(1, Math.ceil(total / pageSize));
  const canGoNext = hasNext ?? (totalPages !== null && currentPage < totalPages);

  const handlePrevious = () => onPageChange(Math.max(currentPage - 1, 1));
  const handleNext = () => { if (canGoNext) onPageChange(currentPage + 1); };

  const [visibleCols, setVisibleCols] = useState<Record<string, boolean>>(
    Object.fromEntries(TABLE_COLUMNS.map(col => [col.id, DEFAULT_COLUMNS.has(col.id)]))
  );
  const [showColPicker, setShowColPicker] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showColPicker) return;
    function closeOutside(event: PointerEvent) {
      if (!pickerRef.current?.contains(event.target as Node)) setShowColPicker(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setShowColPicker(false);
    }
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [showColPicker]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(COLUMN_STORAGE_KEY) ?? 'null');
      if (Array.isArray(saved)) {
        setVisibleCols(Object.fromEntries(TABLE_COLUMNS.map(col => [
          col.id, col.id === 'lot_display_no' || saved.includes(col.id),
        ])));
      }
    } catch {
      // Keep the default columns if preferences cannot be read.
    }
  }, []);

  function toggleColumn(id: string) {
    const next = { ...visibleCols, [id]: !visibleCols[id] };
    setVisibleCols(next);
    try {
      localStorage.setItem(COLUMN_STORAGE_KEY, JSON.stringify(Object.keys(next).filter(key => next[key])));
    } catch {
      // The selected columns still apply in the current view.
    }
  }

  async function exportRows(exporter: typeof exportToCSV) {
    setIsExporting(true);
    setExportError('');
    try {
      const rows = onExportAll ? await onExportAll() : tenders;
      exporter(rows, visibleCols, columns);
    } catch {
      setExportError('Faylni yuklab bo‘lmadi. Qayta urinib ko‘ring.');
    } finally {
      setIsExporting(false);
    }
  }

  // Column widths state
  const [widths, setWidths] = useState<Record<string, number>>({
    customer_name: 180,
    customer_inn: 120,
    source_name: 120,
    source_type: 100,
    procedure_type: 120,
    lot_display_no: 100,
    category_name: 140,
    product_name: 200,
    condition: 200,
    start_cost: 120,
    begin_date: 120,
    end_date: 120,
    deal_date: 120,
    participants_count: 80,
    contract_number: 120,
    provider_name: 180,
    provider_inn: 120,
    amount: 100,
    measure: 80,
    unit_price: 100,
    currency: 80,
    deal_cost: 120,
    deal_status_name: 120,
    payment_status: 120,
    payment_date: 120,
    penalty_amount: 100,
    region: 120,
    delivery_term: 100,
    guarantee_term: 100,
    payment_type_name: 120,
    term_payment_days: 100,
    month_name: 100,
    lot_information: 200
  });

  const handleResizeStart = (colId: string, e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = widths[colId] || 150;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      setWidths(prev => ({
        ...prev,
        [colId]: Math.max(startWidth + deltaX, 50) // Min width 50px
      }));
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const renderCell = (tender: any, colId: string) => {
    const info = tender.lot_information || {};
    const w = widths[colId] || 150;
    const style = { 
      width: w, 
      minWidth: w, 
      maxWidth: w,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap' as const
    };

    switch (colId) {
      case 'customer_name':
        return <td style={style} className="px-4 py-3 text-sm truncate" title={tender.customer_name || '-'}>{tender.customer_name || '-'}</td>;
      case 'customer_inn':
        return <td style={style} className="px-4 py-3 text-sm">{tender.customer_inn || '-'}</td>;
      case 'source_name':
        return (
          <td style={style} className="px-4 py-3" title={getSourceDisplayLabel(tender.source_name)}>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getSourceBadgeColor(tender.source_name)}`}>
              {getSourceDisplayLabel(tender.source_name)}
            </span>
          </td>
        );
      case 'source_type':
        return <td style={style} className="px-4 py-3 text-sm truncate" title={tender.source_type || info.source_type || '-'}>{tender.source_type || info.source_type || '-'}</td>;
      case 'procedure_type':
        return <td style={style} className="px-4 py-3 text-sm">{tender.procedure_type || '-'}</td>;
      case 'lot_display_no':
        return (
          <td style={style} className="px-4 py-3 text-sm font-medium">
            {onRowClick ? (
              <button type="button" className="text-primary underline-offset-4 hover:underline"
                aria-label={`${copy('Lot tafsilotlari', 'Lot details', 'Детали лота')} ${tender.lot_display_no || tender.lot_id || tender.id}`}
                onClick={(event) => { event.stopPropagation(); onRowClick(tender); }}
              >{tender.lot_display_no || tender.lot_id || 'Tafsilotlar'}</button>
            ) : tender.lot_display_no || tender.lot_id || '—'}
          </td>
        );
      case 'category_name':
        return <td style={style} className="px-4 py-3 text-sm truncate" title={tender.category_name || '-'}>{tender.category_name || '-'}</td>;
      case 'product_name':
        return <td style={style} className="px-4 py-3 text-sm truncate" title={tender.product_name || '-'}>{tender.product_name || '-'}</td>;
      case 'condition':
        return <td style={style} className="px-4 py-3 text-sm truncate" title={`${tender.condition || '-'} ${tender.manufacturer_country ? `(${tender.manufacturer_country})` : ''}`}>{tender.condition || '-'} {tender.manufacturer_country && `(${tender.manufacturer_country})`}</td>;
      case 'start_cost':
        return <td style={style} className="px-4 py-3 text-sm">{formatPrice(tender.start_cost !== undefined && tender.start_cost !== null ? tender.start_cost : info.start_cost, tender.currency)}</td>;
      case 'begin_date':
        return <td style={style} className="px-4 py-3 text-sm">{tender.begin_date?.slice(0, 10) || '—'}</td>;
      case 'end_date':
        return <td style={style} className="px-4 py-3 text-sm">{tender.end_date?.slice(0, 10) || '—'}</td>;
      case 'deal_date':
        return <td style={style} className="px-4 py-3 text-sm">{tender.deal_date?.slice(0, 10) || '—'}</td>;
      case 'participants_count':
        return <td style={style} className="px-4 py-3 text-sm">{tender.participants_count ?? info.participants_count ?? '-'}</td>;
      case 'contract_number':
        return <td style={style} className="px-4 py-3 text-sm">{tender.contract_number || '-'}</td>;
      case 'provider_name':
        return <td style={style} className="px-4 py-3 text-sm truncate" title={tender.provider_name || '-'}>{tender.provider_name || '-'}</td>;
      case 'provider_inn':
        return <td style={style} className="px-4 py-3 text-sm">{tender.provider_inn || '-'}</td>;
      case 'amount':
        return <td style={style} className="px-4 py-3 text-sm">{tender.amount || '-'}</td>;
      case 'measure':
        return <td style={style} className="px-4 py-3 text-sm">{tender.measure || '-'}</td>;
      case 'unit_price':
        return <td style={style} className="px-4 py-3 text-sm">{formatPrice(tender.unit_price !== undefined && tender.unit_price !== null ? tender.unit_price : info.unit_price, tender.currency)}</td>;
      case 'currency':
        return <td style={style} className="px-4 py-3 text-sm">{tender.currency || '-'}</td>;
      case 'deal_cost':
        return <td style={style} className="px-4 py-3 text-sm text-green-400 font-medium">{formatPrice(tender.deal_cost, tender.currency)}</td>;
      case 'deal_status_name':
        return (
          <td style={style} className="px-4 py-3">
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(tender.deal_status_name)}`} title={tender.deal_status_name || '-'}>
              {tender.deal_status_name || '-'}
            </span>
          </td>
        );
      case 'payment_status':
        return <td style={style} className="px-4 py-3 text-sm">{tender.payment_status || '-'}</td>;
      case 'payment_date':
        return <td style={style} className="px-4 py-3 text-sm">{info.payment_date || '-'}</td>;
      case 'penalty_amount':
        return <td style={style} className="px-4 py-3 text-sm text-red-400">{formatPrice(info.penalty_amount, tender.currency)}</td>;
      case 'region':
        return <td style={style} className="px-4 py-3 text-sm truncate" title={tender.region || '-'}>{tender.region || '-'}</td>;
      case 'delivery_term':
        return <td style={style} className="px-4 py-3 text-sm">{tender.delivery_term ?? info.delivery_term ?? '-'}</td>;
      case 'guarantee_term':
        return <td style={style} className="px-4 py-3 text-sm">{tender.guarantee_term ?? info.guarantee_term ?? '-'}</td>;
      case 'payment_type_name':
        return <td style={style} className="px-4 py-3 text-sm">{tender.payment_type_name ?? info.payment_type_name ?? '-'}</td>;
      case 'term_payment_days':
        return <td style={style} className="px-4 py-3 text-sm">{tender.term_payment_days ?? info.term_payment_days ?? '-'}</td>;
      case 'month_name':
        return <td style={style} className="px-4 py-3 text-sm">{tender.month_name || '-'}</td>;
      case 'lot_information':
        return <td style={style} className="px-4 py-3 text-sm truncate" title={tender.lot_information || '-'}>{tender.lot_information || '-'}</td>;
      default:
        return <td style={style} className="px-4 py-3 text-sm">{tender[colId] || '-'}</td>;
    }
  };

  const activeColsCount = Object.values(visibleCols).filter(Boolean).length;

  return (
    <div className="glassmorphism-card min-w-0 rounded-xl border border-white/10 dark:border-white/5">
      {/* Export Button Header */}
      <div className="flex flex-wrap justify-between items-center gap-2 p-4 border-b border-white/10 bg-white/5 dark:bg-black/20">
        <h3 className="text-sm font-semibold text-foreground">{copy("Natijalar", "Results", "Результаты")}</h3>
        
        <div className="flex items-center gap-3 relative" ref={pickerRef}>
          <button 
            onClick={() => setShowColPicker(!showColPicker)}
            aria-label={copy("Ustunlar", "Columns", "Столбцы")}
            aria-expanded={showColPicker}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-white/10 hover:bg-white/20 text-foreground rounded-lg transition-colors border border-white/10"
          >
            <Columns size={16} />
            <span className="hidden sm:inline">{copy("Ustunlar", "Columns", "Столбцы")}</span>
          </button>
          
          {showColPicker && (
            <div className="absolute top-full left-0 mt-2 w-56 max-h-[400px] overflow-y-auto bg-white dark:bg-[#111] border border-black/10 dark:border-white/10 rounded-xl shadow-xl z-50 p-2 sm:left-auto sm:right-0 sm:w-64">
              <div className="text-xs font-semibold text-muted-foreground px-2 py-2 border-b border-black/5 dark:border-white/5 mb-2">{copy("Ustunlarni tanlang", "Select columns", "Выберите столбцы")}</div>
              {columns.map(col => (
                <label key={col.id} className="flex items-center gap-2 px-2 py-1.5 hover:bg-black/5 dark:hover:bg-white/5 rounded cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={!!visibleCols[col.id]}
                    disabled={col.id === 'lot_display_no'}
                    onChange={() => toggleColumn(col.id)}
                    className="rounded border-white/20 bg-white/10"
                  />
                  <span className="text-sm text-foreground">{col.label}</span>
                </label>
              ))}
            </div>
          )}
          
          <button 
            disabled={isExporting}
            aria-label={copy("Excelga yuklash", "Download Excel", "Скачать Excel")}
            onClick={() => exportRows(exportToExcel)}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-green-600/20 text-green-500 hover:bg-green-600/30 rounded-lg transition-colors border border-green-500/20 disabled:opacity-50 cursor-pointer"
          >
            <Download size={16} />
            <span className="hidden sm:inline">
              {isExporting ? copy('Yuklanmoqda…', 'Preparing…', 'Подготовка…') : copy('Excelga yuklash', 'Download Excel', 'Скачать Excel')}
            </span>
          </button>

          <button 
            disabled={isExporting}
            aria-label={copy("CSV ga yuklash", "Download CSV", "Скачать CSV")}
            onClick={() => exportRows(exportToCSV)}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-blue-600/20 text-blue-500 hover:bg-blue-600/30 rounded-lg transition-colors border border-blue-500/20 disabled:opacity-50 cursor-pointer"
          >
            <Download size={16} />
            <span className="hidden sm:inline">
              {isExporting ? copy('Yuklanmoqda…', 'Preparing…', 'Подготовка…') : copy('CSV ga yuklash', 'Download CSV', 'Скачать CSV')}
            </span>
          </button>
        </div>
      </div>

      {exportError && <p className="px-4 pt-3 text-sm text-red-500" role="alert">{copy('Faylni yuklab bo‘lmadi.', 'Could not download the file.', 'Не удалось скачать файл.')}</p>}
      <div tabIndex={0} role="region" aria-label={copy("Xarid yozuvlari jadvali", "Procurement records table", "Таблица закупок")} className="overflow-x-auto">
        <table className="w-full whitespace-nowrap table-fixed">
          <thead>
            <tr className="border-b border-white/10 bg-white/3 dark:bg-white/2">
              {columns.map((col) => {
                if (!visibleCols[col.id]) return null;
                const width = widths[col.id] || 150;
                return (
                  <th 
                    key={col.id} 
                    style={{ width, minWidth: width, maxWidth: width }}
                    className="relative px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase select-none group"
                  >
                    <div className="truncate pr-3">{col.label}</div>
                    <div 
                      onMouseDown={(e) => handleResizeStart(col.id, e)}
                      className="absolute top-0 right-0 h-full w-1.5 cursor-col-resize hover:bg-primary/50 opacity-0 group-hover:opacity-100 transition-opacity z-10 border-r border-white/10"
                    />
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {tenders.length === 0 && (
              <tr>
                <td colSpan={activeColsCount} className="px-6 py-8 text-center text-muted-foreground">{copy("Ma'lumot topilmadi", "No records found", "Записи не найдены")}</td>
              </tr>
            )}
            {tenders.map((tender) => {
              return (
                <tr
                  key={tender.id}
                  className="hover:bg-white/5 dark:hover:bg-white/2 transition-colors cursor-pointer"
                  onClick={() => onRowClick?.(tender)}
                >
                  {columns.map((col) => {
                    if (!visibleCols[col.id]) return null;
                    return React.cloneElement(renderCell(tender, col.id), { key: col.id });
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-6 py-4 border-t border-white/10 bg-white/5 dark:bg-black/20">
        <p className="text-sm text-muted-foreground">
          {total !== null && <>{total.toLocaleString(language)} {copy('yozuv', 'records', 'записей')} · </>}
          {copy('Sahifa', 'Page', 'Страница')} {currentPage}{totalPages !== null && ` / ${totalPages}`}
        </p>
        <div className="flex items-center gap-2">
          <button
            aria-label={copy("Oldingi sahifa", "Previous page", "Предыдущая страница")}
            onClick={handlePrevious}
            disabled={currentPage === 1}
            className="p-2 hover:bg-white/10 dark:hover:bg-white/5 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft size={18} />
          </button>
          
          <button
            aria-label={copy("Keyingi sahifa", "Next page", "Следующая страница")}
            onClick={handleNext}
            disabled={!canGoNext || tenders.length === 0}
            className="p-2 hover:bg-white/10 dark:hover:bg-white/5 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
