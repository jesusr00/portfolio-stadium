import type { MouseEvent } from "react"

// Calls `open` when a link is followed with a primary or middle click.
export function linkOpenHandlers(open: () => void) {
  return {
    onClick: open,
    onAuxClick: (event: MouseEvent) => {
      if (event.button === 1) open()
    },
  }
}
