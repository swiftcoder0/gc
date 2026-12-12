import * as T from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export function place(parent, obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}
export const group = (parent, ...p) => place(parent, new T.Group(), ...p)
export function mesh(parent, geometry, material, ...p) {
  return place(parent, new T.Mesh(geometry, material), ...p)
}
export function box(p, m, x, y, z, w, h, d) {
  return mesh(p, new T.BoxGeometry(w, h, d), m, x, y, z)
}
export function disk(p, m, x, y, z, r, h) {
  return mesh(p, new T.CylinderGeometry(r, r, h, 80), m, x, y, z)
}
export function tube(p, m, from, to, r) {
  const a = new T.Vector3(...from),
    b = new T.Vector3(...to)
  const obj = mesh(p, new T.CylinderGeometry(r, r, a.distanceTo(b), 16), m, ...a.clone().lerp(b, 0.5))
  obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize())
  return obj
}
export const basic = (color, options) => new T.MeshBasicMaterial({ color, ...options })
export function metal(color, roughness = 0.28, metalness = 0.88) {
  const material = new T.MeshStandardMaterial({ color, roughness, metalness })
  if (metalness > 0.8)
    material.onBeforeCompile = (shader) => {
      const varying = 'varying vec3 brushed;\n'
      shader.vertexShader =
        varying +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n brushed=position;')
      shader.fragmentShader =
        varying +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
      float strand=fract(sin(dot(floor(brushed.xy*vec2(4.,540.)),vec2(1.68,21.1)))*5831.);
      float sheen=.5+.5*sin(4.2*brushed.y+brushed.x*1.75+2.*normal.x);
      outgoingLight *= .43+.56*sheen+.123*strand;
      #include <opaque_fragment>
    `,
        )
    }
  return material
}
export function seed(n = 12) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function palette() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [pos, alpha] of [
    [0, 1],
    [0.09, 0.76],
    [0.23, 0.33],
    [0.55, 0.085],
    [1, 0],
  ])
    grad.addColorStop(pos, 'rgba(255,255,255,' + alpha + ')')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  const halo = new T.CanvasTexture(canvas)
  return {
    halo,
    black: metal(0x12161b, 0.39, 0.52),
    steel: metal(0xa4a9b3, 0.23),
    silver: metal(0xfafaff, 0.2),
    dark: metal(0x393d46, 0.26),
    stone: metal(0x202329, 0.52, 0.25),
    glass: basic(0xaed8ed, { transparent: true, opacity: 0.065, depthWrite: false, side: T.DoubleSide }),
    amber: basic(0xffcf8f),
    white: basic(0xfff7e9),
    ice: basic(0xa6ebff),
    red: basic(0xff2b24),
    mint: basic(0x65ffbd),
    blue: basic(0x50bfff),
  }
}
export function glow(p, m, x, y, z, color, w, h = w, opacity = 0.55, shadow = false) {
  const sprite = place(
    p,
    new T.Sprite(
      new T.SpriteMaterial({
        map: m.halo,
        color,
        transparent: true,
        opacity,
        blending: shadow ? T.NormalBlending : T.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    ),
    x,
    y,
    z,
  )
  sprite.scale.set(w, h, 1)
  return sprite
}
export function contact(p, m, x, y, z, w, d) {
  const obj = mesh(
    p,
    new T.PlaneGeometry(w, d),
    basic(0, { map: m.halo, transparent: true, depthWrite: false }),
    x,
    y,
    z,
  )
  obj.rotation.x = -Math.PI / 2
  return obj
}
// Combine only rigid siblings, leaving named pivots, skinned meshes and independent controls intact.
export function batch(parent) {
  const groups = new Map()
  for (const obj of parent.children) {
    if (
      !obj.isMesh ||
      obj.isSkinnedMesh ||
      obj.isReflector ||
      obj.children.length ||
      obj.userData.live ||
      obj.material.transparent
    )
      continue
    if (!groups.has(obj.material)) groups.set(obj.material, [])
    groups.get(obj.material).push(obj)
  }
  for (const [mat, list] of groups) {
    if (list.length < 2) continue
    const pieces = list.map((o) => {
      o.updateMatrix()
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
      for (const attr of Object.keys(geo.attributes))
        if (!['position', 'normal'].includes(attr)) geo.deleteAttribute(attr)
      return geo.applyMatrix4(o.matrix)
    })
    const merged = mergeGeometries(pieces)
    if (merged) {
      mesh(parent, merged, mat)
      list.forEach((o) => {
        parent.remove(o)
        o.geometry.dispose()
      })
    }
    pieces.forEach((g) => g.dispose())
  }
}
export function dispose(root, keep = new Set()) {
  const resources = new Set()
  root.traverse((o) => {
    if (o.isReflector) o.dispose()
    if (o.isInstancedMesh) o.dispose()
    if (o.skeleton) resources.add(o.skeleton)
    if (o.geometry && !o.isSprite) resources.add(o.geometry)
    if (o.material)
      for (const mat of [o.material].flat()) {
        resources.add(mat)
        for (const val of Object.values(mat)) if (val?.isTexture) resources.add(val)
      }
  })
  for (const obj of resources) if (!keep.has(obj)) obj.dispose()
  root.removeFromParent()
}

// Procedural studio light strips in linear HDR. Their reflections move with the metal.
export function environment() {
  const w = 512,
    h = 256,
    data = new Float32Array(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h
      let light = 0.055 + 0.23 * v
      for (const [a, b, width, power] of [
        [0.05, 0.5, 0.012, 4],
        [0.26, 0.55, 0.016, 2],
        [0.38, 0.6, 0.04, 3],
        [0.52, 0.5, 0.015, 3],
        [0.68, 0.52, 0.011, 12],
        [0.79, 0.65, 0.037, 6],
        [0.93, 0.58, 0.012, 8],
      ]) {
        light += power * Math.exp(-(((u - a) / width) ** 2 + ((v - b) / 0.18) ** 2))
      }
      light += 3 * Math.exp(-(((v - 0.73) / 0.025) ** 2)) + 0.6 * Math.exp(-(((v - 0.32) / 0.04) ** 2))
      const cool = u < 0.5 || u > 0.83
      data.set([light * (cool ? 0.74 : 1), light * 0.89, light * (cool ? 1.13 : 0.74), 1], 4 * (y * w + x))
    }
  const map = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType)
  map.mapping = T.EquirectangularReflectionMapping
  map.needsUpdate = true
  return map
}
export function marble(p, m, width, depth, z, small) {
  const shader = Reflector.ReflectorShader
  const mirror = new Reflector(new T.PlaneGeometry(width, depth), {
    textureWidth: small ? 360 : 768,
    textureHeight: small ? 420 : 480,
    multisample: 0,
    clipBias: 0.001,
    shader: {
      ...shader,
      vertexShader:
        'varying vec2 tile;\n' + shader.vertexShader.replace('vUv =', 'tile = position.xy; vUv ='),
      fragmentShader:
        `
      varying vec2 tile;
      float hash(vec2 p){return fract(sin(dot(p,vec2(43.12,67.21)))*4375.46);}
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
      }
    ` +
        shader.fragmentShader.replace(
          /vec4 base = [^;]*;\s*gl_FragColor = [^;]*;/,
          `
      vec2 st=vUv.xy/vUv.w;
      float wet=noise(tile*3.)*.55+.45*noise(tile*11.);
      float grain=noise(tile*vec2(92.,148.))-.5;
      float scratch=noise(tile*vec2(7.,43.))-.5;
      st+=vec2(grain*.003,(grain+scratch)*.024)*wet;
      vec3 r=texture2D(tDiffuse,st).rgb;
      vec2 f=abs(fract(tile/1.32+.5)-.5);
      float joint=1.-smoothstep(.0005,.002,min(f.x,f.y));
      float vein=pow(max(0.,1.-abs(noise(tile*1.4)+.16*noise(tile*14.)+.045*grain-.56)*8.),8.);
      vec3 c=r*(.18+wet*.38)+vec3(.012,.016,.021)*(1.+grain+.7*wet+vein*3.)+joint*.048;
      gl_FragColor=vec4(c,1.);
    `,
        ),
    },
  })
  mirror.rotation.x = -Math.PI / 2
  // Reuse the previous reflection on alternate frames when the GPU is under load.
  const renderReflection = mirror.onBeforeRender
  let rendered = false
  mirror.onBeforeRender = function (renderer, ...args) {
    if (renderer.getPixelRatio() < 0.95 && rendered) {
      rendered = false
      return
    }
    rendered = true
    renderReflection.call(this, renderer, ...args)
  }
  return place(p, mirror, 0, 0, z)
}
