"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useLayoutEffect } from "react"

const pages = [
  ["/", "Estadio"],
  ["/mi-porfolio", "Mi porfolio"],
  ["/votacion", "Votación"],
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

export function LoginLink() {
  const current = usePathname()
  if (current === "/acceso") return null
  const href = pages.some(([url]) => url === current && url !== "/")
    ? "/acceso?volver=" + encodeURIComponent(current)
    : "/acceso"
  return (
    <Link className="primary" href={href}>
      Iniciar sesión
    </Link>
  )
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
