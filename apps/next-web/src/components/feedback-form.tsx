"use client"

import { startTransition, useActionState, useState } from "react"
import { sendFeedback } from "@/app/actions"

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
  return (
    <form
      className="editor"
      action={submit}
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
        sent={state.sent}
        error={state.error}
      />
      <button className="primary" type="submit" disabled={pending}>
        {pending ? "Enviando…" : "Enviar feedback"}
      </button>
    </form>
  )
}

function FeedbackFields({
  entries,
  sent,
  error,
}: {
  entries: Entry[]
  sent: boolean
  error: string
}) {
  const [recipient, setRecipient] = useState("")
  const [comment, setComment] = useState("")
  const entry = entries.find((item) => item.id === recipient)
  return (
    <>
      {sent && !recipient && !comment && (
        <p className="notice" role="status">
          Comentario enviado.
        </p>
      )}
      <label htmlFor="recipient">Porfolio de destino</label>
      <select
        id="recipient"
        name="recipient"
        required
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
        >
          Visitar el porfolio de {entry.name} ↗
        </a>
      )}
      <label htmlFor="comment">Tu comentario</label>
      <textarea
        id="comment"
        name="comment"
        rows={5}
        maxLength={2000}
        required
        aria-describedby="feedback-visibility"
        value={comment}
        onChange={(event) => setComment(event.target.value)}
      />
      <p className="field-hint" id="feedback-visibility">
        La persona que lo reciba verá tu alias en Mi porfolio.
      </p>
      {error && <p role="alert">{error}</p>}
    </>
  )
}
