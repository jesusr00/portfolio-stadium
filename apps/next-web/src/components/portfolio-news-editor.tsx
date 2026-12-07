"use client"

import { useActionState, useState } from "react"
import {
  publishPortfolioNews,
  type NewsFormState,
} from "@/app/portfolio-news-actions"
import { newsBodyMaxLength } from "@/lib/portfolio-news"

export function PortfolioNewsEditor({ current }: { current: string | null }) {
  const [editing, setEditing] = useState(false)
  const [state, submit, pending] = useActionState(
    async (previous: NewsFormState, form: FormData) => {
      const next = await publishPortfolioNews(previous, form)
      if (next?.published) setEditing(false)
      return next
    },
    null
  )
  return (
    <section className="league-panel" aria-labelledby="news-title">
      <h2 id="news-title">Novedades</h2>
      {editing ? (
        <form className="editor" action={submit}>
          <label htmlFor="news">¿Qué hay de nuevo en tu porfolio?</label>
          <textarea
            id="news"
            name="news"
            rows={3}
            required
            autoFocus
            readOnly={pending}
            maxLength={newsBodyMaxLength}
            defaultValue={current ?? ""}
            placeholder="Añadí un proyecto nuevo y actualicé mi CV."
            aria-describedby="news-hint"
          />
          <p className="field-hint" id="news-hint">
            Tus compañeros verán este texto junto a tu porfolio hasta que lo
            abran. Hasta {newsBodyMaxLength} caracteres.
          </p>
          {state && !state.published && <p role="alert">{state.message}</p>}
          <div className="panel-actions">
            <button className="primary" type="submit" disabled={pending}>
              {pending ? "Publicando…" : "Publicar novedad"}
            </button>
            <button
              className="secondary"
              type="button"
              disabled={pending}
              onClick={() => setEditing(false)}
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <div className="editor">
          {current ? (
            <blockquote className="news-current">{current}</blockquote>
          ) : (
            <p>
              ¿Has mejorado tu porfolio? Avisa a tus compañeros para que vuelvan
              a visitarlo.
            </p>
          )}
          {state?.published && (
            <p className="notice" role="status">
              {state.message}
            </p>
          )}
          <div className="panel-actions">
            <button
              className="secondary"
              type="button"
              onClick={() => setEditing(true)}
            >
              {current ? "Cambiar la novedad" : "Anunciar novedades"}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
