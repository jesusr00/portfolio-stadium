// One player belongs to the stadium layout so navigation keeps the same playhead.
;(function installStadiumMusic() {
  const track = document.getElementById("stadium-music")
  if (!track) {
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", installStadiumMusic, {
        once: true,
      })
    return
  }
  const toggleSelector = "#music-toggle"
  const atEntrance = () =>
    Boolean(document.querySelector("#stadium-entrance[open]"))
  const preferenceKey = "portfolio-stadium:music"
  let enabled = true
  try {
    enabled = localStorage.getItem(preferenceKey) !== "off"
  } catch {
    // The portable demo also works when storage is unavailable.
  }
  let context, volume
  const crowd = document.getElementById("entrance-ambience")
  const crowdFadeDuration = 3000
  let crowdGain, crowdFadeFrame
  const musicLevel = 0.16
  const musicDelay = 1000
  const fadeDuration = 2000
  let landingReady = false
  let fadeStarted = false
  let volumeInitialized = false
  let resumeAt = 0
  let elementFade
  function bringInMusic() {
    if (!landingReady || !enabled || track.paused || fadeStarted) return
    if (context && context.state !== "running") return
    if (track.seeking || track.readyState < HTMLMediaElement.HAVE_CURRENT_DATA)
      return
    // WebKit can count the silent pause as played time when the media resumes.
    if (resumeAt !== null) {
      const position = resumeAt
      resumeAt = null
      if (track.currentTime > position + 0.05) {
        track.currentTime = position
        return
      }
    }
    fadeStarted = true
    if (context && volume) {
      const now = context.currentTime
      volume.gain.setValueAtTime(0, now)
      volume.gain.linearRampToValueAtTime(musicLevel, now + fadeDuration / 1000)
      return
    }
    const start = performance.now()
    function fade(now) {
      const progress = Math.max(0, Math.min(1, (now - start) / fadeDuration))
      track.volume = musicLevel * progress
      if (progress < 1) elementFade = requestAnimationFrame(fade)
    }
    elementFade = requestAnimationFrame(fade)
  }
  async function playInSync(clip, start) {
    await clip.play()
    const elapsed = (performance.now() - start) / 1000
    if (
      !clip.paused &&
      Number.isFinite(clip.duration) &&
      Math.abs(clip.currentTime - elapsed) > 0.12
    )
      clip.currentTime = Math.min(elapsed, clip.duration)
  }

  function fadeOutCrowd() {
    if (!crowd || crowd.paused) return 0
    if (crowdGain) {
      const now = context.currentTime
      crowdGain.gain.setValueAtTime(1, now)
      crowdGain.gain.linearRampToValueAtTime(0, now + crowdFadeDuration / 1000)
    } else {
      const start = performance.now()
      function fade(now) {
        const progress = Math.max(
          0, Math.min(1, (now - start) / crowdFadeDuration)
        )
        crowd.volume = 1 - progress
        if (progress < 1) crowdFadeFrame = requestAnimationFrame(fade)
      }
      crowdFadeFrame = requestAnimationFrame(fade)
    }
    return crowdFadeDuration
  }
  function syncButton() {
    const button = document.querySelector(toggleSelector)
    if (!button) return
    button.setAttribute("aria-pressed", String(enabled))
    if (!enabled) button.title = "Activar Boss Battle Theme"
    else if (
      landingReady && (track.paused || (context && context.state !== "running"))
    )
      button.title = "La música sonará al interactuar. Pulsa para silenciar."
    else button.title = "Silenciar Boss Battle Theme"
  }
  function enableVolumeControl() {
    if (volumeInitialized) return
    volumeInitialized = true
    const Audio = window.AudioContext || window.webkitAudioContext
    if (Audio) {
      try {
        context = new Audio()
        volume = context.createGain()
        volume.gain.value = 0
        context
          .createMediaElementSource(track)
          .connect(volume)
          .connect(context.destination)
        context.addEventListener("statechange", () => {
          syncButton()
          bringInMusic()
        })
        return
      } catch {
        context = null
      }
    }
    track.volume = 0
  }
  function startMusic() {
    if (!enabled) return
    enableVolumeControl()
    if (context && context.state !== "running")
      void context.resume().catch(syncButton)
    if (!track.paused) {
      bringInMusic()
      return
    }
    void track
      .play()
      .then(() => {
        if (landingReady) bringInMusic()
        else {
          // Keep the gesture's playback permission, then discard the priming audio buffer.
          track.pause()
          track.load()
        }
      })
      .catch((error) => {
        if (error.name !== "NotAllowedError" && error.name !== "AbortError")
          enabled = false
        syncButton()
      })
  }
  function scheduleLandingMusic() {
    document.getElementById("entrance-steps")?.pause()
    function waitForMusic() {
      window.setTimeout(() => {
        landingReady = true
        startMusic()
      }, musicDelay)
    }
    const remaining = fadeOutCrowd()
    if (remaining) {
      window.setTimeout(() => {
        crowd.pause()
        waitForMusic()
      }, remaining)
    } else waitForMusic()
  }
  function startOnGesture(event) {
    if (
      !atEntrance() &&
      event.isTrusted &&
      !event.target.closest?.(toggleSelector)
    )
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
    if (!event.target.closest?.(toggleSelector)) return
    enabled = !enabled
    try {
      localStorage.setItem(preferenceKey, enabled ? "on" : "off")
    } catch {
      // Keep the choice for this visit.
    }
    if (enabled && !atEntrance()) startMusic()
    else {
      crowd?.pause()
      document.getElementById("entrance-steps")?.pause()
      if (fadeStarted) resumeAt = track.currentTime
      track.pause()
      cancelAnimationFrame(elementFade)
      if (volume && context) {
        volume.gain.cancelScheduledValues(context.currentTime)
        volume.gain.setValueAtTime(0, context.currentTime)
      } else if (volumeInitialized) track.volume = 0
      fadeStarted = false
    }
    syncButton()
  })
  track.addEventListener("play", syncButton)
  track.addEventListener("playing", bringInMusic)
  track.addEventListener("seeked", bringInMusic)
  track.addEventListener("pause", syncButton)
  window.addEventListener("pageshow", syncButton)
  syncButton()
  document.addEventListener("stadium:enter", (event) => {
    if (!enabled) return
    startMusic()
    if (!event.detail?.walking) return
    const start = performance.now()
    const steps = document.getElementById("entrance-steps")
    if (steps) void playInSync(steps, start).catch(() => {})
    if (crowd) {
      const source = context?.createMediaElementSource(crowd)
      if (source) {
        crowdGain = context.createGain()
        source.connect(crowdGain).connect(context.destination)
      }
      function release() {
        cancelAnimationFrame(crowdFadeFrame)
        source?.disconnect()
        crowdGain?.disconnect()
      }
      crowd.addEventListener("pause", release, { once: true })
      void playInSync(crowd, start).catch(release)
    }
  })
  if (atEntrance())
    document.addEventListener("stadium:arrive", scheduleLandingMusic, {
      once: true,
    })
  else scheduleLandingMusic()
})()
