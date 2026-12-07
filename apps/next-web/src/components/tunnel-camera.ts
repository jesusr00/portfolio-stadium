import type { Material, Texture, WebGLRenderer } from "three"
import { buildStadium } from "./stadium-architecture"
import { buildCrowd } from "./stadium-crowd"

type Engine = typeof import("three")
declare global {
  interface Window {
    THREE?: Engine
  }
}

// Distances are in metres. Both the portrait and landscape views use this same model.
const eye = { height: 1.67, startZ: 9.65 }
export function walkZ(metres: number) {
  return eye.startZ - metres
}
export function createTunnelCamera(
  canvas: HTMLCanvasElement,
  motion: Pick<MediaQueryList, "matches">,
  models: unknown[]
) {
  const T = window.THREE
  if (!T) return null
  let renderer: WebGLRenderer
  try {
    renderer = new T.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: true,
      powerPreference: "high-performance",
    })
  } catch {
    return null
  }
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(50, 1, 0.08, 150)
  // A studio-style reflection map gives the steel crisp, cool highlights between the fixtures.
  const stripMap = document.createElement("canvas")
  stripMap.width = 512
  stripMap.height = 256
  const ctx = stripMap.getContext("2d")!
  const gradient = ctx.createLinearGradient(0, 0, 0, 256)
  for (const [stop, tint] of [
    [0, "#173361"],
    [0.33, "#284e91"],
    [0.52, "#527baa"],
    [0.62, "#192d4a"],
    [1, "#080f21"],
  ] as const)
    gradient.addColorStop(stop, tint)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 512, 256)
  for (const x of [36, 146, 302, 437]) {
    ctx.fillStyle = "#83beff"
    ctx.fillRect(x, 51, 22, 61)
    ctx.fillStyle = "#edf9ff"
    ctx.fillRect(x + 3, 54, 6, 57)
  }
  ctx.fillStyle = "#bfd8fe"
  ctx.fillRect(0, 143, 512, 3)
  const reflection = new T.CanvasTexture(stripMap)
  reflection.colorSpace = T.SRGBColorSpace
  reflection.mapping = T.EquirectangularReflectionMapping
  scene.environment = reflection
  scene.background = new T.Color(0x080f25)
  scene.add(new T.HemisphereLight(0xaec9ff, 0x263952, 0.83))
  const flood = new T.DirectionalLight(0xe1edff, 1.58)
  flood.position.set(-10, 17, -6)
  scene.add(flood)
  const rim = new T.DirectionalLight(0x73aeff, 1.18)
  rim.position.set(3, 6, 11)
  scene.add(rim)
  for (const side of [-1, 1]) {
    for (const z of [0.8, 5.52, 10.24]) {
      const practical = new T.PointLight(
        side < 0 ? 0x62c6ff : 0x8aaaff,
        23,
        7.8,
        2
      )
      practical.position.set(side * 2.94, 2.56, z)
      scene.add(practical)
    }
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(98, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 direction;void main(){direction=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 direction;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 f=fract(p);f=f*f*(3.-2.*f);vec2 i=floor(p);
      return mix(mix(hash(i),hash(i+vec2(1.,0)),f.x),mix(hash(i+vec2(0,1.)),hash(i+1.),f.x),f.y);}
      void main(){vec3 dir=normalize(direction);float y=max(0.,dir.y);
      vec3 night=mix(vec3(.024,.043,.094),vec3(.002,.005,.019),smoothstep(.015,.37,y));
      vec2 p=dir.xz/max(.13,y+.09)*vec2(1.4,3.5);
      float n=noise(p)+.45*noise(2.2*p)+.20*noise(5.*p);
      float clouds=smoothstep(.73,1.25,n)*smoothstep(.025,.16,y);
      night+=vec3(.012,.021,.048)*clouds;
      vec2 grid=vec2(atan(dir.x,-dir.z),asin(clamp(dir.y,-1.,1.)))*73.;
      vec2 cell=floor(grid), center=.18+.64*vec2(hash(cell+2.7),hash(cell+8.1));
      float star=exp(-dot(fract(grid)-center,fract(grid)-center)*155.)*step(.91,hash(cell));
      night+=vec3(.33,.45,.65)*star*(1.-clouds)*smoothstep(.07,.24,y);
      vec2 lunar=dir.xy/max(.001,-dir.z)-vec2(.097,.205);
      float disk=1.-smoothstep(.011,.0125,length(lunar));
      float crescent=disk*smoothstep(.0105,.012,length(lunar-vec2(-.004,.002)));
      night+=vec3(.44,.57,.76)*(crescent+.035*exp(-48.*length(lunar)))*(1.-.55*clouds);
      gl_FragColor=vec4(night,1.);
      #include <colorspace_fragment>
      }`,
    })
  )
  scene.add(sky)
  const lights = buildStadium(T, scene)
  const projectedLamp = new T.Vector3()
  const crowd = buildCrowd(T, scene, models, lights.uniforms)
  const began = performance.now()
  let lastFrame = began
  let paused = motion.matches
  let seconds = 0.55
  let width = 0,
    height = 0,
    pixelRatio = 0
  function draw(now: number, metres = 0, bob = 0, sway = 0, beamStrength = 0) {
    if (renderer.getContext().isContextLost()) return false
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return false
    const dpr = Math.min(
      devicePixelRatio || 1,
      3,
      3840 / Math.max(w, h),
      Math.sqrt(8294400 / (w * h))
    )
    if (width !== w || height !== h || pixelRatio !== dpr) {
      width = w
      height = h
      pixelRatio = dpr
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      const tanHalfHorizontal = Math.min(
        0.79,
        Math.max(0.49, 0.431 * camera.aspect)
      )
      camera.fov =
        (360 / Math.PI) * Math.atan(tanHalfHorizontal / camera.aspect)
      camera.updateProjectionMatrix()
    }
    camera.position.set(sway * 0.031, eye.height + bob * 0.035, walkZ(metres))
    camera.rotation.set(0.047, 0, sway * 0.0028, "YXZ")
    sky.position.copy(camera.position)
    if (!paused && !motion.matches)
      seconds += Math.max(0, now - lastFrame) * 0.001
    lastFrame = now
    paused = motion.matches
    lights.update(seconds, beamStrength, camera.position)
    crowd.update(seconds)
    renderer.render(scene, camera)
    projectedLamp.copy(lights.origin).project(camera)
    return true
  }
  draw(began)
  return {
    draw,
    projectedLamp,
    release() {
      const geometries = new Set<import("three").BufferGeometry>()
      const materials = new Set<Material>()
      const textures = new Set<Texture>()
      scene.traverse((child) => {
        if (child instanceof T.Mesh) {
          geometries.add(child.geometry)
          for (const mat of Array.isArray(child.material)
            ? child.material
            : [child.material])
            materials.add(mat)
          if (child instanceof T.InstancedMesh) child.dispose()
        }
      })
      for (const mat of materials) {
        for (const prop of Object.values(mat))
          if (prop instanceof T.Texture) textures.add(prop)
        mat.dispose()
      }
      for (const texture of textures) texture.dispose()
      for (const geo of geometries) geo.dispose()
      crowd.dispose()
      reflection.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
