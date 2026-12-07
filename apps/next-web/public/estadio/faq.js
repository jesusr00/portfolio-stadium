;(() => {
  const animations = new Map()
  const motion =
    window.stadiumMotion || matchMedia("(prefers-reduced-motion: reduce)")
  motion.addEventListener("change", () => {
    if (motion.matches)
      for (const animation of animations.values()) animation.finish()
  })

  document.addEventListener("click", (event) => {
    const summary = event.target.closest?.(".rule-list summary")
    if (!summary || motion.matches) return
    const details = summary.parentElement
    const answer = details.querySelector(".rule-answer")
    if (!answer?.animate) return
    event.preventDefault()

    const opening = !details.open || details.hasAttribute("data-closing")
    const from = details.open ? answer.getBoundingClientRect().height : 0
    animations.get(details)?.cancel()
    // Keep the native details expanded until the closing animation finishes.
    details.open = true
    details.toggleAttribute("data-closing", !opening)
    const to = opening ? answer.getBoundingClientRect().height : 0
    const animation = answer.animate(
      [{ height: from + "px" }, { height: to + "px" }],
      { duration: 280, easing: "ease-in-out", fill: "both" }
    )
    animations.set(details, animation)
    animation.onfinish = () => {
      if (animations.get(details) !== animation) return
      details.open = opening
      details.removeAttribute("data-closing")
      animations.delete(details)
      animation.cancel()
    }
  })
})()
