"use client"

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
} from "react"
import Image from "next/image"
import type { Standings } from "@workspace/db/league"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAnimationsPaused } from "./motion-preference"
import { RatingDialog } from "./rating-dialog"
import { PortfolioLink } from "./portfolio-link"
import { PortfolioNewsBadge } from "./portfolio-news-badge"
import { beginStandingsVote, observeScoreboard } from "./stadium-portfolios"
import { saveRating } from "@/app/actions"
import { markPortfolioNewsSeen } from "@/app/portfolio-news-actions"

const votingClosedMessage = "La votación ha cerrado."

export function LeagueStandings({
  initial,
  dailyDraw,
  viewerId,
  initialRatings,
}: {
  initial: Standings
  dailyDraw?: { id: string; expiresAt: number; refreshAfterMs: number } | null
  viewerId?: string
  initialRatings: { recipientId: string; stars: number }[]
}) {
  const router = useRouter()
  const [snapshot, setSnapshot] = useState(initial)
  const isDaily = dailyDraw !== undefined
  const visibleEntries = isDaily
    ? snapshot.entries.filter((entry) => entry.id === dailyDraw?.id)
    : snapshot.entries
  const needsDraw =
    isDaily && snapshot.entries.length > 0 && !visibleEntries.length
  const [stale, setStale] = useState(false)
  const paused = useAnimationsPaused()
  const [audioError, setAudioError] = useState(false)
  const [ratings, setRatings] = useState(initialRatings)
  // Notes opened here stay hidden while the server records the view.
  const [openedNews, setOpenedNews] = useState<string[]>([])
  const [editing, setEditing] = useState<string | null>(null)
  const [voteError, setVoteError] = useState("")
  const activeEntry = snapshot.entries.find((entry) => entry.id === editing)
  const [notice, setNotice] = useState<{ id: string; message: string } | null>(
    null
  )
  const [pending, startVote] = useTransition()
  const returnFocus = useRef<string | null>(null)
  const table = useRef<HTMLTableElement>(null)
  const applySnapshot = useCallback((next: Standings) => {
    if (next.closed && returnFocus.current) {
      setNotice({ id: returnFocus.current, message: votingClosedMessage })
      setEditing(null)
    }
    // Keep this visit's draw so live updates never move a portfolio mid-vote.
    setSnapshot((current) => {
      const incoming = new Map(next.entries.map((entry) => [entry.id, entry]))
      const entries: Standings["entries"] = []
      for (const { id } of current.entries) {
        const entry = incoming.get(id)
        if (entry) {
          entries.push(entry)
          incoming.delete(id)
        }
      }
      return {
        closed: current.closed || next.closed,
        entries: entries.concat([...incoming.values()]),
      }
    })
  }, [])

  useLayoutEffect(() => {
    if (pending || editing || !returnFocus.current) return
    const row = table.current?.querySelector(
      `[data-entry="${returnFocus.current}"]`
    )
    const trigger = row?.querySelector<HTMLButtonElement>(
      ".rate-toggle:enabled"
    )
    const fallback = row?.querySelector<HTMLAnchorElement>(
      ".rank-portfolio-link"
    )
    const target = trigger ?? fallback
    target?.focus({ preventScroll: true })
    returnFocus.current = null
  }, [pending, editing])

  function submitVote(value: number | "remove") {
    if (!editing || pending) return
    const id = editing
    const form = new FormData()
    form.set("recipient", id)
    form.set("stars", String(value))
    setVoteError("")
    const acceptSnapshot = beginStandingsVote()
    startVote(async () => {
      try {
        const {
          result,
          snapshot: next,
          ratings: saved,
        } = await saveRating(form)
        if (!acceptSnapshot(next)) return
        applySnapshot(next)
        setRatings(saved)
        setEditing(null)
        setNotice({
          id,
          message:
            result === "saved"
              ? value === "remove"
                ? "Voto retirado."
                : "Voto guardado."
              : result === "closed"
                ? votingClosedMessage
                : "No se pudo guardar el voto.",
        })
      } catch {
        setVoteError("No se pudo confirmar el voto. Vuelve a intentarlo.")
      }
    })
  }

  function markNewsSeen(ownerId: string, newsId: string) {
    setOpenedNews((current) => [...current, newsId])
    void markPortfolioNewsSeen(ownerId, newsId).catch(() =>
      setOpenedNews((current) => current.filter((id) => id !== newsId))
    )
  }

  const player = useRef<HTMLAudioElement>(null)
  function playCry(src: string, explicit: boolean) {
    const audio = player.current
    if (!audio || (audio.getAttribute("src") === src && !audio.paused)) return
    audio.volume = 0.26
    if (audio.getAttribute("src") !== src) audio.src = src
    else audio.currentTime = 0
    setAudioError(false)
    void audio.play().catch((error: DOMException) => {
      if (
        explicit &&
        error.name !== "AbortError" &&
        audio.getAttribute("src") === src
      )
        setAudioError(true)
    })
  }

  useLayoutEffect(
    () =>
      observeScoreboard(
        {
          viewerId,
          closed: snapshot.closed,
          update(data) {
            if (data.ratings) setRatings(data.ratings)
            applySnapshot(data)
            setStale(false)
          },
          onError: () => setStale(true),
        },
        initial
      ),
    [viewerId, snapshot.closed, applySnapshot, initial]
  )
  useEffect(() => {
    if (snapshot.closed && !initial.closed) router.refresh()
  }, [snapshot.closed, initial.closed, router])

  const expiresAt = dailyDraw?.expiresAt
  const refreshAfterMs = needsDraw ? 0 : dailyDraw?.refreshAfterMs
  useEffect(() => {
    if (refreshAfterMs === undefined) return
    const dueAt = Date.now() + refreshAfterMs
    function refresh() {
      window.clearTimeout(timer)
      if (document.hidden) return
      router.refresh()
      // Retry if the server was unavailable or still returned the same draw.
      timer = window.setTimeout(refresh, 30_000)
    }
    const refreshWhenVisible = () => {
      if (!document.hidden && Date.now() >= dueAt) refresh()
    }
    let timer = window.setTimeout(refresh, refreshAfterMs)
    document.addEventListener("visibilitychange", refreshWhenVisible)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener("visibilitychange", refreshWhenVisible)
    }
  }, [expiresAt, refreshAfterMs, router])

  return (
    <section
      id="clasificacion"
      className="wrap standings"
      aria-labelledby="standings-heading"
    >
      <h2 id="standings-heading">
        {isDaily
          ? "Porfolio del día"
          : snapshot.closed
            ? "Clasificación final"
            : "Clasificación en vivo"}
      </h2>
      {stale && (
        <p role="status">
          Mostrando la última clasificación disponible. Reintentando…
        </p>
      )}
      <audio ref={player} preload="none" />
      {audioError && (
        <p role="status">
          No se pudo reproducir el grito. Pulsa el Pokémon para reintentarlo.
        </p>
      )}
      {!isDaily && snapshot.entries.length > 0 && (
        <p className="rank-hint">
          Los porfolios se muestran al azar. Pulsa un Pokémon o pasa el cursor
          para escuchar su grito.
        </p>
      )}
      {!isDaily &&
        !snapshot.closed &&
        snapshot.entries.length > 0 &&
        (viewerId ? (
          <p className="rank-votes-left">
            {ratings.length === 1
              ? "Has votado 1 porfolio. Puedes votar a todos los que quieras."
              : `Has votado ${ratings.length} porfolios. Puedes votar a todos los que quieras.`}
          </p>
        ) : (
          <Link className="inline-link" href="/vote" prefetch={false}>
            Inicia sesión para votar →
          </Link>
        ))}
      {visibleEntries.length ? (
        <div className="scores-scroll">
          <table ref={table}>
            <caption>
              {isDaily
                ? "Porfolio del día de la Copa Avanz"
                : "Porfolios de la Copa Avanz en orden aleatorio"}
            </caption>
            <thead>
              <tr>
                {["Pokémon", "Porfolio"].map((label) => (
                  <th scope="col" key={label}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleEntries.map((entry) => {
                const stars =
                  ratings.find((rating) => rating.recipientId === entry.id)
                    ?.stars ?? 0
                const canVote =
                  !isDaily &&
                  viewerId &&
                  viewerId !== entry.id &&
                  !snapshot.closed
                const news =
                  entry.news && !openedNews.includes(entry.news.id)
                    ? entry.news
                    : null
                return (
                  <tr key={entry.id} data-entry={entry.id}>
                    <td>
                      {entry.media ? (
                        <button
                          type="button"
                          className="rank-species"
                          aria-label={`Escuchar a ${entry.media.name}`}
                          onPointerEnter={(event) => {
                            if (event.pointerType !== "touch" && entry.media)
                              playCry(entry.media.cry, false)
                          }}
                          onClick={() => {
                            if (entry.media) playCry(entry.media.cry, true)
                          }}
                        >
                          <picture>
                            {!paused && (
                              <source
                                media="(prefers-reduced-motion: no-preference)"
                                srcSet={entry.media.sprite}
                              />
                            )}
                            <Image
                              unoptimized
                              src={entry.media.portrait}
                              width={96}
                              height={96}
                              alt=""
                            />
                          </picture>
                        </button>
                      ) : (
                        "—"
                      )}
                    </td>
                    <th scope="row">
                      <div className="rank-entry">
                        <PortfolioLink
                          key={entry.previewVersion}
                          entry={entry}
                          isOwn={viewerId === entry.id}
                          onOpen={
                            news
                              ? () => markNewsSeen(entry.id, news.id)
                              : undefined
                          }
                        />
                        {news && (
                          <PortfolioNewsBadge
                            owner={entry.name}
                            body={news.body}
                          />
                        )}
                        {(canVote || notice?.id === entry.id) && (
                          <div className="rank-vote-action">
                            {canVote && (
                              <button
                                type="button"
                                className="secondary rate-toggle"
                                disabled={pending}
                                aria-haspopup="dialog"
                                aria-label={`${stars ? "Editar voto" : "Votar"} por ${entry.name}`}
                                onClick={() => {
                                  setVoteError("")
                                  setNotice(null)
                                  returnFocus.current = entry.id
                                  setEditing(entry.id)
                                }}
                              >
                                {stars ? "Editar voto" : "Votar"}
                              </button>
                            )}
                            <small className="rank-notice" role="status">
                              {notice?.id === entry.id ? notice.message : ""}
                            </small>
                          </div>
                        )}
                      </div>
                    </th>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p>
          {needsDraw
            ? "Buscando el porfolio del día…"
            : "Todavía no hay porfolios inscritos."}
        </p>
      )}
      {isDaily && visibleEntries.length > 0 && (
        <Link
          className="primary daily-vote-link"
          href="/vote"
          prefetch={viewerId ? undefined : false}
        >
          {snapshot.closed ? "Ver resultados" : "Ir a votar"}{" "}
          <span aria-hidden="true">→</span>
        </Link>
      )}
      {activeEntry && !snapshot.closed && (
        <RatingDialog
          key={activeEntry.id}
          name={activeEntry.name}
          savedStars={
            ratings.find((rating) => rating.recipientId === activeEntry.id)
              ?.stars ?? 0
          }
          pending={pending}
          error={voteError}
          onSubmit={submitVote}
          onClose={() => {
            returnFocus.current = null
            setEditing(null)
          }}
        />
      )}
    </section>
  )
}
