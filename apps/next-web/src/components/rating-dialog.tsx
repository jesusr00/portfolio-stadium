"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { Icon } from "./icon"

type RatingDialogProps = {
  name: string
  savedStars: number
  pending: boolean
  error: string
  onSubmit: (value: number | "remove") => void
  onClose: () => void
}

export function RatingDialog({
  name,
  savedStars,
  pending,
  error,
  onSubmit,
  onClose,
}: RatingDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [selected, setSelected] = useState(savedStars)
  const [removing, setRemoving] = useState(false)

  useLayoutEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="vote-dialog"
      aria-labelledby="vote-title"
      onCancel={(event) => {
        if (pending) event.preventDefault()
        else onClose()
      }}
    >
      <h2 id="vote-title">Votar por {name}</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (selected && !pending) {
            setRemoving(false)
            onSubmit(selected)
          }
        }}
      >
        <fieldset disabled={pending}>
          <legend>
            Tu puntuación{" "}
            <span aria-hidden="true">{selected ? selected + " / 5" : ""}</span>
          </legend>
          <div className="star-picker">
            {[1, 2, 3, 4, 5].map((value) => (
              <label
                key={value}
                className="star-choice"
                data-filled={value <= selected}
              >
                <input
                  type="radio"
                  name="stars"
                  value={value}
                  aria-label={value === 1 ? "1 estrella" : value + " estrellas"}
                  checked={selected === value}
                  onChange={() => setSelected(value)}
                />
                <Icon name="star" />
              </label>
            ))}
          </div>
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <div className="vote-actions">
          {savedStars > 0 && (
            <button
              type="button"
              className="remove-rating"
              disabled={pending}
              onClick={() => {
                setRemoving(true)
                onSubmit("remove")
              }}
            >
              {pending && removing ? "Quitando…" : "Quitar voto"}
            </button>
          )}
          <button
            className="primary"
            type="submit"
            disabled={!selected || pending}
          >
            {pending && !removing ? "Guardando…" : "Guardar voto"}
          </button>
        </div>
      </form>
      <button
        type="button"
        className="dismiss"
        aria-label="Cerrar votación"
        disabled={pending}
        onClick={onClose}
      >
        <Icon name="close" />
      </button>
    </dialog>
  )
}
