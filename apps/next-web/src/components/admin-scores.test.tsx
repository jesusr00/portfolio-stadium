import { cleanup, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, expect, test } from "vitest"
import { AdminScores } from "./admin-scores"

afterEach(cleanup)

const entries = [
  { name: "Zoe", votes: 4, stars: 12 },
  { name: "Álvaro", votes: 2, stars: 10 },
  { name: "Bruno", votes: 10, stars: 10 },
  { name: "Carla", votes: 0, stars: 0 },
].map((entry) => ({
  ...entry,
  id: entry.name,
  url: "https://liga.example/",
}))

function names() {
  return screen.getAllByRole("rowheader").map((cell) => cell.textContent)
}

const header = (name: string) => screen.getByRole("columnheader", { name })

test("starts in ranking order", () => {
  render(<AdminScores entries={entries} />)
  expect(names()).toEqual(["Zoe", "Álvaro", "Bruno", "Carla"])
  expect(header("Puesto").getAttribute("aria-sort")).toBe("ascending")
})

test.each([
  {
    column: "Puesto",
    first: ["Carla", "Bruno", "Álvaro", "Zoe"],
    second: ["Zoe", "Álvaro", "Bruno", "Carla"],
  },
  {
    column: "Porfolio",
    first: ["Álvaro", "Bruno", "Carla", "Zoe"],
    second: ["Zoe", "Carla", "Bruno", "Álvaro"],
  },
  {
    column: "Votos",
    first: ["Bruno", "Zoe", "Álvaro", "Carla"],
    second: ["Carla", "Álvaro", "Zoe", "Bruno"],
  },
  {
    column: "Estrellas",
    first: ["Zoe", "Álvaro", "Bruno", "Carla"],
    second: ["Carla", "Álvaro", "Bruno", "Zoe"],
  },
  {
    column: "Media",
    first: ["Álvaro", "Zoe", "Bruno", "Carla"],
    second: ["Bruno", "Zoe", "Álvaro", "Carla"],
  },
])("sorts by $column in both directions", async ({ column, first, second }) => {
  render(<AdminScores entries={entries} />)
  const button = within(header(column)).getByRole("button")
  await userEvent.click(button)
  expect(names()).toEqual(first)
  await userEvent.click(button)
  expect(names()).toEqual(second)
})

test.each([
  {
    tie: "average by stars, using the rounded figure",
    column: "Media",
    // 4.25 and 4.33 are both shown as 4.3.
    rows: [
      ["More stars", 4, 17],
      ["Fewer stars", 3, 13],
    ],
  },
  {
    tie: "average and stars by votes",
    column: "Media",
    // 4.17 and 4.2 are both shown as 4.2.
    rows: [
      ["Fewer votes", 119, 500],
      ["More votes", 120, 500],
    ],
    expected: ["More votes", "Fewer votes"],
  },
  {
    tie: "stars by average",
    column: "Estrellas",
    rows: [
      ["Lower average", 6, 24],
      ["Higher average", 5, 24],
    ],
    expected: ["Higher average", "Lower average"],
  },
  {
    tie: "votes by average",
    column: "Votos",
    rows: [
      ["Higher average", 5, 24],
      ["Lower average", 5, 20],
    ],
  },
  {
    tie: "every score by registration",
    column: "Media",
    rows: [
      ["Registered first", 5, 20],
      ["Registered later", 5, 20],
    ],
  },
] as {
  tie: string
  column: string
  rows: [string, number, number][]
  expected?: string[]
}[])("breaks ties in $tie", async ({ column, rows, expected }) => {
  render(
    <AdminScores
      entries={rows.map(([name, votes, stars]) => ({
        id: name,
        name,
        votes,
        stars,
        url: "https://liga.example/",
      }))}
    />
  )
  const best = expected ?? rows.map(([name]) => name)
  const button = within(header(column)).getByRole("button")
  await userEvent.click(button)
  expect(names()).toEqual(best)
  await userEvent.click(button)
  expect(names()).toEqual(best)
})

test("keeps the order and ranking positions when scores refresh", async () => {
  const { rerender } = render(<AdminScores entries={entries} />)
  await userEvent.click(within(header("Votos")).getByRole("button"))
  rerender(
    <AdminScores
      entries={entries.map((entry) =>
        entry.name === "Álvaro" ? { ...entry, votes: 20 } : entry
      )}
    />
  )
  expect(names()).toEqual(["Álvaro", "Bruno", "Zoe", "Carla"])
  expect(header("Votos").getAttribute("aria-sort")).toBe("descending")
  expect(header("Puesto").hasAttribute("aria-sort")).toBe(false)
  expect(screen.getAllByRole("row")[1].querySelector("td")?.textContent).toBe(
    "2"
  )
})
