"use client"

import { useState } from "react"
import { saveBallot } from "@/app/actions"

const places = [
  { name: "first", label: "Primer favorito" },
  { name: "second", label: "Segundo favorito" },
  { name: "third", label: "Tercer favorito" },
]

export function BallotForm({
  entries,
  saved,
}: {
  entries: { id: string; name: string }[]
  saved: { first: string; second: string; third: string } | null
}) {
  const [picks, setPicks] = useState(
    saved ? [saved.first, saved.second, saved.third] : ["", "", ""]
  )
  function select(index: number, id: string) {
    setPicks((previous) =>
      previous.map((choice, i) => {
        if (i === index) return id
        if (id && choice === id) return previous[index]
        return choice
      })
    )
  }
  return (
    <form className="editor ballot" action={saveBallot}>
      {places.map((place, index) => (
        <div key={place.name}>
          <label htmlFor={place.name}>{place.label}</label>
          <select
            id={place.name}
            name={place.name}
            required
            value={picks[index]}
            onChange={(event) => select(index, event.target.value)}
          >
            <option value="">Elige un porfolio</option>
            {entries.map((entry) => (
              <option value={entry.id} key={entry.id}>
                {entry.name}
              </option>
            ))}
          </select>
        </div>
      ))}
      <button className="primary" type="submit">
        {saved ? "Actualizar papeleta" : "Guardar papeleta"}
      </button>
    </form>
  )
}
