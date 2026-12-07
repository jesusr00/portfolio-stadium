"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
} from "react"
import type { pendingEvaluations } from "@workspace/db/league"
import { evaluatePending } from "@/app/actions"
import { RatingDialog } from "./rating-dialog"
import { observeScoreboard } from "./stadium-portfolios"
import styles from "./pending-evaluations.module.css"

type Entries = Awaited<ReturnType<typeof pendingEvaluations>>

const voteMessages = {
  limit: "Retira un voto antes de elegir otro porfolio.",
  closed: "La votación ha cerrado.",
  rated: "Ya habías evaluado este porfolio.",
  invalid: "Este porfolio ya no se puede evaluar.",
}

export function PendingEvaluationList({
  trainerId,
  entries,
  ratedIds,
}: {
  trainerId: string
  entries: Entries
  ratedIds: string[]
}) {
  const router = useRouter()
  const atLimit = ratedIds.length >= 3
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = entries.find((entry) => entry.id === selectedId)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [pending, startVote] = useTransition()
  const status = useRef<HTMLParagraphElement>(null)
  const submitting = useRef(false)
  useLayoutEffect(() => {
    if (notice && !pending) status.current?.focus({ preventScroll: true })
  }, [notice, pending])

  useEffect(() => {
    let refreshing = false
    return observeScoreboard({
      viewerId: trainerId,
      closed: false,
      update(snapshot) {
        if (refreshing || submitting.current) return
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
        // A live shuffle alone must keep the current sample and open dialog in place.
        const changedEntries =
          Math.min(5, eligible.length) !== entries.length ||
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
  }, [entries, ratedIds, router, trainerId])

  function submitVote(stars: number | "remove") {
    if (!selected || submitting.current || stars === "remove") return
    const form = new FormData()
    form.set("recipient", selected.id)
    form.set("stars", String(stars))
    setError("")
    submitting.current = true
    startVote(async () => {
      try {
        const result = await evaluatePending(form)
        setSelectedId(null)
        setNotice(
          result === "saved"
            ? `Voto guardado para ${selected.name}.`
            : voteMessages[result]
        )
      } catch {
        setError("No se pudo confirmar el voto. Vuelve a intentarlo.")
      } finally {
        submitting.current = false
      }
    })
  }

  return (
    <>
      <p
        className={`notice ${styles.notice}`}
        role="status"
        tabIndex={-1}
        ref={status}
      >
        {notice}
      </p>
      {atLimit && (
        <p>
          Ya has usado tus tres votos.{" "}
          <Link className="inline-link" href="/vote">
            Gestionar mis votos
          </Link>
        </p>
      )}
      {entries.length ? (
        <ul className="feedback-list">
          {entries.map((entry) => (
            <li key={entry.id} className={styles.row}>
              <a
                className={styles.link}
                href={entry.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <strong>{entry.name}</strong>
                <small>
                  {entry.url.replace(/^https?:\/\//i, "")}{" "}
                  <span aria-hidden="true">↗</span>
                </small>
              </a>
              {!atLimit && (
                <button
                  type="button"
                  className="secondary rate-toggle"
                  aria-label={`Evaluar a ${entry.name}`}
                  aria-haspopup="dialog"
                  disabled={pending}
                  onClick={() => {
                    setNotice("")
                    setError("")
                    setSelectedId(entry.id)
                  }}
                >
                  Evaluar
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p>No hay porfolios pendientes de evaluar.</p>
      )}
      {selected && !atLimit && (
        <RatingDialog
          key={selected.id}
          name={selected.name}
          savedStars={0}
          pending={pending}
          error={error}
          onSubmit={submitVote}
          onClose={() => setSelectedId(null)}
        />
      )}
    </>
  )
}
