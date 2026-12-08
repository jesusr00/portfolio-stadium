"use client"

import { useState } from "react"
import { linkOpenHandlers } from "@/lib/link-open"
import { ExpandablePreview } from "./expandable-preview"

type Portfolio = {
  id: string
  name: string
  url: string
  hasPreview: boolean
  previewVersion: string
}

export function PortfolioLink({
  entry,
  isOwn,
  onOpen,
}: {
  entry: Portfolio
  isOwn: boolean
  onOpen?: () => void
}) {
  const [failed, setFailed] = useState<string[]>([])
  const base = "/api/previews/" + entry.id + "?v=" + entry.previewVersion
  const sources = entry.hasPreview
    ? [base, base + "&source=og"]
    : [base + "&source=og"]
  const src = sources.find((item) => !failed.includes(item))
  return (
    <div className="rank-portfolio">
      {src ? (
        <ExpandablePreview
          width={160}
          height={96}
          src={src}
          label={`Captura de ${entry.name}`}
          className="rank-preview"
          onError={() => setFailed((current) => [...current, src])}
        />
      ) : (
        <span className="rank-preview preview-placeholder" aria-hidden="true">
          {entry.name.trim().slice(0, 1).toUpperCase()}
        </span>
      )}
      <a
        className="rank-portfolio-link"
        href={entry.url}
        target="_blank"
        rel="noopener noreferrer"
        {...(onOpen && linkOpenHandlers(onOpen))}
      >
        <strong>{entry.name}</strong>
        {isOwn && <span className="own-portfolio">Tu porfolio</span>}
      </a>
      <small>
        {entry.url.replace(/^https?:\/\//i, "")}
        {"\u00a0"}
        <span aria-hidden="true">↗</span>
      </small>
    </div>
  )
}
