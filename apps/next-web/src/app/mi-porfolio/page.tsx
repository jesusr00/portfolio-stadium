import Link from "next/link"
import { findPortfolio, receivedFeedback } from "@workspace/db/league"
import { ArenaPage } from "@/components/arena-page"
import { requireTrainer } from "@/lib/session"
import { savePortfolio } from "../actions"

export const metadata = { title: "Mi porfolio" }
export default async function MyPortfolio({
  searchParams,
}: PageProps<"/mi-porfolio">) {
  const trainer = await requireTrainer("/mi-porfolio")
  const query = await searchParams
  const [entry, comments] = await Promise.all([
    findPortfolio(trainer.id),
    receivedFeedback(trainer.id),
  ])
  return (
    <ArenaPage
      theme="electric"
      title="Mi porfolio"
      intro="Inscribe tu porfolio y lee los comentarios de tus compañeros."
    >
      <div className="league-columns">
        <form className="league-panel editor" action={savePortfolio}>
          <p className="kicker">PARTICIPANTE · {trainer.name}</p>
          <h2>{entry ? "Editar mi enlace" : "Inscribir mi porfolio"}</h2>
          <label htmlFor="url">URL de tu porfolio</label>
          <input
            id="url"
            name="url"
            type="url"
            autoComplete="url"
            required
            maxLength={2048}
            defaultValue={entry?.url}
            placeholder="https://mi-porfolio.com"
            aria-invalid={query.error === "url"}
          />
          {query.error === "url" && (
            <p role="alert">
              Introduce un enlace web válido que empiece por https:// o
              http://.
            </p>
          )}
          {query.guardado === "1" && (
            <p className="notice" role="status">
              Tu porfolio está guardado en la liga.
            </p>
          )}
          <div className="panel-actions">
            <button className="primary" type="submit">
              {entry ? "Guardar cambios" : "Guardar porfolio"}
            </button>
            {entry && (
              <a
                className="inline-link"
                href={entry.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Abrir mi porfolio ↗
              </a>
            )}
          </div>
          {entry && (
            <Link className="inline-link" href="/votacion">
              Ver los porfolios de la liga →
            </Link>
          )}
        </form>
        <section className="league-panel inbox" aria-labelledby="inbox-title">
          <h2 id="inbox-title">Feedback recibido</h2>
          {comments.length ? (
            <ul className="feedback-list">
              {comments.map((item) => (
                <li key={item.authorId + item.submissionId}>
                  <div className="feedback-byline">
                    <strong>{item.author}</strong>
                    <time dateTime={item.createdAt.toISOString()}>
                      {item.createdAt.toLocaleDateString("es", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        timeZone: "America/Havana",
                      })}
                    </time>
                  </div>
                  <p>{item.comment}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              {entry
                ? "Todavía no has recibido comentarios."
                : "Inscribe tu porfolio para que tus compañeros puedan dejarte comentarios."}
            </p>
          )}
        </section>
      </div>
    </ArenaPage>
  )
}
