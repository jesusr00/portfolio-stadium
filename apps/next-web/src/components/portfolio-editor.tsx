"use client"

import { ExpandablePreview } from "./expandable-preview"
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react"
import { savePortfolio } from "@/app/actions"

type Portfolio = { url: string; hasPreview: boolean; previewVersion: string }

export function PortfolioEditor({
  trainer,
  entry,
  closed,
  saved,
}: {
  trainer: { id: string; name: string }
  entry: Portfolio | null
  closed: boolean
  saved: boolean
}) {
  const [serverError, submit, pending] = useActionState(savePortfolio, null)
  const [dismissed, setDismissed] = useState<typeof serverError>(null)
  const error = serverError === dismissed ? null : serverError
  const [fileError, setFileError] = useState("")
  const [draftPreview, setDraftPreview] = useState<string | null>(null)
  useEffect(
    () => () => {
      if (draftPreview) URL.revokeObjectURL(draftPreview)
    },
    [draftPreview]
  )
  const [dirty, setDirty] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (error)
      form.current?.querySelector<HTMLElement>("#" + error.field)?.focus()
  }, [error])
  const previewError =
    fileError || (error?.field === "preview" && error.message)
  return (
    <section className="league-panel">
      <p className="kicker">PARTICIPANTE · {trainer.name}</p>
      <h2>
        {closed
          ? "Mi inscripción"
          : entry
            ? "Editar mi porfolio"
            : "Inscribir mi porfolio"}
      </h2>
      <form
        ref={form}
        className="editor"
        action={submit}
        onChange={(event) => {
          setDirty(true)
          if (
            event.target instanceof HTMLInputElement &&
            error?.field === event.target.name
          )
            setDismissed(error)
        }}
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          startTransition(() => submit(data))
        }}
      >
        {closed ? (
          <p>
            {entry
              ? "La inscripción ha cerrado."
              : "La inscripción cerró sin un porfolio registrado."}
          </p>
        ) : (
          <>
            <label htmlFor="url">URL de tu porfolio</label>
            <input
              id="url"
              name="url"
              type="url"
              autoComplete="url"
              readOnly={pending}
              required
              maxLength={2048}
              defaultValue={entry?.url}
              placeholder="https://mi-porfolio.com"
              aria-invalid={error?.field === "url" || undefined}
              aria-describedby={
                error?.field === "url" ? "url-error" : undefined
              }
            />
            {error?.field === "url" && (
              <p role="alert" id="url-error">
                {error.message}
              </p>
            )}
            <label htmlFor="preview">Captura del porfolio (opcional)</label>
            <input
              id="preview"
              name="preview"
              type="file"
              disabled={pending}
              accept="image/jpeg,image/png,image/webp"
              aria-invalid={Boolean(previewError) || undefined}
              aria-describedby={
                previewError ? "preview-hint preview-error" : "preview-hint"
              }
              onChange={(event) => {
                const input = event.currentTarget
                const file = input.files?.[0]
                const message =
                  file && file.size > 5 * 1024 * 1024
                    ? "La captura supera los 5 MB. Elige una imagen más pequeña."
                    : ""
                input.setCustomValidity(message)
                setFileError(message)
                setDraftPreview(
                  file &&
                    !message &&
                    ["image/png", "image/jpeg", "image/webp"].includes(
                      file.type
                    )
                    ? URL.createObjectURL(file)
                    : null
                )
              }}
            />
            <p className="field-hint" id="preview-hint">
              JPG, PNG o WebP, hasta 5 MB.
            </p>
            {previewError && (
              <p role="alert" id="preview-error">
                {previewError}
              </p>
            )}
          </>
        )}
        {(draftPreview || entry?.hasPreview) && (
          <ExpandablePreview
            width={480}
            height={270}
            className="entry-preview"
            label={
              draftPreview
                ? "Vista previa de la nueva captura"
                : "Tu captura actual"
            }
            src={
              draftPreview ??
              `/api/previews/${trainer.id}?v=${entry?.previewVersion}`
            }
            onError={draftPreview ? () => setDraftPreview(null) : undefined}
          />
        )}
        {(entry || !closed) && (
          <div className="panel-actions portfolio-actions">
            {entry && (
              <a
                className="primary"
                href={entry.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Abrir mi porfolio <span aria-hidden="true">↗</span>
              </a>
            )}
            {!closed && (
              <button
                className={entry ? "secondary" : "primary"}
                type="submit"
                disabled={pending}
              >
                {pending
                  ? "Guardando…"
                  : entry
                    ? "Guardar cambios"
                    : "Guardar porfolio"}
              </button>
            )}
          </div>
        )}
        {saved && !dirty && !error && (
          <p className="notice" role="status">
            Tu porfolio está guardado en la liga.
          </p>
        )}
      </form>
    </section>
  )
}
