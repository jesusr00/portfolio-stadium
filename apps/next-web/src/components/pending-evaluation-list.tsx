"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import type { pendingEvaluations } from "@workspace/db/league"
import { markPortfolioNewsSeen } from "@/app/portfolio-news-actions"
import { linkOpenHandlers } from "@/lib/link-open"
import { observeScoreboard } from "./stadium-portfolios"
import styles from "./pending-evaluations.module.css"

type Entries = Awaited<ReturnType<typeof pendingEvaluations>>

export function PendingEvaluationList({
  trainerId,
  limit,
  entries,
  ratedIds,
}: {
  trainerId: string
  limit: number
  entries: Entries
  ratedIds: string[]
}) {
  const router = useRouter()
  const atLimit = ratedIds.length >= 3
  useEffect(() => {
    let refreshing = false
    return observeScoreboard({
      viewerId: trainerId,
      closed: false,
      update(snapshot) {
        if (refreshing) return
        if (snapshot.closed || !snapshot.ratings) {
          refreshing = true
          router.refresh()
          return
        }
        const voted = new Set(
          snapshot.ratings.map((rating) => rating.recipientId)
        )
        const changedVotes =
          voted.size !== ratedIds.length ||
          ratedIds.some((id) => !voted.has(id))
        const eligible = snapshot.entries.filter(
          (entry) => entry.id !== trainerId && !voted.has(entry.id)
        )
        // A live shuffle alone must keep the current sample in place.
        const changedEntries =
          Math.min(limit, eligible.length) !== entries.length ||
          entries.some(
            (entry) =>
              !eligible.some(
                (next) =>
                  next.id === entry.id &&
                  next.url === entry.url &&
                  next.name === entry.name
              )
          )
        if (changedVotes || changedEntries) {
          refreshing = true
          router.refresh()
        }
      },
      onError() {
        // The layout retries the feed while the server-rendered list stays available.
      },
    })
  }, [entries, limit, ratedIds, router, trainerId])

  if (!entries.length)
    return (
      <>
        <p>No hay porfolios pendientes de evaluar.</p>
        {atLimit && (
          <Link className="inline-link" href="/vote">
            Gestionar mis votos
          </Link>
        )}
      </>
    )

  return (
    <>
      <ul className="feedback-list">
        {entries.map((entry) => (
          <li key={entry.id}>
            <a
              className={styles.link}
              href={entry.url}
              target="_blank"
              rel="noopener noreferrer"
              {...linkOpenHandlers(() => void markPortfolioNewsSeen(entry.id))}
            >
              <strong>{entry.name}</strong>
              <small>
                {entry.url.replace(/^https?:\/\//i, "")}{" "}
                <span aria-hidden="true">↗</span>
              </small>
            </a>
          </li>
        ))}
      </ul>
      {atLimit && (
        <p>Ya has usado tus tres votos. Puedes cambiarlos en Votación.</p>
      )}
      <Link className={`primary ${styles.cta}`} href="/vote">
        Ir a evaluar
      </Link>
    </>
  )
}
