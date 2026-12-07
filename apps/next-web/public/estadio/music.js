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
  let context, volume, closingGain
  const crowd = document.getElementById("entrance-ambience")
  const crowdFadeDuration = 3000
  let crowdGain, crowdFadeFrame
  const musicLevel = 0.16
  const musicDelay = 1000
  const fadeDuration = 2000
  const closingSeconds = 4
  const repeatDelay = 2000
  let repeatTimer = null
  let landingReady = false
  let fadeStarted = false
  let volumeInitialized = false
  let resumeAt = 0
  let elementFade, closingFrame
  let elementLevel = 0
  function closingLevel() {
    if (!Number.isFinite(track.duration)) return 1
    return Math.max(
      0,
      Math.min(1, (track.duration - track.currentTime) / closingSeconds)
    )
  }
  function scheduleClosingFade() {
    cancelAnimationFrame(closingFrame)
    if (!fadeStarted || track.paused || !Number.isFinite(track.duration)) return
    const remaining = Math.max(0, track.duration - track.currentTime)
    const level = closingLevel()
    if (context && closingGain) {
      const now = context.currentTime
      const rate = track.playbackRate
      closingGain.gain.cancelScheduledValues(now)
      closingGain.gain.setValueAtTime(level, now)
      if (rate <= 0 || !remaining) return
      if (remaining > closingSeconds)
        closingGain.gain.setValueAtTime(
          1,
          now + (remaining - closingSeconds) / rate
        )
      closingGain.gain.linearRampToValueAtTime(0, now + remaining / rate)
    } else {
      track.volume = elementLevel * level
      if (remaining > 0 && remaining <= closingSeconds)
        closingFrame = requestAnimationFrame(scheduleClosingFade)
    }
  }
  function silenceMusic() {
    cancelAnimationFrame(elementFade)
    cancelAnimationFrame(closingFrame)
    elementLevel = 0
    if (context && volume) {
      volume.gain.cancelScheduledValues(context.currentTime)
      volume.gain.setValueAtTime(0, context.currentTime)
    } else if (volumeInitialized) track.volume = 0
    fadeStarted = false
  }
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
    scheduleClosingFade()
    if (context && volume) {
      const now = context.currentTime
      volume.gain.setValueAtTime(0, now)
      volume.gain.linearRampToValueAtTime(musicLevel, now + fadeDuration / 1000)
      return
    }
    const start = performance.now()
    function fade(now) {
      const progress = Math.max(0, Math.min(1, (now - start) / fadeDuration))
      elementLevel = musicLevel * progress
      track.volume = elementLevel * closingLevel()
      if (progress < 1) elementFade = requestAnimationFrame(fade)
    }
    elementFade = requestAnimationFrame(fade)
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
          0,
          Math.min(1, (now - start) / crowdFadeDuration)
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
    const hint = document.getElementById("music-help")
    const action = enabled ? "Silenciar música" : "Activar música"
    if (hint && hint.textContent !== action) hint.textContent = action
  }
  // Escape also dismisses a hovered hint when keyboard focus is elsewhere.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return
    for (const control of document.querySelectorAll(
      ".playback-control:is(:hover, :focus-within)"
    )) control.dataset.dismissed = ""
  })
  function resetHint(event) {
    const control = event.target.closest?.(".playback-control")
    if (control && !control.contains(event.relatedTarget))
      delete control.dataset.dismissed
  }
  document.addEventListener("pointerover", resetHint)
  document.addEventListener("focusin", resetHint)
  function enableVolumeControl() {
    if (volumeInitialized) return
    volumeInitialized = true
    const Audio = window.AudioContext || window.webkitAudioContext
    if (Audio) {
      try {
        context = new Audio()
        volume = context.createGain()
        closingGain = context.createGain()
        volume.gain.value = 0
        context
          .createMediaElementSource(track)
          .connect(volume)
          .connect(closingGain)
          .connect(context.destination)
        context.addEventListener("statechange", () => {
          syncButton()
          bringInMusic()
          if (context.state === "running") scheduleClosingFade()
        })
        return
      } catch {
        context = null
      }
    }
    track.volume = 0
  }
  function startMusic() {
    if (!enabled || repeatTimer !== null || track.ended) return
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
        // Keep the gesture's playback permission and buffered opening for the landing.
        else track.pause()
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
      silenceMusic()
    }
    syncButton()
  })
  track.addEventListener("play", syncButton)
  track.addEventListener("playing", bringInMusic)
  track.addEventListener("seeked", bringInMusic)
  for (const event of ["playing", "seeked", "durationchange", "ratechange"])
    track.addEventListener(event, scheduleClosingFade)
  track.addEventListener("timeupdate", () => {
    if (!context) scheduleClosingFade()
  })
  track.addEventListener("ended", () => {
    silenceMusic()
    resumeAt = 0
    repeatTimer = window.setTimeout(() => {
      repeatTimer = null
      track.currentTime = 0
      if (!atEntrance()) startMusic()
      syncButton()
    }, repeatDelay)
    syncButton()
  })
  track.addEventListener("pause", syncButton)
  window.addEventListener("pageshow", syncButton)
  syncButton()
  document.addEventListener("stadium:enter", (event) => {
    if (!enabled) return
    startMusic()
    if (!event.detail?.walking) return
    const steps = document.getElementById("entrance-steps")
    if (steps) void steps.play().catch(() => {})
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
      void crowd.play().catch(release)
    }
  })
  if (atEntrance())
    document.addEventListener("stadium:arrive", scheduleLandingMusic, {
      once: true,
    })
  else scheduleLandingMusic()
})()
