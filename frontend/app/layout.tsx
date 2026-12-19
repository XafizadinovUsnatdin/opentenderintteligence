import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { LanguageProvider } from '@/lib/language-context'
import './globals.css'

export const metadata: Metadata = {
  title: 'XaridScan',
  description: 'Xaridlar reyestri va xavf tahlili',
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

const initializeTheme = "try{document.documentElement.classList.toggle('dark',localStorage.getItem('theme')!=='light')}catch{}";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="uz" className="dark" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: initializeTheme }} /></head>
      <body className="antialiased [font-family:system-ui,sans-serif]">
        <LanguageProvider>{children}</LanguageProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
