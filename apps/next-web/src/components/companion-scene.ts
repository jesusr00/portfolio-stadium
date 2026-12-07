import * as THREE from "three"
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js"
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js"
import type { LargeCompanionFrame } from "../lib/large-companion-frames"
import { getStadiumMotion } from "./motion-preference"

type CompanionGesture = "attack" | "roar"
export type CompanionControls = {
  motions: { value: string; label: string }[]
  perform: (value: string) => void
}

const clipNames: Record<string, string> = {
  attack: "Atacar",
  strike: "Atacar",
  roar: "Rugir",
  glad: "Alegrarse",
  happy: "Alegrarse",
  damage: "Recibir un golpe",
  sleeploop: "Dormir",
  idle: "Descansar",
  battleidle: "Ponerse en guardia",
  walk: "Caminar",
  run: "Correr",
  flywalk: "Volar",
  flyidle: "Planear",
  swimwalk: "Nadar",
  swimidle: "Flotar",
  psy: "Ataque psíquico",
  "001jump_s": "Iniciar salto",
  "001jump_e": "Aterrizar",
  "001jump_l": "Saltar",
  "001ko": "Debilitarse",
  "001walk": "Caminar",
  "001run": "Correr",
  "001aidle": "Descansar",
}

function releaseModel(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>()
  const skeletons = new Set<THREE.Skeleton>()
  const materials = new Set<THREE.Material>()
  const textures = new Set<THREE.Texture>()
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return
    geometries.add(node.geometry)
    if (node instanceof THREE.SkinnedMesh) skeletons.add(node.skeleton)
    for (const material of [node.material].flat()) {
      materials.add(material)
      for (const value of Object.values(material))
        if (value instanceof THREE.Texture) textures.add(value)
    }
  })
  for (const geometry of geometries) geometry.dispose()
  for (const skeleton of skeletons) skeleton.dispose()
  for (const material of materials) material.dispose()
  for (const texture of textures) {
    texture.dispose()
    texture.source.data?.close?.()
  }
}

function companionActions(gltf: GLTF, mixer: THREE.AnimationMixer) {
  const catalog = gltf.scene.userData.companion
  function action(...names: string[]) {
    const clip = names
      .map((name) => THREE.AnimationClip.findByName(gltf.animations, name))
      .find(Boolean)
    if (!clip) throw new Error("Falta una animación del compañero")
    return mixer.clipAction(clip)
  }
  return {
    idle: action(
      catalog?.idle,
      "battleidle",
      "idle",
      "flyidle",
      "swimidle",
      "model_skeleton|001aidle"
    ),
    move: action(
      catalog?.move,
      "walk",
      "flywalk",
      "swimwalk",
      "swimidle",
      "model_skeleton|001run"
    ),
    attack: action(
      catalog?.attack,
      "attack",
      "strike",
      "model_skeleton|001fight_b"
    ),
    roar: action("roar", "glad", "model_skeleton|001fight_d"),
  }
}

function removeExtraTravel(clip: THREE.AnimationClip) {
  // A native swim/walk gesture can travel several body lengths. Leave its
  // stroke and stride intact while holding its root on the companion's path.
  if (!/(?:walk|run)$/i.test(clip.name)) return
  const root = clip.tracks.find(
    (track) => track.name.toLowerCase() === "origin.position"
  )
  if (!root || root.times.length < 2) return
  const last = root.times.length - 1
  const duration = root.times[last] - root.times[0]
  if (!duration) return
  const travel = new THREE.Vector3()
    .fromArray(root.values, last * 3)
    .sub(new THREE.Vector3().fromArray(root.values))
  for (let i = 1; i <= last; i++) {
    const progress = (root.times[i] - root.times[0]) / duration
    root.values[i * 3] -= travel.x * progress
    root.values[i * 3 + 1] -= travel.y * progress
    root.values[i * 3 + 2] -= travel.z * progress
  }
}

type Phase = "idle" | "move" | CompanionGesture
type Point = [number, number, number]
type Bounds = { min: Point; max: Point; travel?: Point }

const phases: Phase[] = ["idle", "move", "attack", "roar"]
const regularField = {
  restHeight: 1.7,
  restLength: 2.8,
  halfHeight: 1.62,
  edgeMargin: 0.16,
  minWalkDepth: 0.26,
  maxWalkDepth: 0.49,
  minWalkWidth: 0.3,
  maxWalkWidth: 1.15,
}

const largeField = {
  ...regularField,
  restHeight: 3.1,
  restLength: 5.8,
  edgeMargin: 0.12,
  minWalkDepth: 0.12,
  maxWalkDepth: 0.33,
  minWalkWidth: 0.16,
}

function modelFraming(
  root: THREE.Object3D,
  field: typeof regularField,
  pitch: number,
  swimming: boolean
) {
  root.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      node.frustumCulled = false
      if (!node.geometry.hasAttribute("normal"))
        node.geometry.computeVertexNormals()
    }
  })
  let bounds: Record<Phase, Bounds> = root.userData.companion?.bounds
  if (!bounds?.move) {
    const box = new THREE.Box3().setFromObject(root, true)
    if (box.isEmpty()) throw new Error("Modelo sin geometría")
    const pose = { min: box.min.toArray(), max: box.max.toArray() }
    bounds = { idle: pose, move: pose, attack: pose, roar: pose }
  }

  // Normalize once in the resting pose. A leap or a spread wing needs
  // headroom in the field, while the size of the animal stays the same.
  const { min, max } = bounds.idle
  const restHeight = Math.max(0.001, max[1] - min[1])
  const scale = Math.min(
    field.restHeight / restHeight,
    field.restLength / Math.max(0.001, max[0] - min[0], max[2] - min[2])
  )
  const offsets = {} as Record<Phase, THREE.Vector3>
  let radius = 0
  let above = 0
  let below = 0
  for (const phase of phases) {
    const pose = bounds[phase]
    // Some walk clips start high above the model origin. Preserve their
    // hover and in-clip vertical motion relative to the same patch of turf.
    const hover = THREE.MathUtils.clamp(
      pose.min[1] - min[1],
      0,
      restHeight * 0.1
    )
    offsets[phase] = new THREE.Vector3(
      -(pose.min[0] + pose.max[0]) / 2,
      swimming ? -(pose.min[1] + pose.max[1]) / 2 : -pose.min[1] + hover,
      -(pose.min[2] + pose.max[2]) / 2
    ).multiplyScalar(scale)
    const reach =
      (scale *
        Math.hypot(pose.max[0] - pose.min[0], pose.max[2] - pose.min[2])) /
      2
    // Horizontal turns use the full diagonal. For the vertical camera fit, use
    // the depth of the body so an extended tail does not pull the camera back.
    const bodyDepth =
      (scale * Math.max(pose.max[0] - pose.min[0], pose.max[2] - pose.min[2])) /
      2
    const top = scale * pose.max[1] + offsets[phase].y
    const bottom = scale * pose.min[1] + offsets[phase].y
    radius = Math.max(radius, reach)
    above = Math.max(above, top * Math.cos(pitch) + bodyDepth * Math.sin(pitch))
    below = Math.max(
      below,
      bodyDepth * Math.sin(pitch) - bottom * Math.cos(pitch)
    )
  }
  return {
    scale,
    offsets,
    radius,
    above,
    below,
    travel: new THREE.Vector3().fromArray(bounds.move.travel ?? [0, 0, 0]),
    footprint: THREE.MathUtils.clamp((max[0] - min[0]) * scale, 0.85, 2.7),
  }
}

// A few clips send the body far from its origin or unfurl a long tail during
// a blend. Keep their fixed zoom and translate only the part of a pose that
// would cross an edge. All probes share the skeleton already used for drawing.
function followPose(
  stage: THREE.Group,
  root: THREE.Object3D,
  camera: THREE.OrthographicCamera,
  pitch: number,
  margin: number
) {
  const probes: { mesh: THREE.Mesh; count: number; step: number }[] = []
  root.traverseVisible((mesh) => {
    if (!(mesh instanceof THREE.Mesh)) return
    const count = mesh.geometry.getAttribute("position").count
    probes.push({ mesh, count, step: Math.max(1, Math.floor(count / 180)) })
  })
  const view = new THREE.Matrix4()
  const transform = new THREE.Matrix4()
  const point = new THREE.Vector3()
  return () => {
    stage.position.set(0, 0, 0)
    stage.updateMatrixWorld(true)
    camera.updateMatrixWorld()
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    let left = Infinity,
      bottom = Infinity,
      right = -Infinity,
      top = -Infinity
    for (const { mesh, count, step } of probes) {
      transform.multiplyMatrices(view, mesh.matrixWorld)
      for (let i = 0; i < count; i += step) {
        mesh.getVertexPosition(i, point).applyMatrix4(transform)
        left = Math.min(left, point.x)
        right = Math.max(right, point.x)
        bottom = Math.min(bottom, point.y)
        top = Math.max(top, point.y)
      }
    }
    const dx = THREE.MathUtils.clamp(
      0,
      -1 + margin / camera.right - left,
      1 - margin / camera.right - right
    )
    const dy = THREE.MathUtils.clamp(
      0,
      -1 + margin / camera.top - bottom,
      1 - margin / camera.top - top
    )
    stage.position.set(
      dx * camera.right,
      (dy * camera.top) / Math.cos(pitch),
      0
    )
  }
}

function floorShadow(cssColor: string) {
  const paper = document.createElement("canvas")
  paper.width = paper.height = 64
  const ctx = paper.getContext("2d")!
  const tint = new THREE.Color(cssColor).getHexString()
  const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  fade.addColorStop(0, "#" + tint + "aa")
  fade.addColorStop(1, "#" + tint + "00")
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 64, 64)
  const map = new THREE.CanvasTexture(paper)
  map.colorSpace = THREE.SRGBColorSpace
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  )
  shadow.rotation.x = -Math.PI / 2
  return shadow
}

export async function openCompanionScene(
  host: HTMLElement,
  modelUrl: string,
  {
    large,
    water,
    frame: measured,
  }: { large: boolean; water: boolean; frame?: LargeCompanionFrame },
  signal: AbortSignal,
  onCry: () => void,
  stopCry: () => void
) {
  signal.throwIfAborted()
  if (typeof WebAssembly === "undefined")
    throw new Error("Se requiere WebAssembly")
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6))
  renderer.setClearColor(0, 0)
  host.replaceChildren(renderer.domElement)
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-5, 5, 1.6, -1.6, 0.1, 80)
  const palette = getComputedStyle(host)
  const sky = palette.getPropertyValue("--text").trim()
  scene.add(
    new THREE.HemisphereLight(
      sky,
      palette.getPropertyValue("--soft").trim(),
      1.8
    )
  )
  const light = new THREE.DirectionalLight(sky, 2.1)
  light.position.set(-3, 6, 4)
  scene.add(light)
  const decoder = new DRACOLoader()
    .setDecoderPath("/estadio/assets/vendor/draco/")
    .setWorkerLimit(2)
  let mixer: THREE.AnimationMixer | undefined
  let root: THREE.Object3D | undefined
  let resize: ResizeObserver | undefined
  let visibility: IntersectionObserver | undefined
  let frame = 0
  let disposed = false
  function dispose() {
    if (disposed) return
    disposed = true
    cancelAnimationFrame(frame)
    resize?.disconnect()
    visibility?.disconnect()
    stopCry()
    mixer?.stopAllAction()
    if (root) mixer?.uncacheRoot(root)
    releaseModel(scene)
    renderer.dispose()
    renderer.forceContextLoss()
    renderer.domElement.remove()
    signal.removeEventListener("abort", dispose)
  }
  signal.addEventListener("abort", dispose, { once: true })
  try {
    const response = await fetch(modelUrl, { signal, cache: "force-cache" })
    if (!response.ok) throw new Error("No se pudo cargar el compañero")
    const bytes = await response.arrayBuffer()
    signal.throwIfAborted()
    const gltf = await new GLTFLoader()
      .setDRACOLoader(decoder)
      .parseAsync(bytes, "")
    if (signal.aborted) {
      releaseModel(gltf.scene)
      signal.throwIfAborted()
    }
    root = gltf.scene
    scene.add(root)
    const animator = new THREE.AnimationMixer(root)
    mixer = animator
    const actions = companionActions(gltf, animator)
    actions.idle.play()
    animator.update(0)
    root.updateMatrixWorld(true)
    const swimming =
      large && water && actions.move.getClip().name.startsWith("swim")
    const field = large ? largeField : regularField
    const pitch = THREE.MathUtils.degToRad(swimming ? 13 : large ? 19 : 30)
    const framing = modelFraming(root, field, pitch, swimming)
    const envelope = measured
      ? {
          radius: measured.radius * framing.scale,
          above: measured.above * framing.scale,
          below: measured.below * framing.scale,
        }
      : framing
    const pivot = new THREE.Group()
    const stride = new THREE.Group()
    stride.add(root)
    pivot.add(stride)
    const actor = new THREE.Group()
    actor.add(pivot)
    if (!swimming) {
      const shadow = floorShadow(palette.getPropertyValue("--bg").trim())
      shadow.scale.set(framing.footprint, framing.footprint * 0.85, 1)
      actor.add(shadow)
    }
    const stage = new THREE.Group()
    stage.add(actor)
    scene.add(stage)
    const follow = measured?.follow
      ? followPose(stage, root, camera, pitch, field.edgeMargin)
      : undefined
    function render() {
      follow?.()
      renderer.render(scene, camera)
    }
    let phase: keyof typeof actions = "idle"
    let remaining = 0.8
    let activeAction = actions.idle
    let retreating = false
    let travelDirection = 1
    let nextMotion = 0
    const mainClips = new Set(
      Object.values(actions).map((action) => action.getClip())
    )
    const extraClips = gltf.animations.filter((clip) => !mainClips.has(clip))
    if (large) extraClips.forEach(removeExtraTravel)
    const extras = new Map(
      extraClips.map((clip) => [clip.name, animator.clipAction(clip)])
    )
    const motions = [
      { value: "attack", label: "Atacar" },
      { value: "roar", label: "Rugir" },
      ...extraClips
        .filter(
          (clip) => !["idle", "001aidle"].includes(clip.name.split("|").pop()!)
        )
        .map((clip) => ({
          value: "clip:" + clip.name,
          label: clipNames[clip.name.split("|").pop()!] ?? clip.name,
        })),
    ]
    const routine = [
      "attack",
      "flee",
      "roar",
      ...extraClips
        .filter((clip) =>
          ["glad", "happy", "sleeploop", "psy"].includes(clip.name)
        )
        .map((clip) => "clip:" + clip.name),
    ]

    const extent = new THREE.Vector2()
    let centerDepth = 0
    let pathAngle = Math.random() < 0.5 ? 0 : Math.PI
    const bend = THREE.MathUtils.randFloat(-0.45, 0.45)
    const walkCycle = actions.move.getClip().duration
    const speed = THREE.MathUtils.clamp(
      (framing.travel.length() * framing.scale) / walkCycle || 1,
      0.72,
      1.55
    )
    let facing = Math.cos(pathAngle) * 0.55
    actor.rotation.y = facing
    pivot.scale.setScalar(framing.scale)
    pivot.position.copy(framing.offsets.idle)

    function placeOnPath() {
      actor.position.set(
        extent.x * Math.sin(pathAngle),
        0,
        centerDepth + extent.y * Math.sin(2 * pathAngle + bend)
      )
    }

    // An interrupted gesture starts its next blend at the current pose. Three's
    // crossFadeFrom always restarts the outgoing action at full weight.
    const weights = new Map<THREE.AnimationAction, number>([[actions.idle, 1]])
    const blendSeconds = 0.32
    let blendTime = blendSeconds
    function play(
      name: Phase,
      duration: number,
      once = false,
      next = actions[name],
      rate = 1
    ) {
      retreating = false
      phase = name
      if (activeAction === next && !next.paused) {
        next.setEffectiveTimeScale(rate)
        if (!once) remaining = duration
        return
      }
      remaining = duration
      for (const action of weights.keys())
        weights.set(action, action.getEffectiveWeight())
      if (!weights.has(next)) {
        weights.set(next, 0)
        next.reset().setEffectiveWeight(0)
      }
      activeAction = next
      blendTime = 0
      next.setEffectiveTimeScale(rate)
      next.setLoop(
        once ? THREE.LoopOnce : THREE.LoopRepeat,
        once ? 1 : Infinity
      )
      next.clampWhenFinished = once
      next.play()
    }
    function blend(dt: number) {
      if (blendTime >= blendSeconds) return
      blendTime = Math.min(blendSeconds, blendTime + dt)
      const progress = THREE.MathUtils.smoothstep(blendTime, 0, blendSeconds)
      for (const [action, start] of weights) {
        const weight = THREE.MathUtils.lerp(
          start,
          Number(action === activeAction),
          progress
        )
        if (progress === 1 && action !== activeAction) {
          action.stop()
          weights.delete(action)
        } else action.setEffectiveWeight(weight)
      }
    }
    function perform(value: string) {
      if (disposed || document.hidden || motion.matches) return
      if (value === "flee") {
        // Turn toward the far side and dash along the same bounded track.
        travelDirection = Math.cos(2 * pathAngle + bend) > 0 ? -1 : 1
        play("move", 1.4, false, actions.move, 1.65)
        retreating = true
      } else if (value === "attack" || value === "roar") {
        play(value, actions[value].getClip().duration, true)
      } else if (value === "move" || value === "idle") {
        play(value, 2.8)
      } else {
        const action = extras.get(value.slice(5))
        if (!action) return
        play("idle", action.getClip().duration, true, action)
      }
      if (value === "roar") onCry()
      else stopCry()
    }
    function tick(now: number) {
      if (!visible || document.hidden || motion.matches || disposed) return
      const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.06) : 0
      lastFrame = now
      remaining -= dt
      if (remaining <= 0) {
        if (phase === "idle") play("move", 4 + Math.random() * 3)
        else if (phase === "move" && !retreating)
          perform(routine[nextMotion++ % routine.length])
        else play("idle", 1.4 + Math.random())
      }
      blend(dt)
      animator.update(dt)
      if (phase === "move") {
        // Follow the tangent of a bounded figure eight. Both the crossing
        // and the turns are smooth, even on a narrow mobile field.
        const dx = extent.x * Math.cos(pathAngle)
        const dz = 2 * extent.y * Math.cos(2 * pathAngle + bend)
        pathAngle +=
          (travelDirection *
            speed *
            dt *
            actions.move.getEffectiveTimeScale() *
            actions.move.getEffectiveWeight()) /
          Math.max(0.01, Math.hypot(dx, dz))
        placeOnPath()
        facing = Math.atan2(dx * travelDirection, dz * travelDirection)
      }
      const turn = facing - actor.rotation.y
      actor.rotation.y +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 3.5))

      // Align clip origins with the same weights used for the skeleton.
      // Extra native gestures use the resting origin unless a measured clip contributes.
      pivot.position.copy(framing.offsets.idle)
      for (const name of phases) {
        const action = actions[name]
        if (action.isScheduled()) {
          const weight = action.getEffectiveWeight()
          pivot.position.addScaledVector(framing.offsets.idle, -weight)
          pivot.position.addScaledVector(framing.offsets[name], weight)
        }
      }
      // Cancel the imported walking loop's travel; the path supplies it.
      stride.position
        .copy(framing.travel)
        .multiplyScalar(
          -(actions.move.time / walkCycle) * actions.move.getEffectiveWeight()
        )
      render()
      frame = requestAnimationFrame(tick)
    }
    function fit() {
      const { clientWidth: w, clientHeight: h } = host
      if (!w || !h) return
      const aspect = w / h
      const { radius, above, below } = envelope
      const depthMargin =
        field.minWalkDepth * Math.sin(pitch) + field.edgeMargin
      camera.top = Math.max(
        field.halfHeight,
        (above + below) / 2 + depthMargin,
        (radius + field.minWalkWidth + field.edgeMargin) / aspect
      )
      camera.bottom = -camera.top
      camera.right = camera.top * aspect
      camera.left = -camera.right
      const focus = THREE.MathUtils.clamp(
        swimming ? 0 : camera.top * 0.45,
        above + depthMargin - camera.top,
        camera.top - below - depthMargin
      )
      const focusY = focus / Math.cos(pitch)
      camera.position.set(0, focusY + 12 * Math.tan(pitch), 12)
      camera.lookAt(0, focusY, 0)
      camera.updateProjectionMatrix()
      const back = Math.min(
        field.maxWalkDepth,
        (camera.top + focus - above - field.edgeMargin) / Math.sin(pitch)
      )
      const front = Math.min(
        field.maxWalkDepth,
        (camera.top - focus - below - field.edgeMargin) / Math.sin(pitch)
      )
      extent.set(
        Math.min(field.maxWalkWidth, camera.right - radius - field.edgeMargin),
        (front + back) / 2
      )
      centerDepth = (front - back) / 2
      placeOnPath()
      renderer.setSize(w, h, false)
      render()
    }
    const motion = getStadiumMotion()
    let visible = false
    let lastFrame = 0
    function syncPlayback() {
      cancelAnimationFrame(frame)
      lastFrame = 0
      if (visible && !document.hidden && !motion.matches && !disposed)
        frame = requestAnimationFrame(tick)
      else stopCry()
    }
    resize = new ResizeObserver(fit)
    resize.observe(host)
    fit()
    animator.update(0)
    render()
    visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      syncPlayback()
    })
    visibility.observe(host)
    motion.addEventListener("change", syncPlayback, { signal })
    document.addEventListener("visibilitychange", syncPlayback, { signal })
    return { motions, perform } satisfies CompanionControls
  } catch (error) {
    dispose()
    throw error
  } finally {
    // A decode already dispatched to a worker must settle before terminating it.
    decoder.dispose()
  }
}
