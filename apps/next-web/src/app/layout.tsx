import type { Metadata } from "next"
import type { ReactNode } from "react"

import "@workspace/ui/globals.css"

export const metadata: Metadata = {
  title: "Portfolio Stadium",
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="font-sans antialiased">{children}</body>
    </html>
  )
}
