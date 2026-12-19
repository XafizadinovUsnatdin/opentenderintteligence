'use client';

import { useLanguage } from '@/lib/language-context';

import { useState, useRef, useEffect } from 'react';
import { Search, Filter, ChevronDown } from 'lucide-react';
import { formatStatus } from '../../lib/api';
import { getSourceDisplayLabel } from '../../lib/utils';

interface FilterSectionProps {
  onSearchChange: (value: string) => void;
  onSourceChange: (source: string) => void;
  onTypeChange: (type: string) => void;
  searchQuery: string;
  sourceValue: string;
  typeValue: string;
  sourceOptions: string[];
  typeOptions: string[];
  startDate?: string;
  endDate?: string;
  onStartDateChange?: (value: string) => void;
  onEndDateChange?: (value: string) => void;
  onClearFilters?: () => void;

  // New Filters
  dealStatusValue?: string;
  onDealStatusChange?: (val: string) => void;
  dealStatusOptions?: string[];
  paymentStatusValue?: string;
  onPaymentStatusChange?: (val: string) => void;
  paymentStatusOptions?: string[];
  onOpenPaymentStatuses?: () => void;
  paymentStatusesLoading?: boolean;
  paymentStatusesFailed?: boolean;
  filterEndDate?: string;
  onFilterEndDateChange?: (val: string) => void;
  yearsValue?: string;
  yearOptions?: string[];
  onYearsChange?: (val: string) => void;
}

export function FilterSection({ 
  onSearchChange, onSourceChange, onTypeChange,
  searchQuery, sourceValue, typeValue, sourceOptions = [], typeOptions = [],
  startDate = '', endDate = '', onStartDateChange, onEndDateChange,
  onClearFilters,
  dealStatusValue = 'all', onDealStatusChange, dealStatusOptions = [],
  paymentStatusValue = 'all', onPaymentStatusChange, paymentStatusOptions = [], onOpenPaymentStatuses,
  paymentStatusesLoading, paymentStatusesFailed,
  filterEndDate = '', onFilterEndDateChange,
  yearsValue = 'all', yearOptions = [], onYearsChange
}: FilterSectionProps) {
  const { copy } = useLanguage();
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as HTMLElement;
      if (!target.closest('.dropdown-container')) {
        setActiveDropdown(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const parseSelected = (val: string) => {
    if (val === 'all' || !val) return [];
    if (val === 'none') return ['none'];
    return val.split(',');
  };

  const selectedSources = parseSelected(sourceValue);
  const selectedTypes = parseSelected(typeValue);
  const selectedYears = parseSelected(yearsValue);
  const selectedDealStatuses = parseSelected(dealStatusValue);
  const selectedPaymentStatuses = parseSelected(paymentStatusValue);

  const handleToggle = (
    currentList: string[],
    opt: string,
    options: string[],
    onChange: (val: string) => void
  ) => {
    if (opt === 'all') {
      onChange('all');
      return;
    }

    let nextList: string[];
    if (currentList.length === 0) {
      nextList = options.filter(x => x !== opt);
    } else if (currentList.includes('none')) {
      nextList = [opt];
    } else {
      if (currentList.includes(opt)) {
        nextList = currentList.filter(x => x !== opt);
      } else {
        nextList = [...currentList, opt];
      }
    }

    if (nextList.length === 0) {
      onChange('none');
    } else if (nextList.length === options.length) {
      onChange('all');
    } else {
      onChange(nextList.join(','));
    }
  };

  const getSourceLabel = () => {
    if (sourceValue === 'none') return copy("Manba tanlanmagan", "No sources selected", "Источники не выбраны");
    if (selectedSources.length === 0) return copy("Barcha manbalar", "All sources", "Все источники");
    if (selectedSources.length === 1) return getSourceDisplayLabel(selectedSources[0]);
    return `${selectedSources.length} ${copy("ta manba tanlandi", "sources selected", "источников выбрано")}`;
  };

  const getTypeLabel = () => {
    if (typeValue === 'none') return copy("Tur tanlanmagan", "No types selected", "Виды не выбраны");
    if (selectedTypes.length === 0) return copy("Barcha turlar", "All types", "Все виды");
    if (selectedTypes.length === 1) return selectedTypes[0];
    return `${selectedTypes.length} ${copy("ta tur tanlandi", "types selected", "видов выбрано")}`;
  };

  const getYearLabel = () => {
    if (yearsValue === 'none') return copy("Yil tanlanmagan", "No years selected", "Годы не выбраны");
    if (selectedYears.length === 0) return copy("Barcha yillar", "All years", "Все годы");
    if (selectedYears.length === 1) return selectedYears[0];
    return `${selectedYears.length} ${copy("ta yil tanlandi", "years selected", "лет выбрано")}`;
  };

  const getDealStatusLabel = () => {
    if (dealStatusValue === 'none') return copy("Holat tanlanmagan", "No statuses selected", "Статусы не выбраны");
    if (selectedDealStatuses.length === 0) return copy("Barcha holatlar", "All statuses", "Все статусы");
    if (selectedDealStatuses.length === 1) return formatStatus(decodeURIComponent(selectedDealStatuses[0]));
    return `${selectedDealStatuses.length} ${copy("ta holat tanlandi", "statuses selected", "статусов выбрано")}`;
  };

  const getPaymentStatusLabel = () => {
    if (paymentStatusValue === 'none') return copy("To‘lov holati tanlanmagan", "No payment statuses selected", "Статусы оплаты не выбраны");
    if (selectedPaymentStatuses.length === 0) return copy("Barcha to'lov holatlari", "All payment statuses", "Все статусы оплаты");
    if (selectedPaymentStatuses.length === 1) return formatStatus(decodeURIComponent(selectedPaymentStatuses[0]));
    return `${selectedPaymentStatuses.length} ${copy("ta to'lov tanlandi", "payment statuses selected", "статусов оплаты выбрано")}`;
  };

  return (
    <div className="space-y-4 mb-6">
      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          aria-label={copy("Lot raqami yoki mahsulotni qidirish", "Search lot number or product", "Поиск по номеру лота или товару")}
          placeholder={copy("Lot raqami yoki mahsulot nomi", "Lot number or product name", "Номер лота или название товара")}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white/50 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
        />
      </div>

      {/* Filters Row 1 */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center flex-wrap">
        <div className="flex items-center gap-2 text-muted-foreground text-sm">
          <Filter size={16} />
          <span>{copy("Filtrlar:", "Filters:", "Фильтры:")}</span>
        </div>

        {/* Source Filter (Multi-select Dropdown) */}
        <div className="relative w-full md:w-[380px] dropdown-container">
          <button
            type="button"
            onClick={() => setActiveDropdown(activeDropdown === 'source' ? null : 'source')}
            className="flex items-center gap-2 px-3 py-2 bg-white/50 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all cursor-pointer w-full"
          >
            <span className="truncate flex-1 text-left">{getSourceLabel()}</span>
            <ChevronDown size={14} className="text-muted-foreground" />
          </button>

          {activeDropdown === 'source' && (
            <div className="absolute left-0 mt-1 w-full bg-white dark:bg-[#121212] border border-black/10 dark:border-white/10 rounded-lg shadow-lg z-50 py-2 max-h-60 overflow-y-auto">
              <label className="flex items-center gap-2 px-3 py-1.5 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={selectedSources.length === 0}
                  onChange={() => onSourceChange(selectedSources.length === 0 ? 'none' : 'all')}
                  className="rounded border-gray-300 dark:border-gray-700 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                />
                <span className="font-semibold">{copy("Barcha manbalar", "All sources", "Все источники")}</span>
              </label>
              
              <hr className="my-1 border-black/5 dark:border-white/5" />
              
              {sourceOptions.map((opt) => (
                <label key={opt} className="flex items-center gap-2 px-3 py-1.5 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={selectedSources.length === 0 || selectedSources.includes(opt)}
                    onChange={() => handleToggle(selectedSources, opt, sourceOptions, onSourceChange)}
                    className="rounded border-gray-300 dark:border-gray-700 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                  />
                  <span className="truncate">{getSourceDisplayLabel(opt)}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Type Filter (Multi-select Dropdown) */}
        <div className="relative w-full md:w-[220px] dropdown-container">
          <button
            type="button"
            onClick={() => setActiveDropdown(activeDropdown === 'type' ? null : 'type')}
            className="flex items-center gap-2 px-3 py-2 bg-white/50 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all cursor-pointer w-full"
          >
            <span className="truncate flex-1 text-left">{getTypeLabel()}</span>
            <ChevronDown size={14} className="text-muted-foreground" />
          </button>

          {activeDropdown === 'type' && (
            <div className="absolute left-0 mt-1 w-full bg-white dark:bg-[#121212] border border-black/10 dark:border-white/10 rounded-lg shadow-lg z-50 py-2 max-h-60 overflow-y-auto">
              <label className="flex items-center gap-2 px-3 py-1.5 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={selectedTypes.length === 0}
                  onChange={() => onTypeChange(selectedTypes.length === 0 ? 'none' : 'all')}
                  className="rounded border-gray-300 dark:border-gray-700 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                />
                <span className="font-semibold">{copy("Barcha turlar", "All types", "Все виды")}</span>
              </label>
              
              <hr className="my-1 border-black/5 dark:border-white/5" />
              
              {typeOptions.map((opt) => (
                <label key={opt} className="flex items-center gap-2 px-3 py-1.5 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={selectedTypes.length === 0 || selectedTypes.includes(opt)}
                    onChange={() => handleToggle(selectedTypes, opt, typeOptions, onTypeChange)}
                    className="rounded border-gray-300 dark:border-gray-700 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                  />
                  <span className="truncate capitalize">{opt}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Year Filter (Multi-select Dropdown) */}
        <div className="relative w-full md:w-[180px] dropdown-container">
          <button
            type="button"
            onClick={() => setActiveDropdown(activeDropdown === 'year' ? null : 'year')}
            className="flex items-center gap-2 px-3 py-2 bg-white/50 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all cursor-pointer w-full"
          >
            <span className="truncate flex-1 text-left">{getYearLabel()}</span>
            <ChevronDown size={14} className="text-muted-foreground" />
          </button>

          {activeDropdown === 'year' && (
            <div className="absolute left-0 mt-1 w-full bg-white dark:bg-[#121212] border border-black/10 dark:border-white/10 rounded-lg shadow-lg z-50 py-2 max-h-60 overflow-y-auto">
              <label className="flex items-center gap-2 px-3 py-1.5 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={selectedYears.length === 0}
                  onChange={() => onYearsChange?.(selectedYears.length === 0 ? 'none' : 'all')}
                  className="rounded border-gray-300 dark:border-gray-700 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                />
                <span className="font-semibold">{copy("Barcha yillar", "All years", "Все годы")}</span>
              </label>
              
              <hr className="my-1 border-black/5 dark:border-white/5" />
              
              {yearOptions.map((opt) => (
                <label key={opt} className="flex items-center gap-2 px-3 py-1.5 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={selectedYears.length === 0 || selectedYears.includes(opt)}
                    onChange={() => handleToggle(selectedYears, opt, yearOptions, onYearsChange || (() => {}))}
                    className="rounded border-gray-300 dark:border-gray-700 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                  />
                  <span>{opt}-yil</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Date Filter */}
        <div className="flex w-full flex-wrap items-center gap-2 md:w-auto">
          <span className="w-full text-muted-foreground text-sm sm:w-auto">{copy("Shartnoma sanasi:", "Contract date:", "Дата договора:")}</span>
          <input
            type="date"
            aria-label={copy("Shartnoma sanasi boshlanishi", "Contract date from", "Дата договора с")}
            max={endDate || undefined}
            value={startDate}
            onChange={(e) => onStartDateChange?.(e.target.value)}
            className="px-3 py-1.5 bg-white/50 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all cursor-pointer"
          />
          <span className="text-muted-foreground text-sm">-</span>
          <input
            type="date"
            aria-label={copy("Shartnoma sanasi oxiri", "Contract date to", "Дата договора по")}
            min={startDate || undefined}
            value={endDate}
            onChange={(e) => onEndDateChange?.(e.target.value)}
            className="px-3 py-1.5 bg-white/50 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all cursor-pointer"
          />
        </div>
      </div>

      {/* Filters Row 2 */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center flex-wrap pt-1 border-t border-black/5 dark:border-white/5">
        {/* Deal Status Filter (Multi-select Dropdown) */}
        <div className="relative w-full md:w-[240px] dropdown-container">
          <button
            type="button"
            onClick={() => setActiveDropdown(activeDropdown === 'dealStatus' ? null : 'dealStatus')}
            className="flex items-center gap-2 px-3 py-2 bg-white/50 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all cursor-pointer w-full"
          >
            <span className="truncate flex-1 text-left">{getDealStatusLabel()}</span>
            <ChevronDown size={14} className="text-muted-foreground" />
          </button>

          {activeDropdown === 'dealStatus' && (
            <div className="absolute left-0 mt-1 w-full bg-white dark:bg-[#121212] border border-black/10 dark:border-white/10 rounded-lg shadow-lg z-50 py-2 max-h-60 overflow-y-auto">
              <label className="flex items-center gap-2 px-3 py-1.5 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={selectedDealStatuses.length === 0}
                  onChange={() => onDealStatusChange?.(selectedDealStatuses.length === 0 ? 'none' : 'all')}
                  className="rounded border-gray-300 dark:border-gray-700 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                />
                <span className="font-semibold">{copy("Barcha holatlar", "All statuses", "Все статусы")}</span>
              </label>
              
              <hr className="my-1 border-black/5 dark:border-white/5" />
              
              {dealStatusOptions.map((opt) => (
                <label key={opt} className="flex items-center gap-2 px-3 py-1.5 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={selectedDealStatuses.length === 0 || selectedDealStatuses.includes(opt)}
                    onChange={() => handleToggle(selectedDealStatuses, opt, dealStatusOptions, onDealStatusChange || (() => {}))}
                    className="rounded border-gray-300 dark:border-gray-700 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                  />
                  <span className="truncate">{formatStatus(decodeURIComponent(opt))}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Payment Status Filter (Multi-select Dropdown) */}
        <div className="relative w-full md:w-[240px] dropdown-container">
          <button
            type="button"
            onClick={() => {
              if (activeDropdown !== 'paymentStatus') onOpenPaymentStatuses?.();
              setActiveDropdown(activeDropdown === 'paymentStatus' ? null : 'paymentStatus');
            }}
            className="flex items-center gap-2 px-3 py-2 bg-white/50 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all cursor-pointer w-full"
          >
            <span className="truncate flex-1 text-left">{getPaymentStatusLabel()}</span>
            <ChevronDown size={14} className="text-muted-foreground" />
          </button>

          {activeDropdown === 'paymentStatus' && (
            <div className="absolute left-0 mt-1 w-full bg-white dark:bg-[#121212] border border-black/10 dark:border-white/10 rounded-lg shadow-lg z-50 py-2 max-h-60 overflow-y-auto">
              <label className="flex items-center gap-2 px-3 py-1.5 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={selectedPaymentStatuses.length === 0}
                  onChange={() => onPaymentStatusChange?.(selectedPaymentStatuses.length === 0 ? 'none' : 'all')}
                  className="rounded border-gray-300 dark:border-gray-700 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                />
                <span className="font-semibold">{copy("Barcha to'lov holatlari", "All payment statuses", "Все статусы оплаты")}</span>
              </label>
              
              <hr className="my-1 border-black/5 dark:border-white/5" />
              
              {paymentStatusesLoading && <p role="status" className="px-2 py-2 text-xs text-muted-foreground">{copy('Holatlar yuklanmoqda…', 'Loading statuses…', 'Загрузка статусов…')}</p>}
              {paymentStatusesFailed && <button type="button" onClick={onOpenPaymentStatuses} className="px-2 py-2 text-xs text-destructive">{copy('Qayta urinish', 'Retry', 'Повторить')}</button>}
              {paymentStatusOptions.map((opt) => (
                <label key={opt} className="flex items-center gap-2 px-3 py-1.5 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={selectedPaymentStatuses.length === 0 || selectedPaymentStatuses.includes(opt)}
                    onChange={() => handleToggle(selectedPaymentStatuses, opt, paymentStatusOptions, onPaymentStatusChange || (() => {}))}
                    className="rounded border-gray-300 dark:border-gray-700 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                  />
                  <span className="truncate">{formatStatus(decodeURIComponent(opt))}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* End Date Filter */}
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground text-sm">{copy("Tugash sanasi:", "Deadline:", "Дата окончания:")}</span>
          <input
            type="date"
            aria-label={copy("Tugash sanasi", "Deadline", "Дата окончания")}
            value={filterEndDate}
            onChange={(e) => onFilterEndDateChange?.(e.target.value)}
            className="px-3 py-1.5 bg-white/50 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all cursor-pointer"
          />
        </div>

        {onClearFilters && (
          <button
            onClick={onClearFilters}
            className="px-3 py-2 bg-red-600/10 text-red-500 hover:bg-red-600/20 rounded-lg text-sm font-medium transition-all duration-200 border border-red-500/15 cursor-pointer md:ml-auto"
          >
            {copy("Filtrlarni tozalash", "Clear filters", "Сбросить фильтры")}
          </button>
        )}
      </div>
    </div>
  );
}
