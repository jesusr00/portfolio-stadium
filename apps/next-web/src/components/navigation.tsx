"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useLayoutEffect } from "react"

const pages = [
  ["/", "Estadio"],
  ["/my-portfolio", "Mi porfolio"],
  ["/vote", "Votación"],
  ["/feedback", "Dar feedback"],
]

export function ScrollToTop() {
  const pathname = usePathname()
  useLayoutEffect(() => {
    if (!window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" })
    }
  }, [pathname])
  return null
}

export function Navigation() {
  const current = usePathname()
  return (
    <nav aria-label="Navegación principal">
      {pages.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          aria-current={current === href ? "page" : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
