import {
  findPortfolio,
  receivedFeedback,
  standings,
} from "@workspace/db/league"
import { requireTrainer } from "@/lib/session"
import { PortfolioEditor } from "@/components/portfolio-editor"
import { MyPortfolioCompanion } from "@/components/my-portfolio-companion"
import { PendingEvaluations } from "@/components/pending-evaluations"
import { PortfolioNewsEditor } from "@/components/portfolio-news-editor"
import { findNews } from "@workspace/db/portfolio-news"

export const metadata = { title: "Mi porfolio" }
export default async function MyPortfolio({
  searchParams,
}: PageProps<"/my-portfolio">) {
  const trainer = await requireTrainer("/my-portfolio")
  const query = await searchParams
  const [entry, comments, league, news] = await Promise.all([
    findPortfolio(trainer.id),
    receivedFeedback(trainer.id),
    standings(),
    findNews(trainer.id),
  ])
  const { closed } = league
  const pokemon =
    league.entries.find((row) => row.id === trainer.id)?.media ?? null
  return (
    <div className="league-page electric">
      <MyPortfolioCompanion
        ownerId={trainer.id}
        initial={pokemon}
        closed={closed}
      />
      <div className="wrap page-content league-columns">
        <div className="league-stack">
          <PortfolioEditor
            key={entry?.previewVersion ?? "new"}
            trainer={trainer}
            entry={entry}
            closed={closed}
            saved={query.guardado === "1"}
          />
          {entry && !closed && (
            <PortfolioNewsEditor current={news?.body ?? null} />
          )}
        </div>
        <PendingEvaluations trainerId={trainer.id} closed={closed} />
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
              {closed
                ? "No recibiste comentarios durante la competencia."
                : entry
                  ? "Todavía no has recibido comentarios."
                  : "Inscribe tu porfolio para que tus compañeros puedan dejarte comentarios."}
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
