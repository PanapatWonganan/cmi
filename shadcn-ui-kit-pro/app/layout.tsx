import type { Metadata } from "next"
import { Noto_Sans_Thai } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"

// Same face and theme tokens as VENDR so blocks show how they would look there.
const sans = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  variable: "--font-sans",
})

export const metadata: Metadata = {
  title: "Shadcn UI Kit Pro · VENDR theme",
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th" suppressHydrationWarning className={`antialiased ${sans.variable}`}>
      <body>
        <ThemeProvider>
          <TooltipProvider>
            {children}
            <Toaster position="top-center" richColors closeButton />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
