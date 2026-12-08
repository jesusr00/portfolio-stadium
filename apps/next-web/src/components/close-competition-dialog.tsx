"use client"

import { useRef } from "react"
import { finishCompetition } from "@/app/admin-actions"

export function CloseCompetitionDialog() {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button className="secondary" onClick={() => dialog.current?.showModal()}>
        Cerrar competencia
      </button>
      <dialog
        className="league-panel close-dialog"
        ref={dialog}
        aria-labelledby="close-title"
      >
        <h2 id="close-title">¿Cerrar la competencia?</h2>
        <p>
          La clasificación será definitiva. Se cerrarán la inscripción, los
          votos y los comentarios.
        </p>
        <div className="panel-actions">
          <button
            className="secondary"
            autoFocus
            onClick={() => dialog.current?.close()}
          >
            Volver
          </button>
          <form action={finishCompetition}>
            <button className="primary" name="confirmed" value="yes">
              Confirmar cierre
            </button>
          </form>
        </div>
      </dialog>
    </>
  )
}
