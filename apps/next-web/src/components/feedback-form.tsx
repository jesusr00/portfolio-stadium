"use client"

import { startTransition, useActionState, useState } from "react"
import { sendFeedback, updateComment } from "@/app/actions"
import { markPortfolioNewsSeen } from "@/app/portfolio-news-actions"

type Entry = { id: string; name: string; url: string }

export function FeedbackForm({
  entries,
  submissionId,
}: {
  entries: Entry[]
  submissionId: string
}) {
  const [state, submit, pending] = useActionState(sendFeedback, {
    submissionId,
    sent: false,
    error: "",
  })
  const [dismissed, setDismissed] = useState<typeof state | null>(null)
  return (
    <form
      className="editor"
      action={submit}
      onChange={() => setDismissed(state)}
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        // Keep the draft on validation errors. A successful send gets fresh fields.
        startTransition(() => submit(data))
      }}
    >
      <FeedbackFields
        key={state.submissionId}
        entries={entries}
        pending={pending}
      />
      {state !== dismissed && state.error && <p role="alert">{state.error}</p>}
      <div className="panel-actions">
        <button className="primary" type="submit" disabled={pending}>
          {pending ? "Enviando…" : "Enviar feedback"}
        </button>
        <span className="notice" role="status">
          {state !== dismissed && state.sent ? "Comentario enviado." : ""}
        </span>
      </div>
    </form>
  )
}

function FeedbackFields({
  entries,
  pending,
}: {
  entries: Entry[]
  pending: boolean
}) {
  const [recipient, setRecipient] = useState("")
  const [comment, setComment] = useState("")
  const entry = entries.find((item) => item.id === recipient)
  return (
    <>
      <label htmlFor="recipient">Porfolio de destino</label>
      <select
        id="recipient"
        name="recipient"
        required
        disabled={pending}
        value={recipient}
        onChange={(event) => setRecipient(event.target.value)}
      >
        <option value="">Elige un porfolio</option>
        {entries.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      {entry && (
        <a
          className="inline-link"
          href={entry.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => void markPortfolioNewsSeen(entry.id)}
          onAuxClick={(event) => {
            if (event.button === 1) void markPortfolioNewsSeen(entry.id)
          }}
        >
          Visitar el porfolio de {entry.name} ↗
        </a>
      )}
      <label htmlFor="comment">Tu comentario</label>
      <textarea
        id="comment"
        name="comment"
        rows={5}
        readOnly={pending}
        maxLength={2000}
        required
        aria-describedby="feedback-visibility"
        value={comment}
        onChange={(event) => setComment(event.target.value)}
      />
      <p className="field-hint" id="feedback-visibility">
        La persona que lo reciba verá tu nombre en Mi porfolio.
      </p>
    </>
  )
}

export function SentCommentEditor({
  item,
}: {
  item: { submissionId: string; recipient: string; comment: string }
}) {
  const [draft, setDraft] = useState(item.comment)
  const [result, submit, pending] = useActionState(updateComment, null)
  const [dismissed, setDismissed] = useState<typeof result>(null)
  const message = !pending && result !== dismissed ? result : null
  return (
    <form action={submit}>
      <input type="hidden" name="id" value={item.submissionId} />
      <label htmlFor={item.submissionId}>Para {item.recipient}</label>
      <textarea
        id={item.submissionId}
        name="comment"
        value={draft}
        readOnly={pending}
        required
        maxLength={2000}
        onChange={(event) => {
          setDraft(event.target.value)
          setDismissed(result)
        }}
      />
      <div className="panel-actions">
        <button className="secondary" disabled={pending}>
          {pending ? "Guardando…" : "Guardar cambios"}
        </button>
        <span className="notice" role="status">
          {message?.saved && message.message}
        </span>
        {message && !message.saved && (
          <span role="alert">{message.message}</span>
        )}
      </div>
    </form>
  )
}
