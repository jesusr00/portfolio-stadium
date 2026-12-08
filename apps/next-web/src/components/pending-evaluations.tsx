import {
  myRatings,
  pendingEvaluationLimit,
  pendingEvaluations,
} from "@workspace/db/league"
import { PendingEvaluationList } from "./pending-evaluation-list"

export async function PendingEvaluations({
  trainerId,
  closed,
}: {
  trainerId: string
  closed: boolean
}) {
  const [entries, ratings] = closed
    ? [[], []]
    : await Promise.all([pendingEvaluations(trainerId), myRatings(trainerId)])

  return (
    <section
      className="league-panel"
      id="pendientes-de-evaluar"
      aria-labelledby="pending-evaluations-title"
    >
      <h2 id="pending-evaluations-title">Pendientes de evaluar</h2>
      {closed ? (
        <p>La votación ha cerrado.</p>
      ) : (
        <PendingEvaluationList
          trainerId={trainerId}
          limit={pendingEvaluationLimit}
          entries={entries}
          ratedIds={ratings.map((rating) => rating.recipientId)}
        />
      )}
    </section>
  )
}
