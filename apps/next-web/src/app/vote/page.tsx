import { myRatings, standings } from "@workspace/db/league"
import { seenNews } from "@workspace/db/portfolio-news"
import { ArenaPage } from "@/components/arena-page"
import { LeagueStandings } from "@/components/standings"
import { requireTrainer } from "@/lib/session"

export const metadata = { title: "Votación" }

export default async function VotingPage() {
  const trainer = await requireTrainer("/vote")
  const [initial, ratings, seen] = await Promise.all([
    standings(),
    myRatings(trainer.id),
    seenNews(trainer.id),
  ])
  return (
    <ArenaPage
      theme="fire"
      title="Votación"
      intro={
        initial.closed
          ? "Consulta los resultados y visita los porfolios de la liga."
          : "Visita los porfolios y puntúa hasta tres favoritos con una a cinco estrellas."
      }
    >
      <LeagueStandings
        initial={initial}
        organizer={false}
        viewerId={trainer.id}
        initialRatings={ratings}
        initialSeenNews={seen}
      />
    </ArenaPage>
  )
}
