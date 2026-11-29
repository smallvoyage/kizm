import type { Metadata, Viewport } from "next"
import { Inter, LINE_Seed_JP } from "next/font/google"

import "./globals.css"

const latinFont = Inter({
  variable: "--font-latin",
  weight: "variable",
  subsets: ["latin"],
  display: "swap",
})

const japaneseFont = LINE_Seed_JP({
  variable: "--font-japanese",
  weight: ["400", "700"],
  subsets: ["latin"],
  preload: false,
  display: "swap",
  adjustFontFallback: false,
})

export const metadata: Metadata = {
  applicationName: "KIZM",
  title: "KIZM",
  description: "身体組成と栄養を確認する個人用フィットネスダッシュボードです。",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "KIZM",
  },
  formatDetection: {
    telephone: false,
  },
}

export const viewport: Viewport = {
  // iOSのmeta theme-colorはoklchを解釈しないことがあるため、--color-paperと同じ色をhexで指定する。
  themeColor: "#f2f6fb",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="ja"
      className={`${latinFont.variable} ${japaneseFont.variable}`}
    >
      <body>{children}</body>
    </html>
  )
}
