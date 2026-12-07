import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import { runInNewContext } from "node:vm"

const player = readFileSync(
  new URL("../public/estadio/music.js", import.meta.url),
  "utf8"
)

test("stadium clicks and mute changes preserve the silence between tracks", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] })
  const track = Object.assign(new EventTarget(), {
    currentTime: 0,
    duration: 171.494,
    readyState: 4,
    paused: true,
    starts: 0,
    async play() {
      this.starts++
      this.paused = false
    },
    pause() {
      this.paused = true
    },
  })
  const document = Object.assign(new EventTarget(), {
    querySelector: () => null,
    getElementById: (id) => (id === "stadium-music" ? track : null),
  })
  const window = Object.assign(new EventTarget(), { setTimeout })
  runInNewContext(player, {
    document,
    window,
    HTMLMediaElement: { HAVE_CURRENT_DATA: 2 },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    performance,
  })
  function click(toggle) {
    const event = new Event("click")
    Object.defineProperty(event, "isTrusted", { value: true })
    Object.defineProperty(event, "target", {
      value: { closest: () => toggle },
    })
    document.dispatchEvent(event)
  }
  function finish() {
    track.pause()
    track.currentTime = track.duration
    track.dispatchEvent(new Event("ended"))
  }

  t.mock.timers.tick(1000)
  await Promise.resolve()
  assert.equal(track.starts, 1)
  finish()
  t.mock.timers.tick(900)
  click(false)
  click(true)
  click(true)
  t.mock.timers.tick(1099)
  assert.equal(track.starts, 1)
  t.mock.timers.tick(1)
  await Promise.resolve()
  assert.equal(track.starts, 2)
  assert.equal(track.currentTime, 0)

  finish()
  click(true)
  t.mock.timers.tick(3000)
  click(false)
  assert.equal(track.starts, 2)
  click(true)
  assert.equal(track.starts, 3)
  assert.equal(track.currentTime, 0)
})
