'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Building2, Search, X } from 'lucide-react';
import Link from 'next/link';
import { DashboardResults, type StirRole, type StirScope } from '@/components/dashboard/ProcurementResults';
import { fetchOrganizations, type OrganizationOption } from '@/lib/api';
import { useLanguage } from '@/lib/language-context';

export default function OrganizationsPage() {
  const { copy } = useLanguage();
  const [query, setQuery] = useState('');
  const [role, setRole] = useState<StirRole>('participant_inn');
  const [selected, setSelected] = useState<OrganizationOption | null>(null);
  const [options, setOptions] = useState<OrganizationOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lookupFailed, setLookupFailed] = useState(false);
  const [matchesOpen, setMatchesOpen] = useState(true);
  const selectedStir = selected?.stir;
  const scope = useMemo<StirScope>(() => selectedStir ? { [role]: selectedStir } : {}, [role, selectedStir]);
  const missingName = selected && !selected.name ? selected.stir : null;

  useEffect(() => {
    if (!missingName) return;
    const controller = new AbortController();
    fetchOrganizations(missingName, controller.signal)
      .then(organizations => {
        const match = organizations.find(organization => organization.stir === missingName);
        if (match?.name && !controller.signal.aborted) {
          setSelected(current => current?.stir === missingName ? match : current);
        }
      })
      .catch(() => { /* The selected STIR is sufficient to load statistics. */ });
    return () => controller.abort();
  }, [missingName]);

  useEffect(() => {
    if (!matchesOpen) return;
    const controller = new AbortController();
    setIsLoading(true);
    setLookupFailed(false);
    const timer = setTimeout(async () => {
      try {
        const organizations = await fetchOrganizations(query.trim(), controller.signal);
        if (!controller.signal.aborted) setOptions(organizations);
      } catch {
        if (!controller.signal.aborted) {
          setLookupFailed(true);
          setOptions([]);
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }, 220);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, matchesOpen]);

  function selectOrganization(organization: OrganizationOption) {
    setSelected(organization);
    setQuery(organization.stir);
    setMatchesOpen(false);
  }

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    if (/^[0-9]{9}$/.test(value)) {
      const match = options.find(option => option.stir === value);
      selectOrganization(match ?? { stir: value, name: null });
    } else {
      setMatchesOpen(true);
    }
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <section className="rounded-2xl border border-border bg-card px-5 py-6 sm:px-8" aria-labelledby="organizations-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 id="organizations-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {copy('Tashkilotlar tahlili', 'Organization analysis', 'Аналитика организаций')}
          </h1>
          <Link href="/dashboard/compare" className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">
            {copy('Taqqoslash', 'Compare', 'Сравнение')}
          </Link>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {copy('STIRni kiriting yoki ro‘yxatdan tashkilotni tanlang.', 'Enter a tax ID or select an organization from the list.', 'Введите ИНН или выберите организацию из списка.')}
        </p>
        <form onSubmit={applySearch} className="mt-5 flex max-w-4xl flex-wrap items-end gap-3">
          <div className="w-full sm:flex-1">
            <label htmlFor="organization-query" className="mb-1.5 block text-sm font-medium">
              {copy('Tashkilot nomi yoki STIR', 'Organization name or tax ID', 'Название организации или ИНН')}
            </label>
            <input id="organization-query" autoComplete="off" maxLength={150} value={query}
              placeholder={copy('Nom yoki 9 xonali STIR', 'Name or 9-digit tax ID', 'Название или 9-значный ИНН')}
              onChange={event => { setQuery(event.target.value); setMatchesOpen(true); }}
              className="h-11 w-full rounded-lg border border-input bg-background px-3 text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring" />
          </div>
          <div className="min-w-36 grow sm:grow-0">
            <label htmlFor="organization-role" className="mb-1.5 block text-sm font-medium">
              {copy('Xariddagi roli', 'Procurement role', 'Роль в закупке')}
            </label>
            <select id="organization-role" value={role} onChange={event => setRole(event.target.value as StirRole)}
              className="h-11 w-full rounded-lg border border-input bg-background px-3 text-foreground">
              <option value="participant_inn">{copy('Ikkala rol', 'Both roles', 'Обе роли')}</option>
              <option value="customer_inn">{copy('Buyurtmachi', 'Buyer', 'Заказчик')}</option>
              <option value="provider_inn">{copy('Yetkazib beruvchi', 'Supplier', 'Поставщик')}</option>
            </select>
          </div>
          <button type="submit" className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">
            <Search size={17} /> {copy('Qidirish', 'Search', 'Найти')}
          </button>
        </form>
        {matchesOpen && (
          <div className="mt-3 max-w-4xl rounded-lg border border-border bg-background" aria-busy={isLoading}>
            {isLoading ? (
              <p role="status" className="p-3 text-sm text-muted-foreground">{copy('Qidirilmoqda…', 'Searching…', 'Поиск…')}</p>
            ) : lookupFailed ? (
              <p role="alert" className="p-3 text-sm text-destructive">{copy('Ro‘yxatni yuklab bo‘lmadi.', 'Could not load the list.', 'Не удалось загрузить список.')}</p>
            ) : options.length === 0 ? (
              <p className="p-3 text-sm text-muted-foreground">{copy('Tashkilot topilmadi.', 'No organizations found.', 'Организации не найдены.')}</p>
            ) : (
              <ul className="max-h-60 overflow-y-auto divide-y divide-border">
                {options.map(option => (
                  <li key={option.stir}>
                    <button type="button" onClick={() => selectOrganization(option)}
                      className="flex w-full flex-wrap items-center justify-between gap-x-3 px-3 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted">
                      <span className="min-w-0 break-words font-medium">{option.name || copy('Nomi ko‘rsatilmagan', 'Name unavailable', 'Название не указано')}</span>
                      <span className="font-mono text-muted-foreground">{option.stir}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {selected && (
        <>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
            <h2 className="flex min-w-0 items-center gap-2 break-words font-semibold">
              <Building2 size={18} className="shrink-0" />
              {selected.name ? `${selected.name} · ${selected.stir}` : `${copy('STIR', 'Tax ID', 'ИНН')} ${selected.stir}`}
            </h2>
            <button type="button" onClick={() => { setSelected(null); setQuery(''); setMatchesOpen(true); }}
              aria-label={copy('Tanlovni tozalash', 'Clear selection', 'Сбросить выбор')}
              className="shrink-0 rounded-lg p-2 hover:bg-muted"><X size={18} /></button>
          </div>
          <DashboardResults key={`${selected.stir}:${role}`} scope={scope} view="analysis" />
        </>
      )}
    </div>
  );
}
