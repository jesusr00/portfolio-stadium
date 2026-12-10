import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { Standings } from "@workspace/db/league"
import { afterEach, beforeAll, expect, test, vi } from "vitest"
import { LeagueStandings } from "./standings"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}))
vi.mock("@/app/actions", () => ({ saveRating: vi.fn() }))
vi.mock("@/app/portfolio-news-actions", () => ({
  markPortfolioNewsSeen: vi.fn(),
}))
vi.mock("./motion-preference", () => ({ useAnimationsPaused: () => false }))
vi.mock("./stadium-portfolios", () => ({
  beginStandingsVote: () => () => true,
  observeScoreboard: () => () => {},
}))

beforeAll(() => {
  // jsdom does not implement modal dialogs.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true
  }
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false
  }
})

afterEach(cleanup)

const viewerId = "00000000-0000-4000-8000-000000000000"

function entry(index: number): Standings["entries"][number] {
  return {
    id: `00000000-0000-4000-8000-00000000000${index}`,
    name: `Porfolio ${index}`,
    url: `https://liga.example/${index}`,
    hasPreview: false,
    previewVersion: "1",
    pokemon: "Pikachu",
    media: {
      name: "Pikachu",
      sprite: "/pikachu.webp",
      portrait: "/pikachu.png",
      cry: "/pikachu.ogg",
    },
    news: null,
  }
}

test.each([false, true])(
  "public landing shows the daily draw while open and all entries after closing (closed=%s)",
  (closed) => {
    const entries = [1, 2, 3].map(entry)
    render(
      <LeagueStandings
        initial={{ closed, entries }}
        dailyDraw={{
          id: entries[1].id,
          expiresAt: 10_000,
          refreshAfterMs: 10_000,
        }}
      />
    )
    screen.getByRole("heading", {
      name: closed ? "Clasificación final" : "Porfolio del día",
    })
    const links = screen.getAllByRole("link", { name: /^Porfolio \d+$/ })
    expect(links.map((link) => link.textContent)).toEqual(
      closed ? entries.map((item) => item.name) : [entries[1].name]
    )
    expect(document.querySelector('a[href="/vote"]') !== null).toBe(!closed)
  }
)

test("a trainer with three saved votes can open the dialog for a fourth portfolio", async () => {
  const entries = [1, 2, 3, 4].map(entry)
  render(
    <LeagueStandings
      initial={{ closed: false, entries }}
      viewerId={viewerId}
      initialRatings={entries
        .slice(0, 3)
        .map((rated) => ({ recipientId: rated.id, stars: 4 }))}
    />
  )

  const vote = screen.getByRole("button", { name: "Votar por Porfolio 4" })
  expect(vote).toHaveProperty("disabled", false)
  await userEvent.click(vote)

  expect(screen.getByRole("dialog")).toHaveProperty("open", true)
  screen.getByRole("heading", { name: "Votar por Porfolio 4" })
})
