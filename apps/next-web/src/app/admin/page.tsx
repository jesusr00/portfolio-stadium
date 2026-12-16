import { notFound } from "next/navigation"
import { isOrganizer, scoreboard } from "@workspace/db/organizer"
import { AdminScores } from "@/components/admin-scores"
import { ArenaPage } from "@/components/arena-page"
import { CloseCompetitionDialog } from "@/components/close-competition-dialog"
import { ScoreboardRefresh } from "@/components/scoreboard-refresh"
import { requireTrainer } from "@/lib/session"

export const metadata = { title: "Administración" }

export default async function AdminPage() {
  const trainer = await requireTrainer("/admin")
  if (!(await isOrganizer(trainer.id))) notFound()
  const { closed, voters, entries } = await scoreboard()
  const votes = entries.reduce((sum, entry) => sum + entry.votes, 0)
  return (
    <ArenaPage
      theme="electric"
      title="Administración"
      intro="Consulta las puntuaciones privadas y cierra la competencia cuando termine."
    >
      {!closed && <ScoreboardRefresh />}
      <div className="admin-panel">
        <section className="league-panel" aria-labelledby="state-title">
          <h2 id="state-title">Estado</h2>
          <dl className="admin-summary">
            <div>
              <dt>Competencia</dt>
              <dd>{closed ? "Cerrada" : "Abierta"}</dd>
            </div>
            <div>
              <dt>Porfolios</dt>
              <dd>{entries.length}</dd>
            </div>
            <div>
              <dt>Votantes</dt>
              <dd>{voters}</dd>
            </div>
            <div>
              <dt>Votos</dt>
              <dd>{votes}</dd>
            </div>
          </dl>
          {closed ? (
            <p>
              La clasificación es definitiva. La inscripción, los votos y los
              comentarios están cerrados.
            </p>
          ) : (
            <CloseCompetitionDialog />
          )}
        </section>
        <section className="league-panel" aria-labelledby="scores-title">
          <h2 id="scores-title">Puntuaciones</h2>
          {entries.length ? (
            <AdminScores entries={entries} />
          ) : (
            <p>Todavía no hay porfolios inscritos.</p>
          )}
        </section>
      </div>
    </ArenaPage>
  )
}
