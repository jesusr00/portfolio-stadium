import * as THREE from "three"
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js"
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js"

export type CompanionGesture = "attack" | "roar"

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

type Phase = "idle" | "move" | CompanionGesture
type Point = [number, number, number]
type Bounds = { min: Point; max: Point; travel?: Point }

function modelFraming(root: THREE.Object3D) {
  root.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      node.frustumCulled = false
      if (!node.geometry.hasAttribute("normal"))
        node.geometry.computeVertexNormals()
    }
  })
  // These bounds sample skinned vertices offline. Some walking clips take
  // flight and some attacks extend several body lengths beyond the idle pose.
  let bounds: Record<Phase, Bounds> = root.userData.companion?.bounds
  if (!bounds?.move) {
    const box = new THREE.Box3().setFromObject(root, true)
    if (box.isEmpty()) throw new Error("Modelo sin geometría")
    const pose = { min: box.min.toArray(), max: box.max.toArray() }
    bounds = { idle: pose, move: pose, attack: pose, roar: pose }
  }
  const { min, max } = bounds.idle
  const baseScale = Math.min(
    2.12 / Math.max(0.001, max[1] - min[1]),
    4.4 / Math.max(0.001, max[0] - min[0], max[2] - min[2])
  )
  function pose(phase: Phase, halfWidth: number) {
    const b = bounds[phase]
    const radius = Math.hypot(b.max[0] - b.min[0], b.max[2] - b.min[2]) / 2
    const scale = Math.min(
      baseScale,
      2.47 / Math.max(0.001, b.max[1] - b.min[1]),
      (halfWidth * 0.78) / Math.max(0.001, radius)
    )
    const lift = THREE.MathUtils.clamp((b.min[1] - min[1]) * scale, -0.1, 0.28)
    const offset = new THREE.Vector3(
      (-scale * (b.min[0] + b.max[0])) / 2,
      -scale * b.min[1] + lift,
      (-scale * (b.min[2] + b.max[2])) / 2
    )
    return { scale, offset, radius: radius * scale }
  }
  return {
    pose,
    travel: new THREE.Vector3().fromArray(bounds.move.travel ?? [0, 0, 0]),
    footprint: THREE.MathUtils.clamp((max[0] - min[0]) * baseScale, 0.85, 2.7),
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
  camera.position.set(0, 4.1, 12)
  camera.lookAt(0, 1.03, 0)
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
    const framing = modelFraming(root)
    const pivot = new THREE.Group()
    const stride = new THREE.Group()
    stride.add(root)
    pivot.add(stride)
    const actor = new THREE.Group()
    const shadow = floorShadow(palette.getPropertyValue("--bg").trim())
    shadow.scale.set(framing.footprint, framing.footprint * 0.85, 1)
    actor.add(pivot, shadow)
    scene.add(actor)
    let phase: keyof typeof actions = "idle"
    let remaining = 0.8
    let nextGesture: CompanionGesture = "attack"
    let direction = Math.random() < 0.5 ? -1 : 1
    let extent = 1
    let elapsed = 0
    const airborne = /fly/i.test(actions.move.getClip().name)
    actor.rotation.y = direction * 0.55
    let target = framing.pose("idle", camera.right)

    function play(name: keyof typeof actions, duration: number, once = false) {
      const previous = actions[phase]
      const next = actions[name]
      phase = name
      target = framing.pose(name, camera.right)
      remaining = duration
      next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1)
      next.setLoop(
        once ? THREE.LoopOnce : THREE.LoopRepeat,
        once ? 1 : Infinity
      )
      next.clampWhenFinished = once
      next.play()
      if (previous !== next) next.crossFadeFrom(previous, 0.16, false)
    }
    function perform(name: CompanionGesture) {
      if (disposed || document.hidden) return
      play(name, actions[name].getClip().duration, true)
      if (name === "roar") onCry()
      else stopCry()
      nextGesture = name === "attack" ? "roar" : "attack"
    }
    function tick(now: number) {
      if (!visible || document.hidden || disposed) return
      const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.06) : 0
      lastFrame = now
      elapsed += dt
      remaining -= dt
      if (remaining <= 0) {
        if (phase === "idle") play("move", 4 + Math.random() * 3)
        else if (phase === "move") perform(nextGesture)
        else play("idle", 1.4 + Math.random())
      }
      if (phase === "move") {
        actor.position.x += direction * dt * 1.35
        if (Math.abs(actor.position.x) >= extent) {
          actor.position.x = THREE.MathUtils.clamp(
            actor.position.x,
            -extent,
            extent
          )
          direction = actor.position.x > 0 ? -1 : 1
        }
      }
      const yaw = direction * (phase === "move" ? 1.14 : 0.46)
      actor.rotation.y = THREE.MathUtils.damp(actor.rotation.y, yaw, 5, dt)
      const blend = 1 - Math.exp(-dt * 12)
      pivot.scale.setScalar(
        THREE.MathUtils.lerp(pivot.scale.x, target.scale, blend)
      )
      pivot.position.lerp(target.offset, blend)
      animator.update(dt)
      // The path supplies the horizontal stride. Remove the baked advancement
      // of the walking loop so it never jumps back at the end of a cycle.
      const progress = actions.move.time / actions.move.getClip().duration
      stride.position
        .copy(framing.travel)
        .multiplyScalar(-progress * actions.move.getEffectiveWeight())
      if (airborne)
        stride.position.y +=
          (0.12 + 0.05 * Math.sin(elapsed * 2)) / pivot.scale.y
      renderer.render(scene, camera)
      frame = requestAnimationFrame(tick)
    }
    function fit() {
      const { clientWidth: w, clientHeight: h } = host
      if (!w || !h) return
      const aspect = w / h
      camera.top = 1.68
      camera.bottom = -camera.top
      camera.right = camera.top * aspect
      camera.left = -camera.right
      camera.updateProjectionMatrix()
      target = framing.pose(phase, camera.right)
      pivot.scale.setScalar(target.scale)
      pivot.position.copy(target.offset)
      const reach = Math.max(
        ...(Object.keys(actions) as Phase[]).map(
          (name) => framing.pose(name, camera.right).radius
        )
      )
      extent = Math.max(0.25, camera.right - reach - 0.14)
      actor.position.x = THREE.MathUtils.clamp(
        actor.position.x,
        -extent,
        extent
      )
      renderer.setSize(w, h, false)
    }
    let visible = false
    let lastFrame = 0
    function syncPlayback() {
      cancelAnimationFrame(frame)
      lastFrame = 0
      if (visible && !document.hidden && !disposed)
        frame = requestAnimationFrame(tick)
      else stopCry()
    }
    resize = new ResizeObserver(fit)
    resize.observe(host)
    fit()
    animator.update(0)
    renderer.render(scene, camera)
    visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      syncPlayback()
    })
    visibility.observe(host)
    document.addEventListener("visibilitychange", syncPlayback, { signal })
    return { perform }
  } catch (error) {
    dispose()
    throw error
  } finally {
    // A decode already dispatched to a worker must settle before terminating it.
    decoder.dispose()
  }
}
