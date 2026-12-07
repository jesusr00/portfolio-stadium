"use client"

import { Popover } from "@base-ui/react/popover"

export function PortfolioNewsBadge({
  owner,
  body,
}: {
  owner: string
  body: string
}) {
  return (
    <Popover.Root>
      <Popover.Trigger
        className="news-badge"
        openOnHover
        aria-label={`Ver las novedades de ${owner}`}
      >
        Novedades
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" sideOffset={8} collisionPadding={12}>
          <Popover.Popup className="news-popup">
            <Popover.Arrow className="news-popup-arrow" />
            <Popover.Title className="news-popup-title">
              Novedades de {owner}
            </Popover.Title>
            <Popover.Description className="news-popup-body">
              {body}
            </Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
