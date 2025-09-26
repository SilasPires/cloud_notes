import HeaderClient from '@/components/HeaderClient'
import { Empresa } from '@/components/Variables'
import type { Metadata } from 'next'
import { Geist_Mono, Poppins } from 'next/font/google'
import Image from 'next/image'
import NameGate from '../components/NameGate'
import './globals.css'

const poppins = Poppins({
  variable: '--font-geist-sans',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: Empresa(),
  description: `Aplicação desenvolvida exclusivamente para: ${Empresa()}.`,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`${poppins.variable} ${geistMono.variable} antialiased`}>
        <div className="min-h-screen flex flex-col bg-gradient-to-br from-purple-50 via-white to-blue-50 dark:from-gray-900 dark:via-black dark:to-gray-900">
          <header className="sticky top-0 z-50 backdrop-blur-md bg-white/60 dark:bg-black/50 border-b border-gray-200 dark:border-gray-800">
            <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Image
                  src="/logo.png"
                  alt="Pêndulo & Co."
                  width={36}
                  height={36}
                />
                <span className="font-semibold text-lg">{Empresa()}</span>
              </div>
              <HeaderClient />
            </div>
          </header>

          <main className="flex-1 min-h-0 px-6 overflow-y-auto pb-20">
            <NameGate>{children}</NameGate>
          </main>

          <footer className="sticky bottom-0 border-t backdrop-blur-md border-gray-200 dark:border-gray-800 bg-white/40 dark:bg-black/40">
            <div className="max-w-6xl mx-auto px-6 py-4 text-center text-sm text-gray-600 dark:text-gray-400">
              © {new Date().getFullYear()} Pêndulo & Co. Todos os direitos
              reservados.
            </div>
          </footer>
        </div>
      </body>
    </html>
  )
}
