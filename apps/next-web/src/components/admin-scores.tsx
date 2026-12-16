"use client"

import { useState } from "react"
import type { ScoreboardEntry } from "@workspace/db/organizer"
import { Icon } from "./icon"

type SortKey = "position" | "name" | "votes" | "stars" | "average"
type Direction = "ascending" | "descending"
type Sort = { key: SortKey; direction: Direction }
type Row = ScoreboardEntry & { position: number; average: number | null }

const columns: { key: SortKey; label: string; firstDirection: Direction }[] = [
  { key: "position", label: "Puesto", firstDirection: "ascending" },
  { key: "name", label: "Porfolio", firstDirection: "ascending" },
  { key: "votes", label: "Votos", firstDirection: "descending" },
  { key: "stars", label: "Estrellas", firstDirection: "descending" },
  { key: "average", label: "Media", firstDirection: "descending" },
]

const averageFormat = new Intl.NumberFormat("es", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})
const nameOrder = new Intl.Collator("es", {
  numeric: true,
  sensitivity: "base",
})

const tieBreakers: Sort[] = [
  { key: "average", direction: "descending" },
  { key: "stars", direction: "descending" },
  { key: "votes", direction: "descending" },
]

// Rounds to the decimal shown, so equal figures on screen count as a tie.
function averageStars({ stars, votes }: ScoreboardEntry): number | null {
  return votes ? Math.round((stars / votes) * 10) / 10 : null
}

function compareBy({ key, direction }: Sort, a: Row, b: Row): number {
  const sign = direction === "ascending" ? 1 : -1
  if (key === "name") return sign * nameOrder.compare(a.name, b.name)
  const left = a[key]
  const right = b[key]
  // Portfolios without votes have no average and stay last.
  if (left === null || right === null)
    return Number(left === null) - Number(right === null)
  return sign * (left - right)
}

// Ties put the best portfolio first, whatever the sort direction.
function compareRows(a: Row, b: Row, sort: Sort): number {
  for (const rule of [sort, ...tieBreakers]) {
    const order = compareBy(rule, a, b)
    if (order) return order
  }
  return 0
}

// Entries with equal stars arrive in registration order, the last tiebreaker.
export function AdminScores({ entries }: { entries: ScoreboardEntry[] }) {
  const [sort, setSort] = useState<Sort>({
    key: "position",
    direction: "ascending",
  })
  const rows = entries
    .map((entry, index) => ({
      ...entry,
      position: index + 1,
      average: averageStars(entry),
    }))
    .sort((a, b) => compareRows(a, b, sort))

  function sortBy(key: SortKey, firstDirection: Direction) {
    setSort((current) => {
      if (current.key !== key) return { key, direction: firstDirection }
      return {
        key,
        direction:
          current.direction === "ascending" ? "descending" : "ascending",
      }
    })
  }

  return (
    <div className="admin-scores">
      <table>
        <thead>
          <tr>
            {columns.map(({ key, label, firstDirection }) => {
              const direction = sort.key === key ? sort.direction : undefined
              return (
                <th key={key} scope="col" aria-sort={direction}>
                  <button
                    type="button"
                    onClick={() => sortBy(key, firstDirection)}
                  >
                    {label}
                    <Icon name={direction ?? "sortable"} />
                  </button>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>{row.position}</td>
              <th scope="row">
                <a
                  className="inline-link"
                  href={row.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {row.name}
                </a>
              </th>
              <td>{row.votes}</td>
              <td>{row.stars}</td>
              <td>
                {row.average === null ? "—" : averageFormat.format(row.average)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
