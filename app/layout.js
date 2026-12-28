import { Inter, Poppins } from 'next/font/google'
import './globals.css'
import Navigation from '@/components/Navigation/Navigation'
import Footer from '@/components/Footer/Footer'
import BackToTop from '@/components/BackToTop/BackToTop'  // 🆕

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
})

const poppins = Poppins({
  weight: ['400', '600', '700'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-poppins',
})

export const metadata = {
  metadataBase: new URL('https://zo-rojo.vercel.app'),
  title: {
    default: 'Portfolio Zo Rojo — WEBMASTER & TECH Architect',
    template: '%s | Portfolio Zo Rojo',
  },
  description:
    "Portfolio de Zo Rojo, WEBMASTER & TECH Architect à Madagascar. "
    + "Développement web, IA, automatisation, bases de données.",
}

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={`${inter.variable} ${poppins.variable}`}>
      <body className={inter.className}>
        <Navigation />
        <main>{children}</main>
        <BackToTop />   {/* 🆕 global, sur toutes les pages */}
        <Footer />
      </body>
    </html>
  )
}
