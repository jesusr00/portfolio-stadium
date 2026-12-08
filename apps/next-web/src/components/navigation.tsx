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
const organizerPage = ["/admin", "Admin"]

export function ScrollToTop() {
  const pathname = usePathname()
  useLayoutEffect(() => {
    if (!window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" })
    }
  }, [pathname])
  return null
}

export function Navigation({ organizer }: { organizer: boolean }) {
  const current = usePathname()
  const links = organizer ? [...pages, organizerPage] : pages
  return (
    <nav aria-label="Navegación principal">
      {links.map(([href, label]) => (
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
