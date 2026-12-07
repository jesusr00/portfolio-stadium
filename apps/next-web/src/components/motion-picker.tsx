"use client"

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import type { CompanionControls } from "./companion-scene"
import styles from "./portfolio-companion.module.css"

export function MotionPicker({
  name,
  controls,
}: {
  name: string
  controls: CompanionControls | null
}) {
  const id = useId()
  const picker = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const focusLast = useRef(false)
  const expanded = open && !!controls

  useEffect(() => {
    if (!expanded) return
    const buttons = menu.current?.querySelectorAll("button")
    buttons?.[focusLast.current ? buttons.length - 1 : 0]?.focus({
      preventScroll: true,
    })
    function outside(event: PointerEvent) {
      if (!picker.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [expanded])

  function close() {
    setOpen(false)
    trigger.current?.focus({ preventScroll: true })
  }

  function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
    const buttons = Array.from(menu.current?.querySelectorAll("button") ?? [])
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const n = buttons.length
    const next: Record<string, number> = {
      Home: 0,
      End: n - 1,
      ArrowDown: (index + 1) % n,
      ArrowUp: (index + n - 1) % n,
    }
    if (event.key === "Escape") close()
    else if (event.key in next) buttons[next[event.key]]?.focus()
    else return
    event.preventDefault()
  }

  return (
    <div
      ref={picker}
      className={styles.picker}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <button
        type="button"
        ref={trigger}
        className={styles.motionPicker}
        aria-label={`Ver movimientos de ${name}`}
        aria-haspopup="menu"
        aria-expanded={expanded}
        aria-controls={expanded ? id : undefined}
        disabled={!controls}
        onClick={() => {
          focusLast.current = false
          setOpen(!expanded)
        }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
          event.preventDefault()
          focusLast.current = event.key === "ArrowUp"
          setOpen(true)
        }}
      >
        Ver movimientos
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
      {expanded && (
        <div
          ref={menu}
          role="menu"
          id={id}
          aria-label={`Movimientos de ${name}`}
          className={styles.motionMenu}
          onKeyDown={moveFocus}
        >
          {controls.motions.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="menuitem"
              tabIndex={-1}
              onClick={() => {
                controls.perform(value)
                close()
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
