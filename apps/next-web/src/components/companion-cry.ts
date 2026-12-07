// Match the soft attack and release of encounters in the stadium viewer.
export function companionCry(
  url: string,
  signal: AbortSignal,
  soundEnabled: () => boolean
) {
  let context: AudioContext | undefined
  let decoded: Promise<AudioBuffer> | undefined
  let fadeOut: (() => void) | undefined
  let generation = 0

  function stop() {
    generation++
    fadeOut?.()
    fadeOut = undefined
  }
  async function play() {
    stop()
    if (
      signal.aborted ||
      document.hidden ||
      !soundEnabled() ||
      !navigator.userActivation?.hasBeenActive
    )
      return
    const current = generation
    try {
      const ctx = (context ??= new AudioContext())
      decoded ??= fetch(url, { signal, cache: "force-cache" })
        .then((r) => {
          if (!r.ok) throw new Error("Grito no disponible")
          return r.arrayBuffer()
        })
        .then((bytes) => ctx.decodeAudioData(bytes))
        .catch((error) => {
          decoded = undefined
          throw error
        })
      const [buffer] = await Promise.all([decoded, ctx.resume()])
      if (
        current !== generation ||
        signal.aborted ||
        document.hidden ||
        !soundEnabled()
      )
        return
      const level = 0.12
      const start = ctx.currentTime
      const end = start + buffer.duration
      const attack = Math.min(0.045, buffer.duration * 0.12)
      const release = Math.min(0.14, buffer.duration * 0.22)
      const envelope = ctx.createGain()
      const gain = envelope.gain
      gain.setValueAtTime(0, start)
      gain.linearRampToValueAtTime(level, start + attack)
      gain.setValueAtTime(level, end - release)
      gain.linearRampToValueAtTime(0, end)
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.connect(envelope).connect(ctx.destination)
      fadeOut = () => {
        const now = ctx.currentTime
        if (now >= end) return
        const at = Math.min(end, now + 0.06)
        gain.cancelScheduledValues(now)
        gain.setValueAtTime(
          level * Math.min(1, (now - start) / attack, (end - now) / release),
          now
        )
        gain.linearRampToValueAtTime(0, at)
        source.stop(at)
      }
      source.onended = () => {
        source.disconnect()
        envelope.disconnect()
        if (current === generation) fadeOut = undefined
      }
      source.start(start)
    } catch {
      // Browser autoplay policies and unavailable audio devices keep the gesture silent.
    }
  }
  signal.addEventListener(
    "abort",
    () => {
      stop()
      if (context && context.state !== "closed")
        void context.close().catch(() => {})
    },
    { once: true }
  )
  return { play, stop }
}
