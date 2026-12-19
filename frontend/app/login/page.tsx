'use client';

import { useLanguage } from '@/lib/language-context';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { LanguageSwitcher } from '@/components/dashboard/LanguageSwitcher';
import { API_BASE_URL } from '@/lib/api';

export default function LoginPage() {
  const { copy } = useLanguage();
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || copy('Login yoki parol xato.', 'Incorrect username or password.', 'Неверное имя пользователя или пароль.'));
      }

      // Set auth cookie
      document.cookie = `auth_token=${data.access_token}; path=/; max-age=86400`;
      localStorage.setItem('user_role', data.role);
      localStorage.setItem('username', data.username);

      router.push('/dashboard');
      router.refresh();
    } catch (err: any) {
      setError(err.message || copy('Login yoki parol xato.', 'Incorrect username or password.', 'Неверное имя пользователя или пароль.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-20 w-72 h-72 bg-primary/5 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 left-20 w-72 h-72 bg-primary/3 rounded-full blur-3xl animate-pulse animation-delay-2000"></div>
      </div>

      {/* Login Card */}
      <div className="w-full max-w-md relative z-10">
        <div className="mb-4 flex justify-end"><LanguageSwitcher /></div>
        <div className="glassmorphism p-8 rounded-2xl border border-white/10 dark:border-white/5 bg-white/50 dark:bg-black/50 backdrop-blur-xl">
          {/* Header */}
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold gradient-text mb-2">XaridScan</h1>
            <p className="text-muted-foreground">{copy("Xaridlar tizimiga kirish", "Sign in to procurement monitoring", "Вход в систему мониторинга закупок")}</p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-sm text-center">
              {error}
            </div>
          )}

          {/* Form */}
          <form className="space-y-5" onSubmit={handleSignIn}>
            {/* Username */}
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-foreground mb-2">
                {copy("Foydalanuvchi nomi", "Username", "Имя пользователя")}
              </label>
              <input
                type="text"
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={copy("Login kiriting...", "Enter your username", "Введите имя пользователя")}
                className="w-full px-4 py-2.5 bg-white/50 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                required
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-foreground mb-2">
                {copy("Parol", "Password", "Пароль")}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-2.5 bg-white/50 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all pr-12"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                  aria-label={showPassword ? copy('Parolni yashirish', 'Hide password', 'Скрыть пароль') : copy('Parolni ko‘rsatish', 'Show password', 'Показать пароль')}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Remember & Forgot */}
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-muted-foreground hover:text-foreground cursor-pointer transition-colors">
                <input type="checkbox" className="rounded border-black/20 dark:border-white/20 text-primary focus:ring-primary w-4 h-4 cursor-pointer" />
                {copy("Eslab qolish", "Remember me", "Запомнить меня")}
              </label>
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 mt-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium rounded-lg transition-all duration-200 hover:shadow-lg hover:shadow-primary/20 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isLoading ? copy('Kirilmoqda…', 'Signing in…', 'Вход…') : copy('Kirish', 'Sign in', 'Войти')}
            </button>
          </form>

        </div>

        {/* Footer Info */}
        <p className="text-center text-xs text-muted-foreground mt-6">
          {copy("Kompaniya ichki tizimi. Barcha huquqlar himoyalangan.", "Internal procurement system", "Внутренняя система закупок")}
        </p>
      </div>
    </div>
  );
}
