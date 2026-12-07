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
import { RatingDialog } from "./rating-dialog"
import { PortfolioLink } from "./portfolio-link"
import { publishStadiumPortfolios } from "./stadium-portfolios"
import { finishCompetition, saveRating } from "@/app/actions"

const votingClosedMessage = "La votación ha cerrado."

export function LeagueStandings({
  initial,
  organizer,
  viewerId,
  initialRatings,
}: {
  initial: Standings
  organizer: boolean
  viewerId?: string
  initialRatings: { recipientId: string; stars: number }[]
}) {
  const router = useRouter()
  const [snapshot, setSnapshot] = useState(initial)
  useLayoutEffect(() => {
    publishStadiumPortfolios(snapshot.entries)
  }, [snapshot.entries])
  const [stale, setStale] = useState(false)
  const [animate, setAnimate] = useState(true)
  const [audioError, setAudioError] = useState(false)
  const [ratings, setRatings] = useState(initialRatings)
  const [editing, setEditing] = useState<string | null>(null)
  const [voteError, setVoteError] = useState("")
  const activeEntry = snapshot.entries.find((entry) => entry.id === editing)
  const [notice, setNotice] = useState<{ id: string; message: string } | null>(
    null
  )
  const [pending, startVote] = useTransition()
  const returnFocus = useRef<string | null>(null)
  const table = useRef<HTMLTableElement>(null)
  const refreshEpoch = useRef(0)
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
    const fallback = row?.querySelector<HTMLAnchorElement>(".rank-portfolio")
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
    startVote(async () => {
      try {
        const {
          result,
          snapshot: next,
          ratings: saved,
        } = await saveRating(form)
        refreshEpoch.current++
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
                : result === "limit"
                  ? "Retira un voto antes de elegir otro porfolio."
                  : "No se pudo guardar el voto.",
        })
      } catch {
        setVoteError("No se pudo confirmar el voto. Vuelve a intentarlo.")
      }
    })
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

  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (snapshot.closed) {
      if (!initial.closed) router.refresh()
      return
    }
    let timer: ReturnType<typeof setInterval> | undefined
    let request: AbortController | undefined
    let events: EventSource | undefined
    let dirty = false
    async function refresh() {
      if (request) {
        dirty = true
        return
      }
      const epoch = refreshEpoch.current
      const controller = new AbortController()
      request = controller
      try {
        const response = await fetch(
          viewerId ? "/api/standings?mine=1" : "/api/standings",
          {
            cache: "no-store",
            signal: controller.signal,
          }
        )
        if (!response.ok) throw new Error("Standings unavailable")
        const data: Standings & { ratings?: typeof initialRatings } =
          await response.json()
        if (!controller.signal.aborted && epoch === refreshEpoch.current) {
          if (data.ratings) setRatings(data.ratings)
          applySnapshot(data)
          setStale(false)
        }
      } catch {
        if (!controller.signal.aborted) setStale(true)
      } finally {
        if (request === controller) {
          request = undefined
          if (dirty) {
            dirty = false
            void refresh()
          }
        }
      }
    }
    function pause() {
      events?.close()
      dirty = false
      clearInterval(timer)
      request?.abort()
      request = undefined
    }
    function sync() {
      pause()
      if (document.hidden) return
      void refresh()
      if (typeof EventSource !== "undefined") {
        events = new EventSource("/api/standings/events")
        events.onmessage = refresh
      }
      timer = setInterval(refresh, 5000)
    }
    sync()
    document.addEventListener("visibilitychange", sync)
    return () => {
      pause()
      document.removeEventListener("visibilitychange", sync)
    }
  }, [snapshot.closed, initial.closed, applySnapshot, router, viewerId])

  return (
    <section
      id="clasificacion"
      className="wrap standings"
      aria-labelledby="standings-heading"
    >
      <h2 id="standings-heading">
        {snapshot.closed ? "Clasificación final" : "Clasificación en vivo"}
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
      {snapshot.entries.length > 0 && (
        <div className="rank-controls">
          <p>
            Los porfolios se muestran al azar. Pulsa un Pokémon o pasa el cursor
            para escuchar su grito.
          </p>
          <button className="rank-motion" onClick={() => setAnimate(!animate)}>
            {animate ? "Pausar animaciones" : "Reanudar animaciones"}
          </button>
        </div>
      )}
      {!snapshot.closed &&
        snapshot.entries.length > 0 &&
        (viewerId ? (
          <p className="rank-votes-left">
            {ratings.length === 3
              ? "Has usado tus tres votos. Puedes editarlos o retirar uno para elegir otro porfolio."
              : `Te quedan ${3 - ratings.length} de 3 votos.`}
          </p>
        ) : (
          <Link className="inline-link" href="/vote" prefetch={false}>
            Inicia sesión para votar →
          </Link>
        ))}
      {snapshot.entries.length ? (
        <div className="scores-scroll">
          <table ref={table}>
            <caption>Porfolios de la Copa Avanz en orden aleatorio</caption>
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
              {snapshot.entries.map((entry) => {
                const stars =
                  ratings.find((rating) => rating.recipientId === entry.id)
                    ?.stars ?? 0
                const canVote =
                  viewerId && viewerId !== entry.id && !snapshot.closed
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
                            {animate && (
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
                        />
                        {(canVote || notice?.id === entry.id) && (
                          <div className="rank-vote-action">
                            {canVote && (
                              <button
                                type="button"
                                className="secondary rate-toggle"
                                disabled={
                                  pending || (!stars && ratings.length >= 3)
                                }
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
        <p>Todavía no hay porfolios inscritos.</p>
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
      {organizer && !snapshot.closed && (
        <>
          <button
            className="secondary"
            onClick={() => dialog.current?.showModal()}
          >
            Cerrar competencia
          </button>
          <dialog
            className="league-panel close-dialog"
            ref={dialog}
            aria-labelledby="close-title"
          >
            <h2 id="close-title">¿Cerrar la competencia?</h2>
            <p>
              La clasificación será definitiva. Se cerrarán la inscripción, los
              votos y los comentarios.
            </p>
            <div className="panel-actions">
              <button
                className="secondary"
                autoFocus
                onClick={() => dialog.current?.close()}
              >
                Volver
              </button>
              <form action={finishCompetition}>
                <button className="primary" name="confirmed" value="yes">
                  Confirmar cierre
                </button>
              </form>
            </div>
          </dialog>
        </>
      )}
    </section>
  )
}
