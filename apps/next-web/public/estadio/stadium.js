;(() => {
  const credits = document.getElementById("credits")
  const access = document.getElementById("access")
  const accessButton = document.getElementById("access-button")
  const aliasInput = document.getElementById("demo-alias")
  const aliasKey = "portfolio-stadium:demo-alias"
  let alias = ""
  try {
    alias = sessionStorage.getItem(aliasKey) || ""
  } catch {
    /* Local files can run without browser storage. */
  }
  function showAccount() {
    accessButton.textContent = alias ? "Salir" : "Iniciar sesión"
    accessButton.title = alias
  }
  function saveAlias(value) {
    alias = value
    try {
      if (alias) sessionStorage.setItem(aliasKey, alias)
      else sessionStorage.removeItem(aliasKey)
    } catch {
      /* Keep the alias for the current visit. */
    }
    showAccount()
  }
  showAccount()
  accessButton.addEventListener("click", () => {
    if (alias) saveAlias("")
    else {
      aliasInput.value = ""
      access.showModal()
      aliasInput.focus()
    }
  })
  access
    .querySelector("form")
    .addEventListener("submit", () => saveAlias(aliasInput.value.trim()))
  const league = document.querySelector("#demo-league")
  const panels = Array.from(league.querySelectorAll("[data-panel]"))
  const status = document.querySelector("#demo-status")
  const titles = ["Mi porfolio", "Votación", "Dar feedback"]
  const key = "portfolio-stadium:league:"
  const memory = new Map()
  const aliasId = () => alias.normalize("NFKC").toLowerCase()
  const byId = (id) => document.getElementById(id)
  function write(group, id, value) {
    const item = key + group + ":" + id
    const data = JSON.stringify(value)
    memory.set(item, data)
    try {
      localStorage.setItem(item, data)
    } catch {
      /* Available for this visit. */
    }
  }
  function read(group) {
    const prefix = key + group + ":"
    const items = new Map(memory)
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const item = localStorage.key(i)
        if (item?.startsWith(prefix))
          items.set(item, localStorage.getItem(item))
      }
    } catch {
      /* Use this visit's records. */
    }
    return [...items]
      .filter(([item]) => item.startsWith(prefix))
      .map(([, data]) => JSON.parse(data))
  }
  const target = byId("demo-recipient")
  const picks = [...league.querySelectorAll("[data-pick]")]
  let requestedSection = null
  let others = []
  function updateVisit() {
    const chosen = others.find((entry) => entry.id === target.value)
    const link = byId("demo-visit")
    link.hidden = !chosen
    if (chosen) link.href = chosen.url
    else link.removeAttribute("href")
  }
  target.addEventListener("change", updateVisit)
  function openLeague(index) {
    if (!alias) {
      requestedSection = index
      aliasInput.value = ""
      access.showModal()
      aliasInput.focus()
      return
    }
    byId("demo-title").textContent = titles[index]
    panels.forEach((panel, i) => {
      panel.hidden = i !== index
    })
    status.textContent = ""
    const entries = read("portfolio")
    const me = aliasId()
    others = entries
      .filter((entry) => entry.id !== me)
      .sort((a, b) => a.name.localeCompare(b.name))
    byId("demo-url").value = entries.find((entry) => entry.id === me)?.url || ""
    const inbox = byId("demo-inbox")
    inbox.replaceChildren()
    const messages = read("feedback")
      .filter((item) => item.to === me)
      .sort((a, b) => b.time - a.time)
    for (const msg of messages) {
      const li = document.createElement("li"),
        author = document.createElement("strong"),
        text = document.createElement("p")
      author.textContent = msg.by
      text.textContent = msg.body
      li.append(author, text)
      inbox.append(li)
    }
    byId("demo-inbox-empty").hidden = messages.length > 0
    for (const select of [target, ...picks]) {
      select.replaceChildren(
        new Option("Elige un porfolio", ""),
        ...others.map((entry) => new Option(entry.name, entry.id))
      )
    }
    const ballot = read("ballot").find((item) => item.voter === me)
    picks.forEach((pick, i) => {
      pick.value = ballot?.choices[i] || ""
    })
    byId("demo-ballot").hidden = others.length < 3
    byId("demo-ballot-empty").hidden = others.length >= 3
    const list = byId("demo-entries")
    list.replaceChildren(
      ...others.map((entry) => {
        const li = document.createElement("li"),
          link = document.createElement("a")
        link.textContent = entry.name + " ↗"
        link.href = entry.url
        link.target = "_blank"
        link.rel = "noopener noreferrer"
        li.append(link)
        return li
      })
    )
    byId("demo-feedback").hidden = !others.length
    byId("demo-feedback-empty").hidden = !!others.length
    byId("demo-comment").value = ""
    updateVisit()
    if (!league.open) league.showModal()
  }
  document
    .querySelectorAll("[data-arena]")
    .forEach((button) =>
      button.addEventListener("click", () =>
        openLeague(Number(button.dataset.arena))
      )
    )
  access.addEventListener("close", () => {
    const pending = requestedSection
    requestedSection = null
    if (alias && pending !== null) openLeague(pending)
  })
  byId("demo-profile").addEventListener("submit", (event) => {
    event.preventDefault()
    const input = byId("demo-url")
    let url
    try {
      url = new URL(input.value.trim())
    } catch {
      /* Show the validation message below. */
    }
    if (
      !url ||
      !["https:", "http:"].includes(url.protocol) ||
      url.username ||
      url.password
    ) {
      status.textContent =
        "Escribe un enlace válido que empiece por https:// o http://."
      return
    }
    write("portfolio", aliasId(), { id: aliasId(), name: alias, url: url.href })
    status.textContent = "Porfolio guardado."
  })
  byId("demo-feedback").addEventListener("submit", (event) => {
    event.preventDefault()
    const body = byId("demo-comment").value.trim()
    if (!body || !others.some((item) => item.id === target.value)) {
      status.textContent = "Elige un porfolio y escribe tu comentario."
      return
    }
    const uid = Date.now() + "-" + Math.random().toString(36).slice(2)
    write("feedback", uid, {
      to: target.value,
      by: alias,
      body,
      time: Date.now(),
    })
    byId("demo-comment").value = ""
    status.textContent = "Comentario enviado."
  })
  byId("demo-ballot").addEventListener("submit", (event) => {
    event.preventDefault()
    const choices = picks.map((pick) => pick.value)
    if (
      new Set(choices).size !== 3 ||
      !choices.every((id) => others.some((item) => item.id === id))
    ) {
      status.textContent = "Elige tres porfolios diferentes."
      return
    }
    write("ballot", aliasId(), { voter: aliasId(), choices })
    status.textContent = "Papeleta guardada."
  })
  document
    .getElementById("credits-open")
    .addEventListener("click", () => credits.showModal())
  ;[league, credits, access].forEach((dialog) => {
    dialog
      .querySelector("[data-close]")
      .addEventListener("click", () => dialog.close())
    dialog.addEventListener("click", (e) => {
      if (e.target !== dialog) return
      const rect = dialog.getBoundingClientRect()
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      )
        dialog.close()
    })
  })

  const soundButton = document.getElementById("sound-toggle")
  let audio,
    sound = false
  function chime(strong = false) {
    if (!sound || !audio) return
    const t = audio.currentTime
    const oscillator = audio.createOscillator(),
      gain = audio.createGain()
    oscillator.type = "sine"
    oscillator.frequency.setValueAtTime(strong ? 540 : 420, t)
    oscillator.frequency.setValueAtTime(strong ? 810 : 580, t + 0.055)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.06, t + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.17)
    oscillator.connect(gain)
    gain.connect(audio.destination)
    oscillator.onended = () => {
      oscillator.disconnect()
      gain.disconnect()
    }
    oscillator.start(t)
    oscillator.stop(t + 0.18)
  }
  soundButton.addEventListener("click", async () => {
    if (!sound) {
      const Context = window.AudioContext
      if (!Context) {
        soundButton.disabled = true
        soundButton.title = "Audio no disponible"
        return
      }
      try {
        audio ??= new Context()
        await audio.resume()
      } catch {
        return
      }
    }
    sound = !sound
    soundButton.setAttribute("aria-pressed", String(sound))
    soundButton.setAttribute(
      "aria-label",
      (sound ? "Desactivar" : "Activar") + " sonido de los controles"
    )
    soundButton.querySelector("b").textContent = sound ? "on" : "off"
    chime(true)
  })
  document.addEventListener("click", (e) => {
    if (
      e.target.closest("button,a,summary") &&
      !e.target.closest("#sound-toggle")
    )
      chime()
  })
})()
