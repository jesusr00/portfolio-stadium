import type { BufferGeometry, Material, Matrix4, Scene } from "three"
import { seatPosition } from "./stadium-crowd"

import {
  buildSearchlights,
  fixtureAngles,
  followSpot,
  followSpotReflection,
  lightOnSurface,
} from "./stadium-lighting"

type Engine = typeof import("three")
type V3 = [number, number, number]
const turfEdgeZ = -0.345

// Brushed grain, small abrasions and pitting give the metal a finish at close range.
function steelFinish(T: Engine) {
  const size = 256,
    pixels = new Uint8Array(size * size * 4)
  let seed = 4389
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let y = 0; y < size; y++) {
    const stroke = random() * 15
    for (let x = 0; x < size; x++) {
      const k = (y * size + x) * 4
      const v =
        192 +
        stroke +
        random() * 31 +
        4 * Math.sin(x * 0.07 + Math.sin(y * 0.19))
      pixels[k] = v
      pixels[k + 1] = v
      pixels[k + 2] = v
      pixels[k + 3] = 255
    }
  }
  for (let i = 0; i < 160; i++) {
    const x = Math.floor(random() * size),
      y = Math.floor(random() * size),
      length = 3 + Math.floor(random() * 34)
    for (let j = 0; j < length; j++) {
      const k = 4 * (y * size + ((x + j) % size))
      const v = 177 + random() * 26 + 16 * Math.abs((2 * j) / length - 1)
      pixels[k] = pixels[k + 1] = pixels[k + 2] = v
    }
  }
  const tex = new T.DataTexture(pixels, size, size)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

export function buildStadium(T: Engine, scene: Scene) {
  const lights = buildSearchlights(T, scene, seatPosition)
  const finish = steelFinish(T)
  const steel = new T.MeshStandardMaterial({
    map: finish,
    roughnessMap: finish,
    bumpMap: finish,
    bumpScale: 0.008,
    roughness: 0.34,
    metalness: 0.69,
  })
  const concrete = new T.MeshStandardMaterial({
    roughness: 0.86,
    metalness: 0.05,
  })
  const enamel = new T.MeshStandardMaterial({
    roughness: 0.22,
    metalness: 0.49,
  })
  const lamp = new T.MeshBasicMaterial()
  const cube = new T.BoxGeometry(1, 1, 1),
    rod = new T.CylinderGeometry(1, 1, 1, 8)
  const socket = new T.SphereGeometry(1, 10, 7)
  const stamp = new T.Object3D()
  const batches = new Map<
    Material,
    Map<BufferGeometry, { matrix: Matrix4; color: number }[]>
  >()
  function piece(
    geometry: BufferGeometry,
    material: Material,
    color: number,
    pos: V3,
    dims: V3,
    rot: V3 = [0, 0, 0]
  ) {
    stamp.position.fromArray(pos)
    stamp.scale.fromArray(dims)
    stamp.rotation.set(...rot)
    stamp.updateMatrix()
    add(geometry, material, color)
  }
  function add(geometry: BufferGeometry, material: Material, color: number) {
    let shapes = batches.get(material)
    if (!shapes) {
      shapes = new Map()
      batches.set(material, shapes)
    }
    let instances = shapes.get(geometry)
    if (!instances) {
      instances = []
      shapes.set(geometry, instances)
    }
    instances.push({ matrix: stamp.matrix.clone(), color })
  }
  const yAxis = new T.Vector3(0, 1, 0)
  function bar(
    a: V3,
    b: V3,
    r: number,
    color: number,
    material: Material = steel,
    depth = r
  ) {
    const from = new T.Vector3(...a),
      dir = new T.Vector3(...b).sub(from)
    stamp.position.copy(from).addScaledVector(dir, 0.5)
    stamp.scale.set(r, dir.length(), depth)
    stamp.quaternion.setFromUnitVectors(yAxis, dir.normalize())
    stamp.updateMatrix()
    add(rod, material, color)
  }
  function mesh(geo: BufferGeometry, mat: Material) {
    const item = new T.Mesh(geo, mat)
    scene.add(item)
    return item
  }

  // Continuous surfaces behind the individual plates, rebates and portal ribs.
  piece(cube, concrete, 0x15233c, [0, 4.4, 6.8], [7.28, 0.22, 14.0])
  for (const side of [-1, 1]) {
    piece(cube, concrete, 0x101d36, [side * 3.66, 2.1, 6.8], [0.22, 4.45, 14.0])
    // Continuous angled soffits close the corners between the portal ribs.
    piece(
      cube,
      steel,
      0x304a75,
      [side * 3.13, 3.93, 6.8],
      [1.12, 0.18, 14.05],
      [0, 0, (-side * Math.PI) / 4]
    )
    for (let i = 0; i < 6; i++) {
      const z = 0.95 + i * 2.27
      const value = [0x344e77, 0x223c64, 0x324c72][i % 3]
      piece(cube, steel, value, [side * 3.51, 1.87, z], [0.15, 2.9, 2.195])
      piece(cube, steel, 0x1b3155, [side * 3.49, 0.23, z], [0.16, 0.41, 2.2])
      piece(
        cube,
        steel,
        0x7495b6,
        [side * 3.405, 0.46, z],
        [0.037, 0.038, 2.16]
      )
      piece(cube, steel, 0x627b9c, [side * 3.41, 2.86, z], [0.036, 0.046, 2.19])
      for (const dy of [0.66, 2.67])
        for (const dz of [-0.93, 0.93])
          piece(
            socket,
            steel,
            0xa8bfd6,
            [side * 3.423, dy, z + dz],
            [0.021, 0.035, 0.035]
          )
      // Recessed strips have a backing, a polished bezel and an ice-blue diffuser.
      piece(cube, steel, 0x122440, [side * 3.398, 1.11, z], [0.075, 0.22, 1.7])
      piece(
        cube,
        enamel,
        0x718db0,
        [side * 3.35, 1.15, z],
        [0.035, 0.082, 1.54]
      )
      piece(cube, lamp, 0xd7f3ff, [side * 3.328, 1.15, z], [0.015, 0.031, 1.47])
      const ventHeight = 1.65
      for (let j = 0; j < 7; j++)
        piece(
          cube,
          steel,
          0x293441,
          [side * 3.42, ventHeight + j * 0.052, z - 0.68],
          [0.022, 0.019, 0.43]
        )
    }
  }

  // The chamfered steel collars have real thickness, bevels and separate edge trims.
  function collar(width: number, height: number, thick: number, depth: number) {
    const outline = (w: number, h: number) => [
      [-w, -0.09],
      [-w, h - 0.68],
      [-w + 0.68, h],
      [w - 0.68, h],
      [w, h - 0.68],
      [w, -0.09],
    ]
    const points = [
      ...outline(width, height),
      ...outline(width + thick, height + thick).reverse(),
    ]
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
    shape.closePath()
    return new T.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelSize: 0.025,
      bevelThickness: 0.026,
      bevelSegments: 2,
      steps: 1,
      curveSegments: 1,
    })
  }
  const arch = collar(3.08, 3.98, 0.44, 0.21),
    trim = collar(3.09, 3.99, 0.07, 0.03)
  for (const z of [0, 2.36, 4.72, 7.08, 9.44, 11.8]) {
    piece(arch, steel, 0x1f3b69, [0, 0, z], [1, 1, 1])
    piece(trim, enamel, 0x7097c6, [0, 0, z + 0.214], [1, 1, 1])
    for (const x of [-2.15, -1.12, 0, 1.12, 2.15]) {
      piece(
        rod,
        steel,
        0xb0c8df,
        [x, 4.21, z + 0.224],
        [0.033, 0.024, 0.033],
        [Math.PI / 2, 0, 0]
      )
    }
    for (const side of [-1, 1]) {
      for (const y of [0.28, 1.45, 2.63, 3.22]) {
        piece(
          cube,
          steel,
          0x526e95,
          [side * 3.27, y, z + 0.218],
          [0.25, 0.095, 0.025]
        )
        for (const offset of [-0.076, 0.076])
          piece(
            rod,
            steel,
            0x9fbada,
            [side * 3.27 + offset, y, z + 0.241],
            [0.019, 0.022, 0.019],
            [Math.PI / 2, 0, 0]
          )
      }
      bar(
        [side * 2.99, 3.53, z + 0.19],
        [side * 2.65, 3.87, z + 0.19],
        0.061,
        0x333540
      )
      bar(
        [side * 2.99, 3.53, z + 0.235],
        [side * 2.65, 3.87, z + 0.235],
        0.029,
        0xbbe9ff,
        lamp
      )
    }
    piece(cube, steel, 0x192e50, [0, 4.25, z + 1.11], [6.8, 0.15, 1.96])
    // Narrow ceiling luminaires reflect as ribbons in the dark enamel.
    for (const side of [-1, 1]) {
      piece(
        cube,
        steel,
        0x172b48,
        [side * 2.25, 4.085, z + 1.21],
        [0.15, 0.075, 1.68]
      )
      piece(
        cube,
        lamp,
        0x9ddfff,
        [side * 2.25, 4.044, z + 1.21],
        [0.061, 0.012, 1.56]
      )
    }
    for (let j = -3; j <= 3; j++) {
      piece(
        cube,
        steel,
        0x263e62,
        [j * 0.74, 4.147, z + 1.1],
        [0.7, 0.058, 1.8]
      )
      piece(
        cube,
        steel,
        0x172b48,
        [j * 0.74, 4.113, z + 0.29],
        [0.63, 0.018, 0.037]
      )
    }
  }

  // Ground-space shading keeps the aggregate, tile joints and reflected light in focus at every distance.
  const ground = new T.ShaderMaterial({
    extensions: { derivatives: true },
    uniforms: lights.reflectionUniforms,
    vertexShader: `varying vec3 world; void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 world;
    ${followSpotReflection}
    float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float noise(vec2 p){vec2 f=fract(p); f=f*f*(3.-2.*f);vec2 i=floor(p);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    void main(){vec2 p=world.xz;
      vec2 tile=(p+vec2(.82,.3))/vec2(1.64,1.58), edge=(.5-abs(fract(tile)-.5))/max(fwidth(tile),vec2(.00001));
      float joint=smoothstep(.22,1.65,min(edge.x,edge.y));
      float grain=noise(p*59.)*.55+noise(p*14.)*.28+noise(p*4.)*.17;
      float exitLight=exp(-max(0.,p.y)*.22);
      vec3 base=mix(vec3(.012,.024,.057),vec3(.14,.25,.45),exitLight);
      float wipe=noise(p*vec2(12.,1.3))*.5+noise(p*vec2(4.,.48))*.5;
      float wear=.55+.65*wipe;
      base*=.78+.24*grain+.10*hash(floor(tile));base*=mix(.58,1.,joint);
      float glint=pow(.5+.5*cos((p.y-.3)*2.66),3.);
      float reflected=exp(-pow(abs(abs(p.x)-2.68)*1.6,2.))*(.32+.68*glint);
      base+=vec3(.15,.41,.79)*reflected*wear;
      float sky=exp(-p.x*p.x*.50)*exp(-abs(p.y-2.8)*.30);
      base+=vec3(.04,.11,.23)*sky*wear;
      float rim=exp(-abs(p.y-.12)*1.6);
      base+=vec3(.20,.41,.69)*rim*wear;
      float ribbon=exp(-abs(abs(p.x)-2.68)*20.)*(.25+.75*glint);
      base+=vec3(.29,.63,.96)*ribbon*wear;
      base+=vec3(.29,.63,.96)*reflectedSpot(world)*wear*mix(.4,1.,joint);
      gl_FragColor=vec4(base,1.);
      #include <colorspace_fragment>
    }`,
  })
  const floor = mesh(new T.PlaneGeometry(7.32, 14.45), ground)
  floor.rotation.x = -Math.PI / 2
  floor.position.set(0, -0.018, turfEdgeZ + 14.45 / 2)
  for (const side of [-1, 1]) {
    piece(cube, steel, 0x303847, [side * 2.91, 0.005, 6.8], [0.15, 0.021, 14.1])
    piece(
      cube,
      enamel,
      0x8ab7dd,
      [side * 2.8, 0.013, 6.8],
      [0.035, 0.011, 14.1]
    )
    for (let i = 0; i < 92; i++)
      piece(
        cube,
        steel,
        0x4a6e94,
        [side * 2.91, 0.019, i * 0.152],
        [0.12, 0.012, 0.024]
      )
  }

  // Turf and painted battle-circle markings occupy the same physical playing surface.
  const grass = mesh(
    new T.PlaneGeometry(78, 36),
    new T.ShaderMaterial({
      extensions: { derivatives: true },
      uniforms: lights.uniforms,
      vertexShader: `varying vec3 turf; void main(){vec4 p=modelMatrix*vec4(position,1.);turf=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec3 turf;
      ${lightOnSurface}
      float grain(vec2 v){vec3 n=fract(vec3(v.xyx)*.1031);n+=dot(n,n.yzx+33.33);return fract((n.x+n.y)*n.z);}
      void main(){vec2 p=turf.xz-vec2(0.,-13.5);float r=length(p),w=max(.025,fwidth(r)*.65);
      float stripe=smoothstep(-.48,.48,sin(p.y*1.28));
      vec3 field=mix(vec3(.022,.18,.124),vec3(.048,.26,.166),stripe);
      float inside=1.-smoothstep(4.45-w,4.45+w,r);
      field=mix(field,p.y<0.?vec3(.45,.093,.105):vec3(.37,.45,.51),inside*.70);
      float center=1.-smoothstep(.12,.12+fwidth(p.y),abs(p.y));
      float line=max(center,1.-smoothstep(.08,.08+w,abs(r-4.46)));
      float disk=1.-smoothstep(.75-w,.75+w,r);
      line=mix(line,1.-smoothstep(.08,.08+w,abs(r-.73)),disk);
      field=mix(field,vec3(.86,.95,.98),line*.93);
      float fibre=grain(floor(turf.xz*vec2(89.,43.)))-.5;
      float filtered=1.-smoothstep(.25,1.,max(fwidth(turf.x),fwidth(turf.z))*43.);
      float flood=exp(-dot(p*vec2(.058,.065),p*vec2(.058,.065)));
      field*=(.75+.29*flood+.15*fibre*filtered)*(1.-.25*exp(-max(0.,-turf.z)*.36));
      field*=vec3(.60,.66,.80);
      field+=(field+vec3(.038,.078,.10))*vec3(.64,.98,1.22)*stadiumLight(turf);
      gl_FragColor=vec4(field,1.);
      #include <colorspace_fragment>
      }`,
    })
  )
  grass.rotation.x = -Math.PI / 2
  grass.position.set(0, -0.035, -16)

  // Faceted bowl, aisle gaps, tread noses, double handrails and cantilevered canopy.
  for (let i = -22; i <= 22; i++) {
    const angle = i * 0.066
    const rowPiece = (
      row: number,
      y: number,
      zOffset: number,
      height: number,
      depth: number,
      color: number,
      mat: Material
    ) => {
      const p = seatPosition(angle, row),
        r = 18.5 + row * 0.94
      piece(
        cube,
        mat,
        color,
        [p.x + Math.sin(angle) * zOffset, y, p.z - Math.cos(angle) * zOffset],
        [r * 0.0665, height, depth],
        [0, -angle, 0]
      )
    }
    for (let row = 0; row < 8; row++) {
      const y = seatPosition(angle, row).y
      rowPiece(row, y - 0.36, 0, 0.68, 0.98, 0x435773, concrete)
      rowPiece(row, y - 0.045, -0.36, 0.06, 0.22, 0x95b0c7, enamel)
    }
    rowPiece(0, 0.42, -0.64, 0.8, 0.19, 0x173657, enamel)
    rowPiece(0, 0.8, -0.64, 0.075, 0.23, 0xa6cbe7, steel)
    rowPiece(8, 5.85, 0, 1.85, 0.45, 0x26374f, concrete)
    rowPiece(8, 5.71, -0.42, 0.5, 0.13, 0x244988, enamel)
    rowPiece(8, 6.11, -0.44, 0.1, 0.13, 0x8cb6e2, enamel)
    rowPiece(9, 7.96, -0.75, 0.26, 3.0, 0x506783, steel)
    rowPiece(9, 7.64, -2.22, 0.56, 0.22, 0x294e87, enamel)
    rowPiece(9, 7.35, -2.22, 0.06, 0.23, 0xa4c6e4, enamel)
    if (i % 2 === 0) {
      const p = seatPosition(angle, 8)
      bar([p.x, 4.76, p.z], [p.x, 7.83, p.z], 0.061, 0x8b979e)
      bar(
        [p.x, 6.76, p.z],
        [p.x - Math.sin(angle) * 1.68, 7.83, p.z + Math.cos(angle) * 1.68],
        0.043,
        0xa5a7a8
      )
    }
  }
  // A field-side tripod and yoke carry the followspot above the advertising rail.
  const { x, y, z } = followSpot
  for (let leg = 0; leg < 3; leg++) {
    const angle = (leg * Math.PI * 2) / 3
    bar(
      [x, 1.58, z],
      [x + 0.97 * Math.cos(angle), 0, z + 0.97 * Math.sin(angle)],
      0.055,
      0x526e95
    )
  }
  bar([x, 0.17, z], [x, y - 0.53, z], 0.074, 0x526e95)
  bar([x - 0.47, y - 0.53, z], [x + 0.47, y - 0.53, z], 0.045, 0x344452)
  for (const side of [-1, 1])
    bar(
      [x + side * 0.47, y - 0.53, z],
      [x + side * 0.47, y, z],
      0.045,
      0x344452
    )
  for (const angle of fixtureAngles) {
    const p = seatPosition(angle, 8)
    const board = new T.Group()
    board.position.set(p.x, 8.78, p.z)
    board.rotation.y = -angle * 0.7
    const face = new T.Mesh(
      new T.BoxGeometry(4.42, 1.06, 0.24),
      new T.MeshStandardMaterial({
        color: 0x344452,
        metalness: 0.45,
        roughness: 0.42,
      })
    )
    board.add(face)
    const glare = new T.Mesh(
      new T.PlaneGeometry(5.7, 2.35),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `varying vec2 lens;void main(){lens=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 lens;void main(){vec2 d=(lens-.5)*2.;float g=exp(-pow(abs(d.x),6.)*5.-d.y*d.y*4.);
      gl_FragColor=vec4(.54,.77,1.,g*.78);}`,
      })
    )
    glare.position.z = 0.32
    board.add(glare)
    scene.add(board)
    board.updateMatrixWorld()
    for (let ix = 0; ix < 8; ix++)
      for (let iy = 0; iy < 2; iy++) {
        const pt = new T.Vector3(
          (ix - 3.5) * 0.51,
          (iy - 0.5) * 0.47,
          0.15
        ).applyMatrix4(board.matrixWorld)
        piece(socket, steel, 0x8ea6c3, pt.toArray(), [0.22, 0.195, 0.09])
        piece(
          socket,
          lamp,
          0xf0f8ff,
          [pt.x, pt.y, pt.z + 0.065],
          [0.155, 0.145, 0.076]
        )
      }
  }
  const color = new T.Color()
  for (const [mat, shapes] of batches)
    for (const [geometry, instances] of shapes) {
      const group = new T.InstancedMesh(geometry, mat, instances.length)
      instances.forEach((o, i) => {
        group.setMatrixAt(i, o.matrix)
        group.setColorAt(i, color.setHex(o.color))
      })
      scene.add(group)
    }
  return lights
}
