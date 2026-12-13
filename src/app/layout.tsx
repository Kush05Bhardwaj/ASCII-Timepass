import "./globals.css"
import type { Metadata } from "next"
import { Jost, JetBrains_Mono } from "next/font/google"

const jost = Jost({ subsets: ["latin"], weight: ["200", "300", "400", "500", "600"], variable: "--font-jost" })
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono" })

export const metadata: Metadata = {
  title: "ASCII-Timepass | Interactive ASCII Art Gallery",
  description: "A collection of interactive ASCII art experiments and shaders",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${jost.variable} ${jetbrainsMono.variable} font-display antialiased`}>{children}</body>
    </html>
  )
}