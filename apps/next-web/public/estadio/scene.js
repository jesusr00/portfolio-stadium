// A split-shell Poké Ball modeled with primitives. All reflections are generated locally.
;(() => {
  const field = document.getElementById("field")
  const canvas = document.getElementById("ball-canvas")
  const buttons = [...document.querySelectorAll("[data-ball]")]
  const types = [
    { name: "Poké Ball", shell: "#d82d25" },
    { name: "Ultra Ball", shell: "#252b38" },
    { name: "Master Ball", shell: "#6d3098" },
  ]
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")
  let selected = -1
  let requestedModel = 0
  const modelWeights = [1, 0, 0]
  let switchRevision = 0
  let switchFinished = Promise.resolve()
  const summonButton = document.getElementById("summon")
  const assetBase = document.currentScript.src || document.baseURI
  const usesPortfolios = document.documentElement.dataset.encounters === "portfolios"
  // Only the standalone demo and the review export use the historical catalog.
  let encounters = usesPortfolios ? [] : [
    [
      "Blastoise",
      "./assets/encounters/blastoise.gif",
      "./assets/cries/blastoise.mp3",
    ],
    [
      "Arcanine",
      "./assets/encounters/arcanine.gif",
      "./assets/cries/arcanine.mp3",
    ],
    [
      "Gyarados",
      "./assets/encounters/gyarados.gif",
      "./assets/cries/gyarados.mp3",
    ],
    ["Lapras", "./assets/encounters/lapras.gif", "./assets/cries/lapras.mp3"],
    ["Eevee", "./assets/encounters/eevee.gif", "./assets/cries/eevee.mp3"],
    [
      "Snorlax",
      "./assets/encounters/snorlax.gif",
      "./assets/cries/snorlax.mp3",
    ],
    [
      "Dragonite",
      "./assets/encounters/dragonite.gif",
      "./assets/cries/dragonite.mp3",
    ],
    ["Mewtwo", "./assets/encounters/mewtwo.gif", "./assets/cries/mewtwo.mp3"],
    [
      "Umbreon",
      "./assets/encounters/umbreon.gif",
      "./assets/cries/umbreon.mp3",
    ],
    [
      "Tyranitar",
      "./assets/encounters/tyranitar.gif",
      "./assets/cries/tyranitar.mp3",
    ],
    ["Lugia", "./assets/encounters/lugia.gif", "./assets/cries/lugia.mp3"],
    ["Ho-Oh", "./assets/encounters/ho-oh.gif", "./assets/cries/ho-oh.mp3"],
    [
      "Blaziken",
      "./assets/encounters/blaziken.gif",
      "./assets/cries/blaziken.mp3",
    ],
    [
      "Gardevoir",
      "./assets/encounters/gardevoir.gif",
      "./assets/cries/gardevoir.mp3",
    ],
    [
      "Metagross",
      "./assets/encounters/metagross.gif",
      "./assets/cries/metagross.mp3",
    ],
    [
      "Rayquaza",
      "./assets/encounters/rayquaza.gif",
      "./assets/cries/rayquaza.mp3",
    ],
    [
      "Garchomp",
      "./assets/encounters/garchomp.gif",
      "./assets/cries/garchomp.mp3",
    ],
    [
      "Lucario",
      "./assets/encounters/lucario.gif",
      "./assets/cries/lucario.mp3",
    ],
    [
      "Zoroark",
      "./assets/encounters/zoroark.gif",
      "./assets/cries/zoroark.mp3",
    ],
    [
      "Greninja",
      "./assets/encounters/greninja.gif",
      "./assets/cries/greninja.mp3",
    ],
    [
      "Venusaur",
      "./assets/encounters/venusaur.gif",
      "./assets/cries/venusaur.mp3",
    ],
    ["Raichu", "./assets/encounters/raichu.gif", "./assets/cries/raichu.mp3"],
    [
      "Ninetales",
      "./assets/encounters/ninetales.gif",
      "./assets/cries/ninetales.mp3",
    ],
    [
      "Psyduck",
      "./assets/encounters/psyduck.gif",
      "./assets/cries/psyduck.mp3",
    ],
    [
      "Alakazam",
      "./assets/encounters/alakazam.gif",
      "./assets/cries/alakazam.mp3",
    ],
    [
      "Machamp",
      "./assets/encounters/machamp.gif",
      "./assets/cries/machamp.mp3",
    ],
    [
      "Vaporeon",
      "./assets/encounters/vaporeon.gif",
      "./assets/cries/vaporeon.mp3",
    ],
    [
      "Articuno",
      "./assets/encounters/articuno.gif",
      "./assets/cries/articuno.mp3",
    ],
    ["Zapdos", "./assets/encounters/zapdos.gif", "./assets/cries/zapdos.mp3"],
    [
      "Moltres",
      "./assets/encounters/moltres.gif",
      "./assets/cries/moltres.mp3",
    ],
    ["Mew", "./assets/encounters/mew.gif", "./assets/cries/mew.mp3"],
    [
      "Ampharos",
      "./assets/encounters/ampharos.gif",
      "./assets/cries/ampharos.mp3",
    ],
    ["Espeon", "./assets/encounters/espeon.gif", "./assets/cries/espeon.mp3"],
    ["Scizor", "./assets/encounters/scizor.gif", "./assets/cries/scizor.mp3"],
    [
      "Houndoom",
      "./assets/encounters/houndoom.gif",
      "./assets/cries/houndoom.mp3",
    ],
    [
      "Suicune",
      "./assets/encounters/suicune.gif",
      "./assets/cries/suicune.mp3",
    ],
    [
      "Sceptile",
      "./assets/encounters/sceptile.gif",
      "./assets/cries/sceptile.mp3",
    ],
    [
      "Swampert",
      "./assets/encounters/swampert.gif",
      "./assets/cries/swampert.mp3",
    ],
    ["Flygon", "./assets/encounters/flygon.gif", "./assets/cries/flygon.mp3"],
    ["Absol", "./assets/encounters/absol.gif", "./assets/cries/absol.mp3"],
    ["Kyogre", "./assets/encounters/kyogre.gif", "./assets/cries/kyogre.mp3"],
    [
      "Groudon",
      "./assets/encounters/groudon.gif",
      "./assets/cries/groudon.mp3",
    ],
    [
      "Infernape",
      "./assets/encounters/infernape.gif",
      "./assets/cries/infernape.mp3",
    ],
    ["Luxray", "./assets/encounters/luxray.gif", "./assets/cries/luxray.mp3"],
    [
      "Gallade",
      "./assets/encounters/gallade.gif",
      "./assets/cries/gallade.mp3",
    ],
    [
      "Giratina",
      "./assets/encounters/giratina.gif",
      "./assets/cries/giratina.mp3",
    ],
    [
      "Serperior",
      "./assets/encounters/serperior.gif",
      "./assets/cries/serperior.mp3",
    ],
    [
      "Chandelure",
      "./assets/encounters/chandelure.gif",
      "./assets/cries/chandelure.mp3",
    ],
    [
      "Aegislash",
      "./assets/encounters/aegislash.gif",
      "./assets/cries/aegislash.mp3",
    ],
    [
      "Sylveon",
      "./assets/encounters/sylveon.gif",
      "./assets/cries/sylveon.mp3",
    ],
  ].map(([name, sprite, cry]) => ({ id: name, name, sprite, cry }))
  const status = document.getElementById("encounter-name")
  const reviewSelect = document.getElementById("review-pokemon")
  let reviewIndex = 0
  if (reviewSelect) {
    const reviewFirst = [
      "Articuno", "Ho-Oh", "Lugia", "Rayquaza", "Zapdos", "Moltres", "Kyogre",
    ]
    const order = (name) =>
      reviewFirst.includes(name) ? reviewFirst.indexOf(name) : reviewFirst.length
    encounters.sort(
      (a, b) => order(a.name) - order(b.name) || a.name.localeCompare(b.name, "es")
    )
    encounters.forEach(({ name }, index) =>
      reviewSelect.add(new Option(name, String(index)))
    )
  }
  let remaining = []
  let lastId
  function upcomingEntry() {
    if (reviewSelect) return encounters[reviewIndex]
    if (!encounters.length) return null
    if (!remaining.length) {
      remaining = [...encounters]
      for (let i = remaining.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[remaining[i], remaining[j]] = [remaining[j], remaining[i]]
      }
      // The last draw from one bag and the first draw from the next also differ.
      const end = remaining.length - 1
      if (remaining[end].id === lastId) {
        ;[remaining[0], remaining[end]] = [remaining[end], remaining[0]]
      }
    }
    return remaining.at(-1)
  }
  const embeddedViewer =
    window.parent !== window &&
    Boolean(document.currentScript.src) &&
    /^https?:$/.test(location.protocol)
  const mediaCacheReady = new Promise((resolve) => {
    if (!embeddedViewer || !window.frameElement?.matches(".stadium-viewer")) {
      resolve()
      return
    }
    if (
      window.parent.document.documentElement.dataset.stadiumMediaCache ===
      "ready"
    ) {
      resolve()
    } else {
      window.parent.addEventListener("stadium:media-cache-ready", resolve, {
        once: true,
      })
    }
  })
  // Cache compressed media. Only the upcoming and visible sprites need decoded images.
  const encounterFiles = new Map()
  function encounterFile(path, sprite) {
    const url = new URL(path, assetBase)
    if (!embeddedViewer && sprite) return Promise.resolve(url.href)
    if (encounterFiles.has(path)) return encounterFiles.get(path)
    const file = mediaCacheReady.then(async () => {
      if (usesPortfolios && encounterFiles.get(path) !== file)
        throw new Error("Encounter is no longer assigned")
      const response = await fetch(url, { cache: "force-cache" })
      if (!response.ok) throw new Error("Could not load " + url.pathname)
      const blob = await response.blob()
      const header = new Uint8Array(await blob.slice(0, 12).arrayBuffer())
      const signature = String.fromCharCode(...header)
      const valid = sprite
        ? (signature.startsWith("RIFF") && signature.slice(8) === "WEBP") ||
          (!usesPortfolios && /^GIF8[79]a/.test(signature))
        : signature.startsWith("ID3") ||
          (header[0] === 0xff && (header[1] & 0xe0) === 0xe0)
      if (!valid) throw new Error("Invalid encounter media: " + url.pathname)
      return sprite ? URL.createObjectURL(blob) : blob.arrayBuffer()
    })
    if (embeddedViewer) {
      encounterFiles.set(path, file)
      file.catch(() => {
        if (encounterFiles.get(path) === file) encounterFiles.delete(path)
      })
    }
    return file
  }
  let nextEncounter
  function prepareNext() {
    const entry = upcomingEntry()
    if (!entry) {
      nextEncounter = null
      return
    }
    if (sameMedia(entry, nextEncounter?.entry)) {
      nextEncounter.entry = entry
      return
    }
    const image = encounterFile(entry.sprite, true)
      .then(async (src) => {
        const image = new Image()
        image.src = src
        await image.decode()
        return image
      })
      .catch(() => null)
    const cry = encounterFile(entry.cry, false).catch(() => null)
    nextEncounter = { entry, image, cry }
  }
  function sameMedia(a, b) {
    return a && b && a.name === b.name && a.sprite === b.sprite && a.cry === b.cry
  }
  prepareNext()

  let rosterRevision = 0
  function updatePortfolios(portfolios) {
    const byId = new Map()
    for (const item of portfolios) {
      if (!item || typeof item.id !== "string" || !item.id ||
          typeof item.name !== "string" || !item.name || typeof item.url !== "string")
        continue
      try {
        const url = new URL(item.url)
        if (!/^https?:$/.test(url.protocol) || url.username || url.password) continue
        const { id, name, sprite, cry } = item
        if (![sprite, cry].every((path) =>
          typeof path === "string" && path.startsWith("/") &&
          new URL(path, location.href).origin === location.origin
        )) continue
        byId.set(id, { id, name, sprite, cry, url: url.href })
      } catch {
        // Ignore incomplete or invalid entries in the snapshot.
      }
    }
    const updated = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id))
    if (JSON.stringify(updated) === JSON.stringify(encounters)) return
    rosterRevision++
    const assignedFiles = new Set(updated.flatMap(({ sprite, cry }) => [sprite, cry]))
    for (const [path, file] of encounterFiles) {
      if (assignedFiles.has(path)) continue
      encounterFiles.delete(path)
      file.then((result) => {
        if (typeof result === "string") URL.revokeObjectURL(result)
      }, () => {})
    }
    const previousIds = new Set(encounters.map(({ id }) => id))
    encounters = updated
    remaining = remaining.map(({ id }) => byId.get(id)).filter(Boolean)
    if (remaining.length) {
      for (const entry of updated) {
        if (!previousIds.has(entry.id))
          remaining.splice(Math.floor(Math.random() * (remaining.length + 1)), 0, entry)
      }
    }
    if (activeRelease) {
      const entry = byId.get(activeRelease.entry.id)
      if (sameMedia(entry, activeRelease.entry)) activeRelease.entry = entry
      else finishSummon()
    }
    if (shownPortfolio) {
      const entry = byId.get(shownPortfolio.id)
      if (sameMedia(entry, shownPortfolio)) showPortfolio(entry)
      else clearStatus()
    } else if (!activeRelease) {
      clearStatus()
    }
    prepareNext()
  }
  const initialRoster = new Promise((resolve) => {
    if (!usesPortfolios || !embeddedViewer) return resolve()
    window.addEventListener("message", (event) => {
      if (event.source !== window.parent || event.origin !== location.origin ||
        event.data?.type !== "stadium:portfolios" || !Array.isArray(event.data.portfolios))
        return
      updatePortfolios(event.data.portfolios)
      resolve()
    })
    window.parent.postMessage("stadium:request-portfolios", location.origin)
  })

  function reportViewerError() {
    if (
      !embeddedViewer ||
      document.documentElement.dataset.stadiumReady === "error"
    )
      return
    document.documentElement.dataset.stadiumReady = "error"
    window.parent.postMessage("stadium:viewer-error", location.origin)
  }
  async function announceReady() {
    if (!embeddedViewer) return
    await initialRoster
    const revision = rosterRevision
    const first = nextEncounter
    const state = document.documentElement.dataset
    const total = encounters.length + buttons.length + 2 + Number(Boolean(first))
    let completed = 0
    function advance() {
      if (revision !== rosterRevision || state.stadiumReady === "error") return
      const progress = ++completed / total
      state.stadiumProgress = String(Math.floor(progress * 100))
      window.parent.postMessage(
        { type: "stadium:viewer-progress", progress },
        location.origin
      )
    }
    const queue = [...encounters]
    async function preloadEncounters() {
      while (queue.length && revision === rosterRevision) {
        const { sprite, cry } = queue.shift()
        await Promise.all([encounterFile(sprite, true), encounterFile(cry, false)])
        advance()
      }
    }
    try {
      advance() // The render path or its CSS fallback has been initialized.
      const arena = new Image()
      arena.src = new URL("./assets/arena.webp", assetBase).href
      await Promise.all([
        arena.decode().then(advance),
        ...buttons.map((button) =>
          button.querySelector("img").decode().then(advance)
        ),
        first?.image.then((image) => {
          if (!image) throw new Error("Could not decode the first encounter")
          advance()
        }),
        ...Array.from({ length: 3 }, preloadEncounters),
      ])
      if (revision !== rosterRevision) return announceReady()
      if (state.stadiumReady === "error") return
      state.stadiumReady = "true"
      window.parent.postMessage("stadium:viewer-ready", location.origin)
    } catch {
      if (revision !== rosterRevision) return announceReady()
      reportViewerError()
    }
  }
  let activeRelease = null
  let audioContext
  let cryOutput

  // Resume in the latch gesture so mobile browsers can play the later reveal.
  async function decodeCry(bytes) {
    try {
      if (!audioContext) {
        const Context = window.AudioContext || window.webkitAudioContext
        if (!Context) return null
        audioContext = new Context()
        cryOutput = audioContext.createGain()
        cryOutput.gain.value = 0.26
        cryOutput.connect(audioContext.destination)
      }
      const [data] = await Promise.all([bytes, audioContext.resume()])
      // Decoding detaches the input. Keep the original for a canceled release.
      return data ? await audioContext.decodeAudioData(data.slice(0)) : null
    } catch {
      // An unavailable audio device or sample must not block the visual encounter.
      return null
    }
  }
  async function playCry(decoded, release) {
    // The Pokémon first becomes visible after the opening 12% of the animation.
    const when =
      (audioContext?.currentTime ?? 0) +
      (reducedMotion.matches ? 0 : (summonDuration * 0.12) / 1000)
    const buffer = await decoded
    if (!buffer || activeRelease !== release || document.hidden) return
    const start = Math.max(when, audioContext.currentTime)
    const end = start + buffer.duration
    const attack = Math.min(0.045, buffer.duration * 0.12)
    const releaseTime = Math.min(0.14, buffer.duration * 0.22)
    const envelope = audioContext.createGain()
    const gain = envelope.gain
    gain.setValueAtTime(0, start)
    gain.linearRampToValueAtTime(1, start + attack)
    gain.setValueAtTime(1, end - releaseTime)
    gain.linearRampToValueAtTime(0, end)
    const source = audioContext.createBufferSource()
    source.buffer = buffer
    source.connect(envelope).connect(cryOutput)
    release.stopCry = () => {
      const now = audioContext.currentTime
      if (now >= end) return
      if (now <= start) {
        source.stop()
        return
      }
      // Start an interrupted fade at its current level, including during the attack.
      const level = Math.min(
        1,
        (now - start) / attack,
        (end - now) / releaseTime
      )
      const stop = Math.min(end, now + 0.06)
      gain.cancelScheduledValues(now)
      gain.setValueAtTime(level, now)
      gain.linearRampToValueAtTime(0, stop)
      source.stop(stop)
    }
    source.onended = () => {
      source.disconnect()
      envelope.disconnect()
      release.stopCry = null
    }
    source.start(start)
  }
  const summoned = field.querySelector(".summoned-pokemon")
  const still = document.createElement("canvas")
  still.className = "summoned-pokemon encounter-still"
  summoned.after(still)
  const trails = field.querySelector(".capture-trails")
  for (let i = 0; i < 14; i++) {
    const streak = document.createElement("i")
    streak.style.setProperty("--angle", (i * 360) / 14 - 11 + "deg")
    streak.style.setProperty("--reach", 72 + (i % 4) * 17 + "%")
    trails.append(streak)
  }
  const summonColors = ["#ffdf53", "#ffca4b", "#d19bff"]
  const summonDuration = 3600
  field.style.setProperty("--release-duration", summonDuration + "ms")
  let summonTime = null
  let finishTimer
  let poseChanged
  let changeShell
  let shownPortfolio
  let linkTimer
  const portfolioLink = document.createElement("a")
  const linkText = document.createElement("span")
  portfolioLink.target = "_blank"
  portfolioLink.rel = "noopener noreferrer"
  portfolioLink.append(linkText)
  function clearStatus() {
    clearTimeout(linkTimer)
    shownPortfolio = null
    status.replaceChildren()
  }
  function showPortfolio(entry) {
    shownPortfolio = entry
    portfolioLink.href = entry.url
    linkText.textContent = entry.url
    portfolioLink.title = entry.url
    if (!portfolioLink.isConnected) status.replaceChildren(portfolioLink)
  }
  function dismissLinkLater() {
    clearTimeout(linkTimer)
    if (!shownPortfolio || activeRelease) return
    linkTimer = setTimeout(() => {
      const hovering = matchMedia("(hover: hover)").matches && portfolioLink.matches(":hover")
      if (document.activeElement !== portfolioLink && !hovering) clearStatus()
    }, 6000)
  }
  portfolioLink.addEventListener("blur", dismissLinkLater)
  portfolioLink.addEventListener("pointerleave", dismissLinkLater)
  function finishSummon(keepLink = false) {
    clearTimeout(finishTimer)
    activeRelease?.stopCry?.()
    activeRelease = null
    if (keepLink === true && shownPortfolio) dismissLinkLater()
    else clearStatus()
    summonTime = null
    field.classList.remove("summoning")
    poseChanged?.()
    applyRequestedModel()
  }
  async function summon() {
    if (activeRelease) return
    clearTimeout(finishTimer)
    clearStatus()
    if (!nextEncounter) {
      status.textContent = "Aún no hay porfolios en el estadio."
      return
    }
    const { entry, image: sprite, cry } = nextEncounter
    const release = { entry }
    activeRelease = release
    if (!reviewSelect) {
      remaining.pop()
      lastId = entry.id
      nextEncounter = null
      prepareNext()
    }
    const decoded = decodeCry(cry)
    const [image] = await Promise.all([sprite, switchFinished])
    if (activeRelease !== release) return
    if (!image) {
      finishSummon()
      status.textContent = "Vuelve a tocar el botón para otro encuentro."
      finishTimer = setTimeout(finishSummon, summonDuration)
      if (reviewSelect) {
        nextEncounter = null
        prepareNext()
      }
      return
    }
    // Draw the sprite's first frame so the portable demo can use the same asset offline.
    still.width = image.naturalWidth
    still.height = image.naturalHeight
    still.getContext("2d")?.drawImage(image, 0, 0)
    summoned.src = image.src
    summoned.dataset.species = entry.name
    if (usesPortfolios) showPortfolio(release.entry)
    else status.textContent = "¡" + entry.name + "!"
    field.style.setProperty("--energy", summonColors[selected])
    field.classList.remove("summoning")
    void field.offsetWidth
    summonTime = 0
    field.style.setProperty("--release-delay", "0ms")
    field.classList.add("summoning")
    void playCry(decoded, release)
    clearTimeout(finishTimer)
    if (!poseChanged || reducedMotion.matches) {
      finishTimer = setTimeout(() => finishSummon(true), summonDuration)
    }
    poseChanged?.()
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) finishSummon()
  })
  window.addEventListener("pagehide", finishSummon)
  summonButton.addEventListener("click", summon)
  if (reviewSelect) {
    const position = document.getElementById("review-position")
    function preview(index) {
      finishSummon()
      if (index !== reviewIndex) {
        reviewIndex = index
        prepareNext()
      }
      reviewSelect.selectedIndex = reviewIndex
      position.textContent = reviewIndex + 1 + " / " + encounters.length
      void summon()
    }
    position.textContent = "1 / " + encounters.length
    reviewSelect.addEventListener("change", () =>
      preview(reviewSelect.selectedIndex)
    )
    document.querySelectorAll("[data-review-step]").forEach((button) => {
      button.addEventListener("click", () => {
        const step = Number(button.dataset.reviewStep)
        preview((reviewIndex + step + encounters.length) % encounters.length)
      })
    })
  }
  function transitionShell(index, immediate) {
    const revision = ++switchRevision
    const from = [...modelWeights]
    const start = performance.now()
    return new Promise((resolve) => {
      function frame(now) {
        // A fast second choice continues from the mixture currently on screen.
        if (revision !== switchRevision) return resolve()
        const progress =
          immediate || reducedMotion.matches || document.hidden
            ? 1
            : Math.max(0, Math.min(1, (now - start) / 440))
        const eased = 1 - (1 - progress) ** 3
        for (let i = 0; i < from.length; i++) {
          const target = i === index ? 1 : 0
          modelWeights[i] = from[i] + (target - from[i]) * eased
        }
        field.style.setProperty(
          "--marker-index",
          modelWeights[1] + 2 * modelWeights[2]
        )
        field.style.setProperty("--ultra-weight", modelWeights[1])
        field.style.setProperty("--master-weight", modelWeights[2])
        changeShell?.()
        if (progress < 1) requestAnimationFrame(frame)
        else resolve()
      }
      frame(start)
    })
  }

  function applyRequestedModel() {
    if (activeRelease || requestedModel === selected) return
    const initial = selected < 0
    selected = requestedModel
    const { name, shell } = types[selected]
    field.style.setProperty("--shell", shell)
    field.dataset.model = ["poke", "ultra", "master"][selected]
    clearStatus()
    buttons.forEach((button, i) => {
      button.removeAttribute("data-queued")
      button.setAttribute("aria-pressed", String(i === selected))
    })
    let action = "descubrir un Pokémon aleatorio"
    if (usesPortfolios) action = "descubrir un porfolio"
    if (reviewSelect) action = "ver el Pokémon seleccionado"
    const label = "Abrir la " + name + " para " + action
    canvas.setAttribute("aria-label", label)
    summonButton.setAttribute("aria-label", label)
    switchFinished = transitionShell(selected, initial)
  }
  buttons.forEach((button, i) => {
    button.addEventListener("click", () => {
      requestedModel = i
      buttons.forEach((item, j) =>
        item.toggleAttribute(
          "data-queued",
          Boolean(activeRelease) && j === i && i !== selected
        )
      )
      applyRequestedModel()
    })
  })

  function showFallback() {
    field.classList.remove("rendered")
    canvas.hidden = true
    canvas.tabIndex = -1
    field.setAttribute(
      "aria-label",
      "Vista estática de la Poké Ball seleccionada"
    )
  }
  applyRequestedModel()
  if (!window.THREE) {
    showFallback()
    reportViewerError()
    announceReady()
    return
  }
  const T = window.THREE
  let renderer
  try {
    renderer = new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    })
  } catch {
    showFallback()
    announceReady()
    return
  }
  renderer.setClearColor(0x000000, 0)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(34, 1, 0.1, 30)
  camera.position.set(0, 0, 5.05)
  const ball = new T.Group()
  scene.add(ball)
  // Rotate the upper shell around its rear seam, keeping its trim and markings together.
  const hinge = new T.Group()
  hinge.position.z = -0.96
  ball.add(hinge)
  const lid = new T.Group()
  lid.position.z = 0.96
  hinge.add(lid)

  // Softbox strips reflected in the lacquer keep the silhouette legible over the stadium.
  const env = document.createElement("canvas")
  env.width = 1024
  env.height = 512
  const ctx = env.getContext("2d")
  const sky = ctx.createLinearGradient(0, 0, 0, 512)
  ;[
    [0, "#aebeda"],
    [0.28, "#73819e"],
    [0.46, "#323b57"],
    [0.52, "#11172c"],
    [0.65, "#435471"],
    [1, "#8893ad"],
  ].forEach(([p, c]) => sky.addColorStop(p, c))
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 1024, 512)
  for (const [x, y, w, h, c] of [
    [90, 97, 205, 45, "#fcfdff"],
    [100, 149, 180, 8, "#b8d5f5"],
    [560, 111, 110, 53, "#effaff"],
    [719, 216, 256, 13, "#a8c8ff"],
    [500, 279, 230, 5, "#77b9ff"],
    [96, 295, 230, 5, "#c6d5f6"],
  ]) {
    ctx.fillStyle = c
    ctx.fillRect(x, y, w, h)
  }
  const envTexture = new T.CanvasTexture(env)
  envTexture.mapping = T.EquirectangularReflectionMapping
  envTexture.colorSpace = T.SRGBColorSpace
  const pmrem = new T.PMREMGenerator(renderer)
  const reflection = pmrem.fromEquirectangular(envTexture)
  scene.environment = reflection.texture
  envTexture.dispose()
  pmrem.dispose()

  const upper = new T.MeshPhysicalMaterial({
    color: types[0].shell,
    roughness: 0.24,
    metalness: 0.23,
    clearcoat: 1,
    clearcoatRoughness: 0.17,
    envMapIntensity: 1.25,
  })
  const lower = new T.MeshPhysicalMaterial({
    color: 0xe8eaf0,
    roughness: 0.26,
    metalness: 0.28,
    clearcoat: 0.8,
    envMapIntensity: 1.35,
  })
  const seal = new T.MeshStandardMaterial({
    color: 0x121722,
    metalness: 0.4,
    roughness: 0.34,
  })
  const steel = new T.MeshStandardMaterial({
    color: 0xa6b1bf,
    metalness: 0.84,
    roughness: 0.28,
  })
  const white = new T.MeshPhysicalMaterial({
    color: 0xf0f3f3,
    metalness: 0.18,
    roughness: 0.23,
    clearcoat: 0.9,
  })
  const R = 1.04,
    half = Math.PI / 2,
    gap = 0.052
  function mesh(geometry, material, parent = ball) {
    const part = new T.Mesh(geometry, material)
    parent.add(part)
    return part
  }
  mesh(
    new T.SphereGeometry(R, 96, 56, 0, 2 * Math.PI, 0, half - gap),
    upper,
    lid
  )
  mesh(
    new T.SphereGeometry(R, 96, 56, 0, 2 * Math.PI, half + gap, half - gap),
    lower
  )
  mesh(
    new T.SphereGeometry(R * 0.986, 96, 8, 0, 2 * Math.PI, half - gap, 2 * gap),
    seal
  )
  const lining = new T.MeshStandardMaterial({
    color: 0x2e374a,
    metalness: 0.65,
    roughness: 0.24,
    side: T.DoubleSide,
  })
  for (const [parent, y] of [
    [lid, 0.046],
    [ball, -0.022],
  ]) {
    const plate = mesh(new T.CircleGeometry(R * 0.99, 80), lining, parent)
    plate.rotation.x = -half
    plate.position.y = y
  }
  const core = mesh(
    new T.SphereGeometry(0.55, 36, 20, 0, 2 * Math.PI, 0, half),
    new T.MeshBasicMaterial({ color: 0xffdf53 })
  )
  core.scale.y = 0.23
  core.position.y = -0.014
  for (const y of [-0.064, 0.064]) {
    const edge = mesh(
      new T.TorusGeometry(1.035, 0.007, 8, 120),
      steel,
      y > 0 ? lid : ball
    )
    edge.rotation.x = half
    edge.position.y = y
  }
  const latch = new T.Group()
  ball.add(latch)
  function buttonDisk(radius, depth, z, material) {
    const disk = mesh(
      new T.CylinderGeometry(radius, radius, depth, 80),
      material,
      latch
    )
    disk.rotation.x = half
    disk.position.z = z
  }
  buttonDisk(0.325, 0.14, 0.976, seal)
  buttonDisk(0.245, 0.045, 1.054, steel)
  buttonDisk(0.22, 0.05, 1.081, lower)
  buttonDisk(0.161, 0.02, 1.11, seal)
  buttonDisk(0.148, 0.026, 1.123, white)
  // Raised shoulder markings distinguish the other two shells even without color.
  const markings = []
  const magenta = new T.MeshPhysicalMaterial({
    transparent: true,
    depthWrite: false,
    color: 0xec4eaa,
    roughness: 0.29,
    clearcoat: 0.95,
  })
  const gold = new T.MeshPhysicalMaterial({
    transparent: true,
    depthWrite: false,
    color: 0xfbc629,
    roughness: 0.29,
    clearcoat: 0.8,
  })
  for (const side of [-1, 1]) {
    const lon = Math.PI * 0.5 + side * 0.78
    const shoulder = mesh(new T.SphereGeometry(1, 36, 24), magenta, lid)
    const normal = new T.Vector3(side * 0.69, 0.61, 0.39).normalize()
    shoulder.position.copy(normal).multiplyScalar(R - 0.035)
    shoulder.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), normal)
    shoulder.scale.set(0.3, 0.24, 0.095)
    const stripe = mesh(
      new T.SphereGeometry(R + 0.011, 24, 30, lon - 0.16, 0.32, 0.22, 1.27),
      gold,
      lid
    )
    markings.push({ part: stripe, type: 1 }, { part: shoulder, type: 2 })
  }
  const bridge = mesh(
    new T.SphereGeometry(
      R + 0.012,
      48,
      14,
      Math.PI * 0.5 - 0.82,
      1.64,
      0.42,
      0.21
    ),
    gold,
    lid
  )
  markings.push({ part: bridge, type: 1 })

  const badge = document.createElement("canvas")
  badge.width = badge.height = 128
  const ink = badge.getContext("2d")
  ink.fillStyle = "#fff8ff"
  ink.beginPath()
  const letter = [
    [10, 109],
    [20, 20],
    [38, 20],
    [64, 60],
    [90, 20],
    [108, 20],
    [118, 109],
    [96, 109],
    [89, 60],
    [64, 91],
    [39, 60],
    [32, 109],
  ]
  letter.forEach(([x, y], i) => (i ? ink.lineTo(x, y) : ink.moveTo(x, y)))
  ink.closePath()
  ink.fill()
  const badgeMap = new T.CanvasTexture(badge)
  badgeMap.colorSpace = T.SRGBColorSpace
  const emblem = mesh(
    new T.SphereGeometry(R + 0.009, 28, 20, half - 0.3, 0.6, 0.68, 0.52),
    new T.MeshStandardMaterial({
      map: badgeMap,
      transparent: true,
      depthWrite: false,
      alphaTest: 0.001,
      roughness: 0.35,
    }),
    lid
  )
  markings.push({ part: emblem, type: 2 })
  const light = new T.DirectionalLight(0xfff6e7, 2.55)
  light.position.set(-3, 5, 4)
  scene.add(light)
  const edgeLight = new T.DirectionalLight(0x8fbfff, 2.05)
  edgeLight.position.set(4, 1, -2)
  scene.add(edgeLight)
  scene.add(new T.HemisphereLight(0xe7eeff, 0x545d7d, 0.79))

  let yaw = -0.08,
    pitch = 0.09,
    drag,
    visible = true,
    frame = 0,
    time = 0,
    previous = 0
  const smooth = (from, to, value) => T.MathUtils.smoothstep(value, from, to)
  function draw() {
    const age = summonTime === null ? 1 : summonTime / summonDuration
    const reduced = reducedMotion.matches
    const open = reduced
      ? age < 1
        ? 1
        : 0
      : smooth(0.04, 0.27, age) * (1 - smooth(0.78, 0.99, age))
    const recoil =
      reduced || age >= 0.22
        ? 0
        : Math.sin((age / 0.22) * Math.PI * 2) * 0.11 * (1 - age / 0.22)
    hinge.rotation.x = -1.65 * open
    ball.scale.setScalar(1 - 0.76 * open)
    ball.rotation.set(
      pitch,
      yaw * (1 - open) - 0.62 * open,
      -0.045 + recoil + 0.2 * open
    )
    const hover = reduced ? 0 : Math.sin(time * Math.PI / 2) * 0.055
    ball.position.y = hover - 1.12 * open
    renderer.render(scene, camera)
  }
  function animate(now) {
    frame = 0
    if (!visible || document.hidden || canvas.hidden) return
    const delta = previous ? Math.min(now - previous, 125) : 0
    time = Math.min(4, time + delta / 1000)
    // Sample the shell and its composited particle effects on the same frame.
    if (summonTime !== null && !reducedMotion.matches) {
      summonTime += delta
      field.style.setProperty("--release-delay", -summonTime + "ms")
      if (summonTime >= summonDuration) finishSummon(true)
    }
    previous = now
    draw()
    if (!reducedMotion.matches && (time < 4 || summonTime !== null))
      frame = requestAnimationFrame(animate)
  }
  function refresh() {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    previous = 0
    if (visible && !document.hidden) frame = requestAnimationFrame(animate)
  }
  function resize() {
    const { width, height } = field.getBoundingClientRect()
    renderer.setSize(width, height, false)
    camera.aspect = width / Math.max(height, 1)
    camera.updateProjectionMatrix()
    draw()
  }
  const shellColors = types.map(({ shell }) => new T.Color(shell))
  const tint = new T.Color()
  changeShell = () => {
    upper.color.setRGB(0, 0, 0)
    shellColors.forEach((color, i) => {
      upper.color.add(tint.copy(color).multiplyScalar(modelWeights[i]))
    })
    core.material.color.set(summonColors[selected])
    markings.forEach(({ part, type }) => {
      part.material.opacity = modelWeights[type]
      part.visible = modelWeights[type] > 0
    })
    if (!frame) draw()
  }
  poseChanged = () => {
    draw()
    if (summonTime !== null && !frame && !reducedMotion.matches) refresh()
  }
  // The variants share the shell geometry. Draw all markings while still visible so
  // the Ultra and Master materials, vertex buffers and badge texture reach the GPU.
  if (embeddedViewer) renderer.render(scene, camera)
  changeShell()
  resize()
  field.classList.add("rendered")
  announceReady()
  const observer = new ResizeObserver(resize)
  observer.observe(field)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (!visible && activeRelease) finishSummon()
    refresh()
  }).observe(field)
  reducedMotion.addEventListener("change", () => {
    finishSummon()
    refresh()
  })
  document.addEventListener("visibilitychange", refresh)
  const ray = new T.Raycaster()
  const pointer = new T.Vector2()
  function onLatch(e) {
    if (summonTime !== null) return false
    const rect = canvas.getBoundingClientRect()
    pointer.set(
      (2 * (e.clientX - rect.left)) / rect.width - 1,
      1 - (2 * (e.clientY - rect.top)) / rect.height
    )
    ray.setFromCamera(pointer, camera)
    if (!ray.intersectObject(latch, true).length) return false
    // A turned sphere can put the switch behind the shell at the same screen position.
    const front = ray
      .intersectObject(ball, true)
      .find((hit) => hit.object.visible)
    return front?.object.parent === latch
  }
  const dragThreshold = 6
  canvas.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      yaw,
      pitch,
      startedOnLatch: onLatch(e),
      moved: false,
    }
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener("pointermove", (e) => {
    if (!drag) {
      if (e.pointerType !== "touch")
        canvas.classList.toggle("over-switch", onLatch(e))
      return
    }
    if (e.pointerId !== drag.id) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) < dragThreshold) return
    drag.moved = true
    canvas.classList.remove("over-switch")
    yaw = drag.yaw + dx * 0.012
    pitch = Math.max(-1.25, Math.min(1.25, drag.pitch + dy * 0.008))
    draw()
  })
  canvas.addEventListener("pointerup", (e) => {
    if (drag?.id !== e.pointerId) return
    const tap =
      !drag.moved &&
      drag.startedOnLatch &&
      Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < dragThreshold
    drag = null
    if (tap && onLatch(e)) {
      canvas.classList.remove("over-switch")
      summon()
    }
  })
  canvas.addEventListener("pointerleave", () =>
    canvas.classList.remove("over-switch")
  )
  canvas.addEventListener("lostpointercapture", (e) => {
    if (drag?.id === e.pointerId) drag = null
  })
  // Assistive technologies can activate a button without pointer coordinates.
  canvas.addEventListener("click", (e) => {
    if (e.detail === 0) summon()
  })
  canvas.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      if (!e.repeat) summon()
      return
    }
    const offsets = {
      ArrowLeft: [-0.14, 0],
      ArrowRight: [0.14, 0],
      ArrowUp: [0, -0.14],
      ArrowDown: [0, 0.14],
    }
    if (!offsets[e.key]) return
    e.preventDefault()
    const [x, y] = offsets[e.key]
    yaw += x
    pitch = Math.max(-1.25, Math.min(1.25, pitch + y))
    draw()
  })
  canvas.addEventListener("webglcontextlost", () => {
    visible = false
    poseChanged = changeShell = undefined
    finishSummon()
    observer.disconnect()
    if (frame) cancelAnimationFrame(frame)
    showFallback()
  })
  refresh()
})()
