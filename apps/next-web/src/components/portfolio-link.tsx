"use client"

import Image from "next/image"
import { useState } from "react"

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
    <a
      className="rank-portfolio"
      href={entry.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onOpen}
      onAuxClick={(event) => {
        if (event.button === 1) onOpen?.()
      }}
    >
      {src ? (
        <Image
          unoptimized
          width={160}
          height={96}
          src={src}
          alt=""
          className="rank-preview"
          onError={() => setFailed((current) => [...current, src])}
        />
      ) : (
        <span className="rank-preview preview-placeholder" aria-hidden="true">
          {entry.name.trim().slice(0, 1).toUpperCase()}
        </span>
      )}
      <span>
        <strong>{entry.name}</strong>
        {isOwn && <span className="own-portfolio">Tu porfolio</span>}
      </span>
      <small>
        {entry.url.replace(/^https?:\/\//i, "")}
        {"\u00a0"}
        <span aria-hidden="true">↗</span>
      </small>
    </a>
  )
}
