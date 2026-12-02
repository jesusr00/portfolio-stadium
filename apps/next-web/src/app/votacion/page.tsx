import Link from "next/link"
import { findBallot, listPortfolios } from "@workspace/db/league"
import { ArenaPage, LoginPrompt } from "@/components/arena-page"
import { BallotForm } from "@/components/ballot-form"
import { currentTrainer } from "@/lib/session"

export const metadata = { title: "Votación" }
export default async function VotingPage({
  searchParams,
}: PageProps<"/votacion">) {
  const [trainer, entries, query] = await Promise.all([
    currentTrainer(),
    listPortfolios(),
    searchParams,
  ])
  const candidates = entries.filter((entry) => entry.id !== trainer?.id)
  const saved = trainer ? await findBallot(trainer.id) : null
  return (
    <ArenaPage
      theme="fire"
      title="Votación"
      intro="Visita los porfolios de tus compañeros y ordena tus tres favoritos."
    >
      <div className="league-columns">
        <section className="league-panel">
          <h2>Porfolios en la arena</h2>
          {candidates.length ? (
            <ul className="entry-list">
              {candidates.map((entry) => (
                <li key={entry.id}>
                  <a href={entry.url} target="_blank" rel="noopener noreferrer">
                    <span>
                      <strong>{entry.name}</strong>
                      <small>{new URL(entry.url).hostname}</small>
                    </span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              {entries.length
                ? "Tu porfolio ya está inscrito. Aquí aparecerán los de tus compañeros."
                : "Todavía no hay porfolios inscritos."}{" "}
              <Link className="inline-link" href="/mi-porfolio">
                Ir a Mi porfolio →
              </Link>
            </p>
          )}
        </section>
        {trainer ? (
          <section className="league-panel">
            <h2>Mi papeleta</h2>
            {query.error === "papeleta" && (
              <p role="alert">
                Elige tres porfolios inscritos y distintos al tuyo.
              </p>
            )}
            {query.guardado === "1" && (
              <p className="notice" role="status">
                Papeleta guardada.{" "}
                <Link href="/feedback" className="inline-link">
                  Dar feedback →
                </Link>
              </p>
            )}
            {candidates.length >= 3 ? (
              <BallotForm
                entries={candidates.map(({ id, name }) => ({ id, name }))}
                saved={saved}
              />
            ) : (
              <p>
                Necesitas tres porfolios de otras personas para completar tu
                papeleta. Ahora hay {candidates.length} de 3.
              </p>
            )}
          </section>
        ) : (
          <LoginPrompt>
            Puedes visitar los porfolios. Para elegir tu primer, segundo y
            tercer favorito, entra con tu alias.
          </LoginPrompt>
        )}
      </div>
    </ArenaPage>
  )
}
