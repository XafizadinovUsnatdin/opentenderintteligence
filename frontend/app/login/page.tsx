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
  const [confirmation, setConfirmation] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const registerLabel = copy('Ro‘yxatdan o‘tish', 'Create account', 'Зарегистрироваться');
  const loginLabel = copy('Kirish', 'Sign in', 'Войти');
  const submitLabel = isRegistering ? registerLabel : loginLabel;
  const loadingLabel = isRegistering
    ? copy('Hisob ochilmoqda…', 'Creating account…', 'Создание аккаунта…')
    : copy('Kirilmoqda…', 'Signing in…', 'Вход…');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const normalizedUsername = username.trim();
    if (isRegistering && !/^[a-zA-Z0-9_.-]{3,32}$/.test(normalizedUsername)) {
      setError(copy('Login 3–32 ta lotin harfi, raqam yoki . _ - belgisidan iborat bo‘lishi kerak.', 'Use 3–32 letters, digits or . _ - characters.', 'Используйте 3–32 латинских буквы, цифры или символы . _ -'));
      return;
    }
    if (isRegistering && password !== confirmation) {
      setError(copy('Parollar mos kelmadi.', 'Passwords do not match.', 'Пароли не совпадают.'));
      return;
    }
    if (isRegistering && new TextEncoder().encode(password).length > 72) {
      setError(copy('Parol 72 baytdan oshmasligi kerak.', 'Password must be at most 72 bytes.', 'Пароль должен занимать не более 72 байт.'));
      return;
    }
    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/${isRegistering ? 'register' : 'login'}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username: normalizedUsername, password })
      });

      const data = await res.json();

      if (!res.ok) {
        const registrationErrors: Record<string, string> = {
          username_taken: copy('Bu foydalanuvchi nomi band.', 'This username is already taken.', 'Это имя пользователя уже занято.'),
          invalid_username: copy('Login 3–32 ta harf, raqam yoki . _ - belgisidan iborat bo‘lishi kerak.', 'Use 3–32 letters, digits or . _ - characters.', 'Используйте 3–32 латинских буквы, цифры или символы . _ -'),
          invalid_password: copy('Parol kamida 15 ta belgidan va ko‘pi bilan 72 baytdan iborat bo‘lishi kerak.', 'Use at least 15 characters and at most 72 bytes.', 'Пароль должен содержать не менее 15 символов и не более 72 байт.'),
        };
        throw new Error(isRegistering
          ? registrationErrors[data.detail] || copy('Hisob ochilmadi. Qayta urinib ko‘ring.', 'Could not create the account. Try again.', 'Не удалось создать аккаунт. Повторите попытку.')
          : copy('Login yoki parol xato.', 'Incorrect username or password.', 'Неверное имя пользователя или пароль.'));
      }

      const secure = window.location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `auth_token=${data.access_token}; path=/; max-age=86400; SameSite=Lax${secure}`;
      localStorage.setItem('user_role', data.role);
      localStorage.setItem('username', data.username);

      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error && err.name === 'Error'
        ? err.message
        : copy('Server bilan bog‘lanib bo‘lmadi.', 'Could not reach the server.', 'Не удалось подключиться к серверу.'));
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
            <p className="text-muted-foreground">{isRegistering
              ? copy('Yangi hisob ochish', 'Create your account', 'Создайте аккаунт')
              : copy('Xaridlar tizimiga kirish', 'Sign in to procurement monitoring', 'Вход в систему мониторинга закупок')}</p>
          </div>

          {error && (
            <div role="alert" className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-sm text-center">
              {error}
            </div>
          )}

          {/* Form */}
          <form className="space-y-5" onSubmit={handleSubmit}>
            {/* Username */}
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-foreground mb-2">
                {copy("Foydalanuvchi nomi", "Username", "Имя пользователя")}
              </label>
              <input
                type="text"
                id="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={isRegistering ? 32 : undefined}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={copy("Login kiriting...", "Enter your username", "Введите имя пользователя")}
                className="w-full px-4 py-2.5 bg-white/50 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                required
              />
              {isRegistering && <p className="mt-1 text-xs text-muted-foreground">
                {copy('3–32 ta lotin harfi, raqam yoki . _ - belgisi.', '3–32 letters, digits or . _ - characters.', '3–32 латинских буквы, цифры или символы . _ -')}
              </p>}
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
                  autoComplete={isRegistering ? 'new-password' : 'current-password'}
                  minLength={isRegistering ? 15 : undefined}
                  maxLength={isRegistering ? 72 : undefined}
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
              {isRegistering && <p className="mt-1 text-xs text-muted-foreground">
                {copy('Kamida 15 ta belgi.', 'At least 15 characters.', 'Не менее 15 символов.')}
              </p>}
            </div>

            {isRegistering ? <div>
              <label htmlFor="password-confirmation" className="mb-2 block text-sm font-medium">
                {copy('Parolni tasdiqlang', 'Confirm password', 'Подтвердите пароль')}
              </label>
              <input id="password-confirmation" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required
                value={confirmation} onChange={event => setConfirmation(event.target.value)}
                className="w-full rounded-lg border border-input bg-background px-4 py-2.5 focus-visible:outline-2 focus-visible:outline-ring" />
            </div> : <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-muted-foreground hover:text-foreground cursor-pointer transition-colors">
                <input type="checkbox" className="rounded border-black/20 dark:border-white/20 text-primary focus:ring-primary w-4 h-4 cursor-pointer" />
                {copy("Eslab qolish", "Remember me", "Запомнить меня")}
              </label>
            </div>}

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 mt-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium rounded-lg transition-all duration-200 hover:shadow-lg hover:shadow-primary/20 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isLoading ? loadingLabel : submitLabel}
            </button>
          </form>

          <div className="mt-5 flex flex-wrap justify-center gap-2 text-sm">
            <span className="text-muted-foreground">
              {isRegistering ? copy('Hisobingiz bormi?', 'Already have an account?', 'Уже есть аккаунт?') : copy('Hisobingiz yo‘qmi?', 'New to XaridScan?', 'Нет аккаунта?')}
            </span>
            <button type="button" disabled={isLoading}
              onClick={() => { setIsRegistering(!isRegistering); setError(''); setPassword(''); setConfirmation(''); }}
              className="font-semibold text-primary underline-offset-4 hover:underline disabled:opacity-50">
              {isRegistering ? loginLabel : registerLabel}
            </button>
          </div>
        </div>

        {/* Footer Info */}
        <p className="text-center text-xs text-muted-foreground mt-6">
          {copy('Ochiq davlat xaridlari tahlili', 'Open public procurement analytics', 'Аналитика открытых госзакупок')}
        </p>
      </div>
    </div>
  );
}
