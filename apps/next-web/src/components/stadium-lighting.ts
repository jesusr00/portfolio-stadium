import type { Scene, Vector3 } from "three"

type Engine = typeof import("three")
type SeatPosition = (
  angle: number,
  row: number
) => { x: number; y: number; z: number }

export const fixtureAngles = [-0.7, -0.44, 0.44, 0.7]
// The followspot sits on the centre line at the far touchline, facing the tunnel.
export const followSpot = { x: 0, y: 3.46, z: -28.5, tint: 0xe0eaff }
const lampPower = 1.92
const sweepRates = [0.52, 0.66, 0.57, 0.46]
export type LightUniforms = {
  lampOrigins: { value: Vector3[] }
  lampAxes: { value: Vector3[] }
}

// The turf and spectator shaders receive the same four cones that are visible in the air.
export const lightOnSurface = `
  uniform vec3 lampOrigins[4], lampAxes[4];
  float stadiumLight(vec3 world) {
    float total = 0.;
    for (int i = 0; i < 4; i++) {
      vec3 ray = world - lampOrigins[i];
      float along = dot(ray, lampAxes[i]);
      vec3 offset = ray - along * lampAxes[i];
      float radius = .44 + .094 * max(0., along);
      total += (1. - smoothstep(.04, 1., dot(offset,offset)/(radius*radius))) * step(0., along);
    }
    return ${lampPower} * (1. - exp(-1.5 * total));
  }`

// Glossy paving reflects the followspot only inside its moving cone.
export const followSpotReflection = `
  uniform vec3 followOrigin, followTarget;
  uniform float followStrength;
  float reflectedSpot(vec3 world) {
    vec3 ray = normalize(world - followOrigin);
    float inCone = smoothstep(.9928, .998, dot(ray, normalize(followTarget - followOrigin)));
    vec3 reflectedRay = reflect(ray, vec3(0.,1.,0.));
    float glint = max(0., dot(reflectedRay, normalize(cameraPosition - world)));
    return inCone * pow(glint, 140.) * (.26 + 1.35*followStrength);
  }`

export function buildSearchlights(T: Engine, scene: Scene, seat: SeatPosition) {
  const origins = fixtureAngles.map((angle) => {
    const p = seat(angle, 8)
    return new T.Vector3(p.x, 8.76, p.z + 0.52)
  })
  const axes = origins.map(() => new T.Vector3())
  const uniforms: LightUniforms = {
    lampOrigins: { value: origins },
    lampAxes: { value: axes },
  }
  const strength = { value: 0 }
  const tracker = new T.SpotLight(followSpot.tint, 980, 80, 0.12, 0.72, 2)
  tracker.position.set(followSpot.x, followSpot.y, followSpot.z)
  scene.add(tracker, tracker.target)

  const head = new T.Group()
  head.position.copy(tracker.position)
  const casing = new T.Mesh(
    new T.CylinderGeometry(0.36, 0.45, 0.94, 24),
    new T.MeshStandardMaterial({
      color: 0x344452,
      metalness: 0.58,
      roughness: 0.32,
    })
  )
  casing.rotation.x = Math.PI / 2
  head.add(casing)
  const lens = new T.Mesh(
    new T.CircleGeometry(0.305, 32),
    new T.MeshBasicMaterial({ color: 0xf0f8ff })
  )
  lens.position.z = 0.48
  head.add(lens)
  // Looking straight into the cone, its aperture and the haze around it are
  // visible end-on. The same exposure drives both this halo and the light on the tunnel.
  const halo = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: { strength, tint: { value: tracker.color } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 lens; void main(){
        lens = uv * 2. - 1.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
      fragmentShader: `varying vec2 lens; uniform float strength; uniform vec3 tint;
        void main(){
          float r = length(lens);
          float haze = exp(-6.2*r) * (1. - smoothstep(.68, 1., r));
          float horizontal = exp(-34.*abs(lens.y) - 5.8*abs(lens.x));
          float core = exp(-17.*r);
          gl_FragColor = vec4(mix(tint,vec3(1.),core),
            (haze + .23*horizontal + .83*core) * (.94 + .84*strength));
        }`,
    })
  )
  halo.position.z = 0.5
  head.add(halo)
  scene.add(head)
  const geometry = new T.PlaneGeometry()
  const targets = origins.map((origin, i) => {
    const target = new T.Vector3()
    const material = new T.ShaderMaterial({
      uniforms: {
        origin: { value: origin },
        target: { value: target },
        strength,
        tint: { value: new T.Color(i % 2 ? 0xa0d6ff : 0xe0eaff) },
      },
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform vec3 origin,target; varying vec2 shaftUv;
        void main(){
          shaftUv=uv;
          vec3 dir=target-origin;
          vec3 across=normalize(cross(dir,cameraPosition-origin));
          float width=.44+.094*length(dir)*uv.y;
          vec3 point=origin+dir*uv.y+across*(2.*uv.x-1.)*width;
          gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
        }`,
      fragmentShader: `uniform vec3 tint; uniform float strength; varying vec2 shaftUv;
        void main(){
          float x=abs(2.*shaftUv.x-1.), t=shaftUv.y;
          float edge=exp(-3.2*x*x)*(1.-smoothstep(.78,1.,x));
          float scatter=mix(.60,.18,t)*(1.-smoothstep(.86,1.,t));
          float power=mix(${lampPower},1.32,smoothstep(.04,.55,t));
          gl_FragColor=vec4(tint,power*edge*scatter*(.78+.34*strength));
        }`,
    })
    const shaft = new T.Mesh(geometry, material)
    shaft.frustumCulled = false // Its vertices are projected between two world-space uniforms.
    scene.add(shaft)
    return target
  })
  return {
    uniforms,
    reflectionUniforms: {
      followOrigin: { value: tracker.position },
      followTarget: { value: tracker.target.position },
      followStrength: strength,
    },
    origin: tracker.position,
    update(seconds: number, exposure: number, eyes: Vector3) {
      strength.value = exposure
      tracker.target.position.copy(eyes)
      head.lookAt(eyes)
      tracker.intensity = 980 + 3900 * exposure
      halo.scale.setScalar(7 + 8 * exposure)
      for (let i = 0; i < fixtureAngles.length; i++) {
        const angle = fixtureAngles[i]
        const side = Math.sign(angle)
        const phase = seconds * sweepRates[i] + i * 1.8
        const target = targets[i]
        if (Math.abs(angle) > 0.5) {
          const row = seat(
            -side * (0.38 + 0.7 * Math.sin(phase)),
            3.5 + 2.6 * Math.cos(phase * 0.81)
          )
          target.set(row.x, row.y + 0.7, row.z)
        } else {
          target.set(
            16 * Math.sin(phase),
            -0.035,
            -14 + 9 * Math.cos(phase * 0.84)
          )
        }
        axes[i].subVectors(target, origins[i]).normalize()
      }
    },
  }
}
