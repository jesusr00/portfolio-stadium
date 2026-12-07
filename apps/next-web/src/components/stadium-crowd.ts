import type { Scene, Group } from "three"

import { lightOnSurface, type LightUniforms } from "./stadium-lighting"

type Engine = typeof import("three")

// The same seating curve positions each spectator, seat and row.
export function seatPosition(angle: number, row: number) {
  const radius = 18.5 + row * 0.94
  return {
    x: Math.sin(angle) * radius,
    y: 0.82 + row * 0.53,
    z: -13 - Math.cos(angle) * radius,
  }
}

// Each Quaternius supporter has its own outfit and two poses baked from its armature.
// The scarf ends follow the animated wrists. All people of one type share a draw call.
export function buildCrowd(
  T: Engine,
  scene: Scene,
  models: unknown[],
  lights: LightUniforms
) {
  let seed = 8509
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const clock = { value: 0 }
  const poses = new T.BufferGeometryLoader()
  const characters = models.map((model) => poses.parse(model))
  const supports: Group[] = []
  const shirtColors = [
    0x3574c7, 0x4a9eac, 0xdbb342, 0xbd4558, 0xc5d6e6, 0x776b9e, 0x273858,
    0x638778, 0xb16f60,
  ]
  const skinColors = [
    0xd79770, 0xa46849, 0xf1c5a2, 0x91604a, 0xba805f, 0xdfa483,
  ]
  const hairColors = [
    0x2d2432, 0x514035, 0x8a533c, 0xc7a16d, 0x313342, 0x674234,
  ]
  const groups = characters.map(() => ({
    seats: [] as number[],
    styles: [] as number[],
    jerseys: [] as number[],
    skin: [] as number[],
    hair: [] as number[],
  }))
  const chairs: { x: number; y: number; z: number; angle: number }[] = []
  const flags: ReturnType<typeof seatPosition>[] = []
  const color = new T.Color()
  for (let row = 0; row < 8; row++) {
    const count = 78 + row * 4
    for (let ix = 0; ix < count; ix++) {
      const angle = (ix / (count - 1) - 0.5) * 2.8
      if (Math.abs(Math.sin((angle + 0.14) * 8)) < 0.15) continue
      const seat = seatPosition(angle, row)
      let pick = random()
      const type = characters.findIndex(
        (person) => (pick -= person.userData.frequency) <= 0
      )
      const group = groups[type < 0 ? groups.length - 1 : type]
      chairs.push({ ...seat, angle })
      group.seats.push(
        seat.x + (random() - 0.5) * 0.095,
        seat.y,
        seat.z + (random() - 0.5) * 0.13,
        0.72 + random() * 0.18
      )
      group.styles.push(
        random() * Math.PI * 2,
        angle,
        0.68 + random() * 0.73,
        random()
      )
      const section = Math.floor((angle + 1.4) * 2.5)
      const team =
        random() < 0.3
          ? section % shirtColors.length
          : Math.floor(random() * shirtColors.length)
      color
        .setHex(shirtColors[team])
        .toArray(group.jerseys, group.jerseys.length)
      color
        .setHex(skinColors[Math.floor(random() * skinColors.length)])
        .toArray(group.skin, group.skin.length)
      color
        .setHex(hairColors[Math.floor(random() * hairColors.length)])
        .toArray(group.hair, group.hair.length)
      if (row === 4 && ix % 10 === 3) flags.push(seat)
    }
  }
  // A shell and seat pan under each supporter anchor the seated-to-standing wave.
  const seatMaterial = new T.MeshStandardMaterial({
    color: 0x557aa9,
    metalness: 0.13,
    roughness: 0.52,
  })
  const backs = new T.InstancedMesh(
    new T.BoxGeometry(0.48, 0.34, 0.075),
    seatMaterial,
    chairs.length
  )
  const pans = new T.InstancedMesh(
    new T.BoxGeometry(0.47, 0.065, 0.39),
    seatMaterial,
    chairs.length
  )
  const chair = new T.Object3D()
  chairs.forEach(({ x, y, z, angle }, i) => {
    const behind = (d: number, h: number) => {
      chair.position.set(
        x + Math.sin(angle) * d,
        y + h,
        z - Math.cos(angle) * d
      )
      chair.rotation.set(-0.11, -angle, 0, "YXZ")
      chair.updateMatrix()
      return chair.matrix
    }
    backs.setMatrixAt(i, behind(0.3, 0.53))
    pans.setMatrixAt(i, behind(0.14, 0.37))
  })
  scene.add(backs, pans)
  characters.forEach((base, i) => {
    const fan = new T.InstancedBufferGeometry()
    fan.setIndex(base.index)
    for (const name of ["position", "cheer", "part"])
      fan.setAttribute(name, base.getAttribute(name))
    const group = groups[i]
    const attributes = [
      ["seat", group.seats, 4],
      ["style", group.styles, 4],
      ["jersey", group.jerseys, 3],
      ["skin", group.skin, 3],
      ["hair", group.hair, 3],
    ] as const
    for (const [name, values, size] of attributes)
      fan.setAttribute(
        name,
        new T.InstancedBufferAttribute(new Float32Array(values), size)
      )
    fan.instanceCount = group.seats.length / 4
    const cloth = new T.ShaderMaterial({
      side: T.DoubleSide,
      extensions: { derivatives: true },
      uniforms: {
        ...lights,
        time: clock,
        sectionGesture: {
          value:
            base.userData.gesture === "clap"
              ? 1
              : base.userData.gesture === "rise"
                ? 2
                : 0,
        },
      },
      vertexShader: `
        attribute float part; attribute vec3 cheer,jersey,skin,hair; attribute vec4 seat,style;
        uniform float time,sectionGesture;
        varying vec3 fabric,world;
        mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
        void main(){
          float wave=pow(max(0.,cos(time*1.56-style.y*7.8)),4.);
          float cadence=time*style.z;float off=style.x;
          float clap=.5+.5*sin(cadence*6.4+off);
          float sway=sin(cadence*2.0+off);
          float hands=(sectionGesture==1.)?clap:clamp(.16+.22*sway+.97*wave+.17*sin(cadence*3.6+off),0.,1.);
          if(sectionGesture==2.) hands=smoothstep(.05,.90,wave+.08*sway);
          vec3 p=2.6*mix(position,cheer,hands);
          float height=p.y;
          float lift=pow(max(0.,sin(cadence*3.5+off)),2.)*(.035+.13*wave);
          p.y+=lift + (.04*sway+.12*wave)*smoothstep(.12,1.4,height);
          p.x+=height*(.035*sway+.045*wave*(style.w-.5));
          p.xz=spin(style.y+(style.w-.5)*.40)*p.xz;
          vec3 jeans=mix(vec3(.027,.048,.102),vec3(.12,.16,.21),style.w);
          fabric=part<.5?jersey:part<1.5?skin:part<2.5?hair:part<3.5?jeans:part<4.5?vec3(.85,.90,.97):part<5.5?vec3(.033,.042,.056):part<6.5?vec3(.042,.031,.045):mix(jersey,vec3(.97,.65,.025),.70);
          world=seat.xyz+p*seat.w;
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }`,
      fragmentShader: `
        ${lightOnSurface}
        varying vec3 fabric,world;
        void main(){
          vec3 n=normalize(cross(dFdx(world),dFdy(world)));
          float key=max(0.,dot(n,normalize(vec3(-.40,.64,.76))));
          float rim=pow(1.-abs(dot(n,normalize(cameraPosition-world))),3.);
          vec3 color=fabric*(vec3(.46,.54,.70)+key*vec3(.83,.80,.73))+rim*vec3(.017,.035,.070);
          color*=vec3(.72,.78,.92);
          color+=(fabric+.12)*vec3(.41,.60,.84)*stadiumLight(world);
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }`,
    })
    const fans = new T.Mesh(fan, cloth)
    fans.frustumCulled = false
    scene.add(fans)
  })
  const emblemCanvas = document.createElement("canvas")
  emblemCanvas.width = 256
  emblemCanvas.height = 256
  const ink = emblemCanvas.getContext("2d")!
  ink.translate(0, 12)
  ink.scale(8, 8)
  ink.fillStyle = "white"
  // The three pieces of Avangenio's isotipo, from the stadium brand asset.
  ink.fill(
    new Path2D(
      "M0.348164 24.7244L7.44243 22.7512L18.7597 4.59701e-07H15.5535C14.8561 -0.000342866 14.1719 0.191629 13.5751 0.555094C12.9784 0.91856 12.4918 1.43965 12.1682 2.06184L0.348164 24.7244Z M24.5969 22.7504L31.655 24.728L19.0709 0.596629L16.3081 6.14825L24.5969 22.7504Z M16 20.9106L0 25.3905L5.59345 28.6466C5.91229 28.8319 6.26635 28.9476 6.63253 28.9859C6.99871 29.0242 7.3688 28.9844 7.71867 28.869L15.9994 26.1399L24.2807 28.869C24.6306 28.9844 25.0007 29.0242 25.3668 28.9859C25.733 28.9476 26.0871 28.8319 26.4059 28.6466L32 25.3905L16 20.9106Z"
    )
  )
  const emblem = new T.CanvasTexture(emblemCanvas)
  const flagColors = [0x1754a0, 0x123674, 0x20668c]
  const pole = new T.CylinderGeometry(0.022, 0.027, 2.65, 7)
  const poleMat = new T.MeshStandardMaterial({
    color: 0x9caec8,
    metalness: 0.38,
    roughness: 0.5,
  })
  const cloth = new T.PlaneGeometry(1.88, 1.02, 18, 7)
  cloth.translate(0.94, -0.51, 0)
  flags.forEach((seat, i) => {
    const support = new T.Group()
    support.position.set(seat.x + 0.18, seat.y + 0.79, seat.z + 0.015)
    scene.add(support)
    const stick = new T.Mesh(pole, poleMat)
    stick.position.y = 1.32
    support.add(stick)
    const mat = new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: {
        time: clock,
        phase: { value: i * 2.11 },
        emblem: { value: emblem },
        dye: { value: new T.Color(flagColors[i % flagColors.length]) },
      },
      vertexShader: `uniform float time,phase; varying vec2 fabric; varying float fold;
      void main(){vec3 p=position;fabric=uv;fold=sin(uv.x*8.-time*5.+phase);
        p.z+=uv.x*(.35*fold+.14*sin(uv.x*13.-time*3.+phase));
        p.y+=uv.x*(.13*fold-.12+.13*sin(time*2.+phase));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform sampler2D emblem; uniform vec3 dye; varying vec2 fabric; varying float fold;
      void main(){
        vec2 uv=(fabric-vec2(.5))*vec2(1.88/1.02,1.)/.84+.5;
        float mark=texture2D(emblem,clamp(uv,0.,1.)).a
          *step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
        vec3 c=mix(dye,vec3(.94,.97,1.),mark)*(.90+.15*fold);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    })
    const banner = new T.Mesh(cloth, mat)
    banner.position.y = 2.64
    support.add(banner)
    support.userData.phase = i * 2.11
    supports.push(support)
  })
  function update(time: number) {
    clock.value = time
    for (const support of supports)
      support.rotation.z = 0.14 * Math.sin(time * 2 + support.userData.phase)
  }
  return { update, dispose: () => emblem.dispose() }
}
