// One player belongs to the stadium layout so navigation keeps the same playhead.
;(() => {
  const track = document.getElementById("stadium-music")
  const preferenceKey = "portfolio-stadium:music"
  let enabled = true
  try {
    enabled = localStorage.getItem(preferenceKey) !== "off"
  } catch {
    // The portable demo also works when storage is unavailable.
  }
  let context
  function syncButton() {
    const button = document.getElementById("music-toggle")
    if (!button) return
    button.setAttribute("aria-pressed", String(enabled))
    if (!enabled) button.title = "Reproducir Boss Battle Theme"
    else if (track.paused || (context && context.state !== "running"))
      button.title = "La música sonará al interactuar. Pulsa para silenciar."
    else button.title = "Silenciar Boss Battle Theme"
  }
  function enableVolumeControl() {
    if (context) return
    const Audio = window.AudioContext || window.webkitAudioContext
    if (Audio) {
      try {
        context = new Audio()
        const volume = context.createGain()
        volume.gain.value = 0.16
        context
          .createMediaElementSource(track)
          .connect(volume)
          .connect(context.destination)
        context.addEventListener("statechange", syncButton)
        return
      } catch {
        context = null
      }
    }
    track.volume = 0.16
  }
  function startMusic() {
    if (!enabled) return
    enableVolumeControl()
    if (context && context.state !== "running")
      void context.resume().catch(syncButton)
    if (track.paused)
      void track.play().catch((error) => {
        if (error.name === "NotAllowedError" || error.name === "AbortError")
          return
        enabled = false
        syncButton()
      })
  }
  function startOnGesture(event) {
    if (event.isTrusted && !event.target.closest?.("#music-toggle"))
      startMusic()
  }
  function listenForGestures(doc) {
    doc?.addEventListener("click", startOnGesture, true)
    doc?.addEventListener("keydown", startOnGesture, true)
  }
  listenForGestures(document)
  // Gestures in the same-origin arena iframe do not bubble into the header's document.
  function listenInArena(frame) {
    if (frame?.matches?.("iframe.stadium-viewer"))
      listenForGestures(frame.contentDocument)
  }
  listenInArena(document.querySelector("iframe.stadium-viewer"))
  document.addEventListener(
    "load",
    (event) => listenInArena(event.target),
    true
  )
  document.addEventListener("click", (event) => {
    if (!event.target.closest?.("#music-toggle")) return
    enabled = !enabled
    try {
      localStorage.setItem(preferenceKey, enabled ? "on" : "off")
    } catch {
      // Keep the choice for this visit.
    }
    if (enabled) startMusic()
    else track.pause()
    syncButton()
  })
  track.addEventListener("play", syncButton)
  track.addEventListener("pause", syncButton)
  window.addEventListener("pageshow", syncButton)
  syncButton()
  startMusic()
})()
