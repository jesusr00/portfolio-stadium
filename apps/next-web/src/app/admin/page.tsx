import { notFound } from "next/navigation"
import { isOrganizer, scoreboard } from "@workspace/db/organizer"
import { ArenaPage } from "@/components/arena-page"
import { CloseCompetitionDialog } from "@/components/close-competition-dialog"
import { ScoreboardRefresh } from "@/components/scoreboard-refresh"
import { requireTrainer } from "@/lib/session"

export const metadata = { title: "Administración" }

const average = new Intl.NumberFormat("es", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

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
            <div className="admin-scores">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Puesto</th>
                    <th scope="col">Porfolio</th>
                    <th scope="col">Votos</th>
                    <th scope="col">Estrellas</th>
                    <th scope="col">Media</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry, index) => (
                    <tr key={entry.id}>
                      <td>{index + 1}</td>
                      <th scope="row">
                        <a
                          className="inline-link"
                          href={entry.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {entry.name}
                        </a>
                      </th>
                      <td>{entry.votes}</td>
                      <td>{entry.stars}</td>
                      <td>
                        {entry.votes
                          ? average.format(entry.stars / entry.votes)
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>Todavía no hay porfolios inscritos.</p>
          )}
        </section>
      </div>
    </ArenaPage>
  )
}
