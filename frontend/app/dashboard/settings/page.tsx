'use client';

import { useLanguage } from '@/lib/language-context';

import { useState, useEffect, useCallback, useRef } from 'react';
import { API_BASE_URL } from '@/lib/api';
import { Lock, User as UserIcon, Shield, Users, List, Plus, Key, Check, AlertCircle, Activity, Radio, Clock, RefreshCw, CheckCircle2, XCircle, AlertTriangle, Globe } from 'lucide-react';

interface UserProfile {
  id: number;
  username: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

interface UserLog {
  id: number;
  username: string;
  action: string;
  ip_address: string | null;
  user_agent: string | null;
  timestamp: string;
}

interface RateLimitedDomain {
  domain: string;
  label: string;
  blocked_until: string;
  remaining_seconds: number;
  is_active: boolean;
  url: string;
  updated_at: string | null;
}

interface ScanProgress {
  key: string;
  source: string;
  records_written: number;
  page_index: number | null;
  year: number | null;
  completed: boolean;
  status: string;
  updated_at: string | null;
}

interface CollectorStatus {
  rate_limited: RateLimitedDomain[];
  scan_progress: ScanProgress[];
  total_states: number;
  server_time: string;
}

function formatDuration(seconds: number): string {
  if (isNaN(seconds) || seconds <= 0) return 'Tugadi';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h} soat ${m} daq`;
  if (m > 0) return `${m} daq ${s} soniya`;
  return `${s} soniya`;
}

function SourceIcon({ source }: { source: string }) {
  const colors: Record<string, string> = {
    'xarid': 'text-blue-400',
    'etender': 'text-violet-400',
    'cooperation': 'text-emerald-400',
    'stat': 'text-yellow-400',
    'ebirja': 'text-orange-400',
    'xt': 'text-pink-400',
  };
  const color = Object.entries(colors).find(([k]) => source.toLowerCase().includes(k))?.[1] ?? 'text-slate-400';
  return <Globe size={14} className={color} />;
}

export default function SettingsPage() {
  const { copy } = useLanguage();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Password Change State
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passSuccess, setPassSuccess] = useState('');
  const [passError, setPassError] = useState('');
  const [passLoading, setPassLoading] = useState(false);

  // Admin: Create User State
  const [newUsername, setNewUsername] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState('user');
  const [createSuccess, setCreateSuccess] = useState('');
  const [createError, setCreateError] = useState('');
  const [createLoading, setCreateLoading] = useState(false);

  // Admin: User lists and logs
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [logs, setLogs] = useState<UserLog[]>([]);
  const [activeTab, setActiveTab] = useState<'profile' | 'admin' | 'collector'>('profile');

  // Collector status
  const [collectorStatus, setCollectorStatus] = useState<CollectorStatus | null>(null);
  const [collectorLoading, setCollectorLoading] = useState(false);
  const [collectorError, setCollectorError] = useState('');
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [countdown, setCountdown] = useState<Record<string, number>>({});
  const [collectorLogs, setCollectorLogs] = useState<string[]>([]);
  const [nowMs, setNowMs] = useState(Date.now());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const getAuthToken = () => {
    if (typeof window === 'undefined') return '';
    const match = document.cookie.match(/(^| )auth_token=([^;]+)/);
    return match ? match[2] : '';
  };

  const loadProfile = async () => {
    const token = getAuthToken();
    if (!token) return;

    try {
      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
        if (data.role?.toLowerCase() === 'admin') {
          loadAdminData(token);
        }
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadAdminData = async (token: string) => {
    try {
      // Fetch users
      const usersRes = await fetch(`${API_BASE_URL}/admin/users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (usersRes.ok) {
        setUsers(await usersRes.json());
      }

      // Fetch logs
      const logsRes = await fetch(`${API_BASE_URL}/admin/logs?page_size=30`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (logsRes.ok) {
        setLogs(await logsRes.json());
      }
    } catch (err) {
      console.error('Failed to load admin data:', err);
    }
  };

  const loadCollectorStatus = useCallback(async () => {
    const token = getAuthToken();
    if (!token) return;
    setCollectorLoading(true);
    setCollectorError('');
    try {
      const res = await fetch(`${API_BASE_URL}/admin/collector-status`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: CollectorStatus = await res.json();
      setCollectorStatus(data);
      setLastRefresh(new Date());
      // init countdown
      const cd: Record<string, number> = {};
      for (const rl of data.rate_limited) {
        if (rl.is_active) cd[rl.domain] = rl.remaining_seconds;
      }
      setCountdown(cd);

      // fetch logs
      try {
        const logRes = await fetch(`${API_BASE_URL}/admin/collector-logs?lines=150`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (logRes.ok) {
          const logData = await logRes.json();
          setCollectorLogs(logData.logs || []);
        }
      } catch (e) {
        console.error("Failed to fetch collector logs", e);
      }

    } catch (err: any) {
      setCollectorError(err.message || 'Collector holatini olishda xatolik');
    } finally {
      setCollectorLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, []);

  // Auto-load collector status when tab is opened
  useEffect(() => {
    if (activeTab === 'collector') {
      loadCollectorStatus();
    }
  }, [activeTab, loadCollectorStatus]);

  // Auto-refresh every 3 seconds when on collector tab
  useEffect(() => {
    if (activeTab === 'collector') {
      const id = setInterval(loadCollectorStatus, 3000);
      return () => clearInterval(id);
    }
  }, [activeTab, loadCollectorStatus]);

  // Countdown ticker
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setNowMs(Date.now());
      setCountdown(prev => {
        const next: Record<string, number> = {};
        for (const [domain, sec] of Object.entries(prev)) {
          next[domain] = Math.max(0, sec - 1);
        }
        return next;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError('');
    setPassSuccess('');

    if (newPassword !== confirmPassword) {
      setPassError('Yangi parollar mos kelmadi!');
      return;
    }

    setPassLoading(true);
    const token = getAuthToken();

    try {
      const res = await fetch(`${API_BASE_URL}/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ old_password: oldPassword, new_password: newPassword })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Parolni o\'zgartirishda xatolik!');
      }
      setPassSuccess('Parolingiz muvaffaqiyatli yangilandi!');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPassError(err.message || 'Xatolik yuz berdi.');
    } finally {
      setPassLoading(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    setCreateSuccess('');
    setCreateLoading(true);
    const token = getAuthToken();

    try {
      const res = await fetch(`${API_BASE_URL}/admin/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          username: newUsername,
          password: newUserPassword,
          role: newUserRole
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Foydalanuvchi yaratishda xatolik!');
      }
      setCreateSuccess(`Foydalanuvchi '${data.username}' muvaffaqiyatli yaratildi.`);
      setNewUsername('');
      setNewUserPassword('');
      setNewUserRole('user');
      // Reload lists
      loadAdminData(token);
    } catch (err: any) {
      setCreateError(err.message || 'Xatolik yuz berdi.');
    } finally {
      setCreateLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const isAdmin = profile?.role?.toLowerCase() === 'admin';

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">{copy("Sozlamalar", "Settings", "Настройки")}</h1>
        <p className="text-muted-foreground mt-1">{copy("Profilingizni boshqaring va xavfsizlik sozlamalarini o'rnating.", "Manage your profile and security settings.", "Управляйте профилем и настройками безопасности.")}</p>
      </div>

      {/* Tabs */}
      {isAdmin && (
        <div className="flex border-b border-white/10 space-x-4">
          <button
            onClick={() => setActiveTab('profile')}
            className={`pb-3 font-semibold text-sm transition-all border-b-2 px-1 ${
              activeTab === 'profile'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {copy("Mening hisobim", "My account", "Мой аккаунт")}
          </button>
          <button
            onClick={() => setActiveTab('admin')}
            className={`pb-3 font-semibold text-sm transition-all border-b-2 px-1 ${
              activeTab === 'admin'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {copy("Admin sozlamalari", "Administration", "Администрирование")}
          </button>
          <button
            onClick={() => setActiveTab('collector')}
            className={`pb-3 font-semibold text-sm transition-all border-b-2 px-1 flex items-center gap-1.5 ${
              activeTab === 'collector'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Radio size={13} className={activeTab === 'collector' ? 'text-primary animate-pulse' : ''} />
            Collector holati
          </button>
        </div>
      )}

      {activeTab === 'profile' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* User Profile Card */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
              <UserIcon size={20} />
              {copy("Mening hisobim", "My account", "Мой аккаунт")}
            </h2>
            <div className="glassmorphism-card p-6 rounded-xl space-y-4 border border-white/10 dark:border-white/5 bg-white/50 dark:bg-black/20">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">{copy("Foydalanuvchi nomi", "Username", "Имя пользователя")}</label>
                <div className="px-4 py-2 bg-white/5 dark:bg-black/30 border border-white/10 rounded-lg text-foreground font-medium">
                  {profile?.username}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">{copy("Huquq darajasi (Roli)", "Role", "Роль")}</label>
                <div className="px-4 py-2 bg-white/5 dark:bg-black/30 border border-white/10 rounded-lg text-foreground font-medium capitalize flex items-center gap-2">
                  <Shield size={16} className={isAdmin ? 'text-primary' : 'text-blue-500'} />
                  {profile?.role?.toLowerCase() === 'admin' ? 'Administrator' : 'Foydalanuvchi'}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">{copy("Yaratilgan sana", "Created at", "Дата создания")}</label>
                <div className="px-4 py-2 bg-white/5 dark:bg-black/30 border border-white/10 rounded-lg text-foreground text-sm">
                  {profile?.created_at ? new Date(profile.created_at).toLocaleString('uz-UZ') : ''}
                </div>
              </div>
            </div>
          </div>

          {/* Change Password Card */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
              <Lock size={20} />
              {copy("Parolni o'zgartirish", "Change password", "Изменить пароль")}
            </h2>
            <form onSubmit={handlePasswordChange} className="glassmorphism-card p-6 rounded-xl space-y-4 border border-white/10 dark:border-white/5 bg-white/50 dark:bg-black/20">
              {passSuccess && (
                <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-green-500 text-sm flex items-center gap-2">
                  <Check size={16} />
                  <span>{passSuccess}</span>
                </div>
              )}
              {passError && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-sm flex items-center gap-2">
                  <AlertCircle size={16} />
                  <span>{passError}</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">{copy("Eski parol", "Current password", "Текущий пароль")}</label>
                <input
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="w-full px-4 py-2 bg-white/50 dark:bg-black/30 border border-black/10 dark:border-white/10 rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">{copy("Yangi parol", "New password", "Новый пароль")}</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-2 bg-white/50 dark:bg-black/30 border border-black/10 dark:border-white/10 rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">{copy("Yangi parolni tasdiqlash", "Confirm new password", "Подтвердите новый пароль")}</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-2 bg-white/50 dark:bg-black/30 border border-black/10 dark:border-white/10 rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={passLoading}
                className="w-full px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <Key size={16} />
                {passLoading ? 'Yangilanmoqda...' : 'Parolni yangilash'}
              </button>
            </form>
          </div>
        </div>
      ) : activeTab === 'collector' ? (
        /* ============================================================
           COLLECTOR STATUS TAB
           ============================================================ */
        <div className="space-y-6">
          {/* Header row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10 border border-primary/20">
                <Activity size={18} className="text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">{copy("Collector real-time holati", "Collector status", "Статус сборщика")}</h2>
                <p className="text-xs text-muted-foreground">
                  {lastRefresh ? `Oxirgi yangilanish: ${lastRefresh.toLocaleTimeString('uz-UZ')}` : 'Yuklanmoqda...'}
                </p>
              </div>
            </div>
            <button
              onClick={loadCollectorStatus}
              disabled={collectorLoading}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/10 text-sm font-medium transition-colors text-foreground disabled:opacity-50"
            >
              <RefreshCw size={13} className={collectorLoading ? 'animate-spin' : ''} />
              {copy("Yangilash", "Refresh", "Обновить")}
            </button>
          </div>

          {collectorError && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-2">
              <AlertCircle size={15} />
              {collectorError}
            </div>
          )}

          {collectorLoading && !collectorStatus && (
            <div className="flex items-center justify-center py-16">
              <div className="text-center space-y-3">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-sm text-muted-foreground">{copy("Collector holati yuklanmoqda...", "Loading collector status…", "Загрузка статуса сборщика…")}</p>
              </div>
            </div>
          )}

          {collectorStatus && (
            <>
              {/* ─── Bloklangan API domenlar (Table) ─── */}
              <div className="space-y-4 col-span-full">
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <Activity size={20} className="text-red-400" />
                  Bloklangan API domenlar (Rate-Limited)
                </h3>
                {collectorStatus.rate_limited.length === 0 ? (
                  <div className="glassmorphism-card p-6 rounded-xl border flex flex-col items-center justify-center text-center">
                    <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center mb-3">
                      <CheckCircle2 size={24} className="text-green-400" />
                    </div>
                    <h3 className="text-lg font-bold text-foreground">{copy("Hech qanday API bloklanmagan", "No blocked sources recorded", "Заблокированных источников нет")}</h3>
                    <p className="text-sm text-muted-foreground mt-1">{copy("Barcha manbalar erkin ishlayapti.", "The last check recorded no rate limits.", "При последней проверке ограничений не обнаружено.")}</p>
                  </div>
                ) : (
                  <div className="glassmorphism-card rounded-xl border overflow-hidden">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                      <thead className="bg-black/40 text-muted-foreground border-b border-white/10">
                        <tr>
                          <th className="px-4 py-3 font-medium">{copy("Manba (Domain / URL)", "Source (domain / URL)", "Источник (домен / URL)")}</th>
                          <th className="px-4 py-3 font-medium">{copy("Holat", "Status", "Статус")}</th>
                          <th className="px-4 py-3 font-medium w-64">{copy("Qolgan vaqt", "Time remaining", "Оставшееся время")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {collectorStatus.rate_limited.map(rl => {
                          const remaining = countdown[rl.domain] ?? rl.remaining_seconds;
                          const pct = rl.is_active ? Math.min(100, (remaining / 3600) * 100) : 0;
                          return (
                            <tr key={rl.domain} className="bg-black/20 hover:bg-white/5 transition-colors">
                              <td className="px-4 py-3">
                                <div className="font-semibold text-foreground flex items-center gap-2">
                                  {rl.is_active ? <XCircle size={14} className="text-red-400" /> : <CheckCircle2 size={14} className="text-green-400" />}
                                  {rl.domain}
                                </div>
                                <div className="text-xs text-muted-foreground mt-1 truncate max-w-sm" title={rl.url || rl.label}>
                                  {rl.url || rl.label}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                {rl.is_active ? (
                                  <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-red-500/20 text-red-400 border border-red-500/20">
                                    <Clock size={12} className="mr-1" /> Bloklangan (500/429)
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-green-500/20 text-green-400 border border-green-500/20">
                                    <CheckCircle2 size={12} className="mr-1" /> Faol
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                {rl.is_active ? (
                                  <div className="space-y-2 max-w-[200px]">
                                    <div className="flex justify-between text-xs">
                                      <span className="text-muted-foreground">{copy("Ochilishiga qoldi:", "Available in:", "Доступен через:")}</span>
                                      <span className="text-red-400 font-mono font-semibold">{formatDuration(remaining)}</span>
                                    </div>
                                    <div className="h-2 rounded-full bg-black/40 overflow-hidden ring-1 ring-white/5">
                                      <div
                                        className="h-full rounded-full bg-red-500/80 transition-all duration-1000"
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground text-xs italic">-</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* ─── Jonli Loglar (Terminal) ─── */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Activity size={15} className="text-primary" />
                  Collector Jonli Loglari
                </h3>
                <div className="glassmorphism-card rounded-xl border border-white/10 bg-black/80 font-mono text-[11px] sm:text-xs overflow-hidden h-[500px] flex flex-col relative">
                  <div className="flex-1 overflow-y-auto p-4 flex flex-col-reverse">
                    <div className="space-y-1">
                      {collectorLogs.length === 0 ? (
                        <div className="text-muted-foreground italic">{copy("Hozircha loglar yo'q...", "No logs yet.", "Журнал пока пуст.")}</div>
                      ) : (
                        collectorLogs.map((log, i) => {
                          const isError = log.toLowerCase().includes('error');
                          const isWarn = log.toLowerCase().includes('warn') || log.toLowerCase().includes('429');
                          const color = isError ? 'text-red-400' : isWarn ? 'text-yellow-400' : 'text-green-400/90';
                          return (
                            <div key={i} className={`whitespace-pre-wrap break-all ${color}`}>
                              {log.trim()}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                  <div className="absolute top-0 right-0 p-2 pointer-events-none">
                    <span className="flex items-center gap-1.5 text-[10px] text-green-400 bg-green-500/10 px-2 py-0.5 rounded-full border border-green-500/20 shadow-sm backdrop-blur-md uppercase tracking-wider font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" /> Live
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Create User Form */}
            <div className="lg:col-span-1 space-y-4">
              <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
                <Plus size={20} />
                {copy("Yangi foydalanuvchi yaratish", "Create a user", "Создать пользователя")}
              </h2>
              <form onSubmit={handleCreateUser} className="glassmorphism-card p-6 rounded-xl space-y-4 border border-white/10 dark:border-white/5 bg-white/50 dark:bg-black/20">
                {createSuccess && (
                  <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-green-500 text-sm flex items-center gap-2">
                    <Check size={16} />
                    <span>{createSuccess}</span>
                  </div>
                )}
                {createError && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-sm flex items-center gap-2">
                    <AlertCircle size={16} />
                    <span>{createError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">{copy("Login (Username)", "Username", "Имя пользователя")}</label>
                  <input
                    type="text"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    className="w-full px-4 py-2 bg-white/50 dark:bg-black/30 border border-black/10 dark:border-white/10 rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">{copy("Parol", "Password", "Пароль")}</label>
                  <input
                    type="password"
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    className="w-full px-4 py-2 bg-white/50 dark:bg-black/30 border border-black/10 dark:border-white/10 rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">{copy("Roli", "Role", "Роль")}</label>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value)}
                    className="w-full px-4 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-foreground rounded-lg focus:outline-none cursor-pointer"
                  >
                    <option value="user" className="bg-white dark:bg-zinc-900 text-foreground">{copy("Foydalanuvchi (User)", "User", "Пользователь")}</option>
                    <option value="admin" className="bg-white dark:bg-zinc-900 text-foreground">{copy("Administrator (Admin)", "Administrator", "Администратор")}</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={createLoading}
                  className="w-full px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <Users size={16} />
                  {createLoading ? 'Yaratilmoqda...' : 'Foydalanuvchini qo\'shish'}
                </button>
              </form>
            </div>

            {/* Users List */}
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
                <Users size={20} />
                Foydalanuvchilar ro'yxati ({users.length} ta)
              </h2>
              <div className="glassmorphism-card p-6 rounded-xl border border-white/10 dark:border-white/5 bg-white/50 dark:bg-black/20 max-h-[600px] overflow-y-auto">
                <div className="overflow-x-auto w-full">
                  <table className="w-full text-left text-sm text-foreground">
                    <thead className="text-xs uppercase border-b border-white/10 text-muted-foreground font-bold">
                      <tr>
                        <th className="pb-3">ID</th>
                        <th className="pb-3">{copy("Username", "Username", "Имя пользователя")}</th>
                        <th className="pb-3">{copy("Roli", "Role", "Роль")}</th>
                        <th className="pb-3">{copy("Holati", "Status", "Статус")}</th>
                        <th className="pb-3">{copy("Yaratilgan sana", "Created at", "Дата создания")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {users.map((u) => (
                        <tr key={u.id} className="hover:bg-white/5 transition-colors">
                          <td className="py-3 font-medium text-muted-foreground">{u.id}</td>
                          <td className="py-3 font-semibold">{u.username}</td>
                          <td className="py-3 capitalize">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              u.role?.toLowerCase() === 'admin' ? 'bg-primary/20 text-primary' : 'bg-blue-500/20 text-blue-400'
                            }`}>
                              {u.role}
                            </span>
                          </td>
                          <td className="py-3">
                            <span className="flex items-center gap-1.5 text-xs text-green-500 font-semibold">
                              <span className="w-2.5 h-2.5 rounded-full bg-green-500"></span>
                              Faol
                            </span>
                          </td>
                          <td className="py-3 text-muted-foreground text-xs">
                            {new Date(u.created_at).toLocaleDateString('uz-UZ')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Activity Logs */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
              <List size={20} />
              {copy("Tizim faollik loglari (Oxirgi 30 ta)", "Activity log (latest 30)", "Журнал действий (последние 30)")}
            </h2>
            <div className="glassmorphism-card p-6 rounded-xl border border-white/10 dark:border-white/5 bg-white/50 dark:bg-black/20">
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left text-sm text-foreground">
                  <thead className="text-xs uppercase border-b border-white/10 text-muted-foreground font-bold">
                    <tr>
                      <th className="pb-3">{copy("Foydalanuvchi", "User", "Пользователь")}</th>
                      <th className="pb-3">{copy("Harakat", "Action", "Действие")}</th>
                      <th className="pb-3">{copy("IP Manzili", "IP address", "IP-адрес")}</th>
                      <th className="pb-3">{copy("Browser / Agent", "Browser / agent", "Браузер / агент")}</th>
                      <th className="pb-3">{copy("Sana &amp; Vaqt", "Date and time", "Дата и время")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-white/5 transition-colors">
                        <td className="py-3 font-bold text-primary">{log.username}</td>
                        <td className="py-3 font-medium text-sm">{log.action}</td>
                        <td className="py-3 text-muted-foreground text-xs font-mono">{log.ip_address || 'Nomalum'}</td>
                        <td className="py-3 text-muted-foreground text-xs max-w-xs truncate" title={log.user_agent || ''}>
                          {log.user_agent || 'Nomalum'}
                        </td>
                        <td className="py-3 text-muted-foreground text-xs">
                          {new Date(log.timestamp).toLocaleString('uz-UZ')}
                        </td>
                      </tr>
                    ))}
                    {logs.length === 0 && (
                      <tr>
                        <td colSpan={5} className="text-center py-6 text-muted-foreground text-sm">
                          Hech qanday log topilmadi.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
