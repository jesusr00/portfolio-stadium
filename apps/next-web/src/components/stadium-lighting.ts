import type { Scene, Vector3 } from "three"

type Engine = typeof import("three")
type SeatPosition = (
  angle: number,
  row: number
) => { x: number; y: number; z: number }

export const fixtureAngles = [-0.7, -0.44, 0.44, 0.7]
const lampPower = 1.38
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
    return ${lampPower} * min(total, 1.5);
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
          float scatter=mix(.56,.19,t)*(1.-smoothstep(.86,1.,t));
          gl_FragColor=vec4(tint,${lampPower}*edge*scatter*(.78+.34*strength));
        }`,
    })
    const shaft = new T.Mesh(geometry, material)
    shaft.frustumCulled = false // Its vertices are projected between two world-space uniforms.
    scene.add(shaft)
    return target
  })
  return {
    uniforms,
    update(seconds: number, exposure: number) {
      strength.value = exposure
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
