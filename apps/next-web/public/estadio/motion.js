// The embedded arena uses the same preference and change events as the stadium.
;(() => {
  const owner = window.frameElement?.matches("iframe.stadium-viewer")
    ? window.parent
    : window
  if (!owner.stadiumMotion) {
    const key = "portfolio-stadium:motion"
    const system = owner.matchMedia("(prefers-reduced-motion: reduce)")
    let paused = false
    try {
      paused = owner.localStorage.getItem(key) === "paused"
    } catch {
      // Keep the preference for this visit when storage is unavailable.
    }
    const motion = new owner.EventTarget()
    Object.defineProperty(motion, "matches", {
      get: () => paused || system.matches,
    })
    Object.defineProperty(motion, "systemReduced", {
      get: () => system.matches,
    })
    function sync() {
      owner.document.documentElement.toggleAttribute(
        "data-motion-paused",
        motion.matches
      )
      motion.dispatchEvent(new owner.Event("change"))
    }
    motion.setPaused = (value) => {
      paused = value
      try {
        owner.localStorage.setItem(key, value ? "paused" : "on")
      } catch {
        /* The in-memory choice still applies. */
      }
      sync()
    }
    owner.stadiumMotion = motion
    system.addEventListener("change", sync)
    owner.addEventListener("storage", (event) => {
      if (event.key !== key && event.key !== null) return
      paused = event.newValue === "paused"
      sync()
    })
    sync()
  }
  const motion = owner.stadiumMotion
  window.stadiumMotion = motion
  if (owner !== window) {
    const sync = () =>
      document.documentElement.toggleAttribute(
        "data-motion-paused",
        motion.matches
      )
    function connect() {
      sync()
      motion.addEventListener("change", sync)
    }
    connect()
    window.addEventListener("pageshow", connect)
    window.addEventListener("pagehide", () =>
      motion.removeEventListener("change", sync)
    )
  }
})()
