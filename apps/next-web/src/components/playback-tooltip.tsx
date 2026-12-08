import type { ReactNode } from "react"

export function PlaybackTooltip({
  id,
  label,
  children,
}: {
  id: string
  label: string
  children: ReactNode
}) {
  return (
    <span className="playback-control">
      {children}
      <span
        className="playback-tooltip"
        role="tooltip"
        id={id}
        suppressHydrationWarning
      >
        {label}
      </span>
    </span>
  )
}
