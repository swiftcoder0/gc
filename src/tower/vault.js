import * as T from 'three'
import { group, mesh, disk, glow, basic, contact, batch, place, box } from './geometry'
import { birdMotion } from './motion'
import { ASSET_PATHS } from '../constants/assets'
import { smooth } from './journey'

export function pedestal(p, m, accent, color) {
  const base = group(p)
  for (const [y, r, h, mat] of [
    [0.15, 1.99, 0.3, m.black],
    [0.34, 1.98, 0.19, m.steel],
    [0.45, 1.965, 0.035, accent],
    [0.49, 1.93, 0.045, m.silver],
    [0.53, 1.88, 0.05, m.dark],
  ]) {
    disk(base, mat, 0, y, 0, r, h)
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 0.55 - 1.1
    glow(base, m, Math.sin(a) * 2, 0.45, Math.cos(a) * 2, color, 1.6, 0.16, 0.52)
  }
  return base
}
export function vault(p, m, load) {
  const chamber = pedestal(p, m, m.mint, 0x39ffa6)
  const glass = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 v,n;void main(){
      vec4 pt=modelMatrix*vec4(position,1.);v=cameraPosition-pt.xyz;
      n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*pt;}`,
    fragmentShader: `varying vec3 v,n;void main(){
      vec3 a=normalize(n),b=normalize(v),r=reflect(-b,a);
      float edge=pow(1.-abs(dot(a,b)),2.6);
      float strip=pow(max(0.,cos(9.*r.z+.9)),55.)*.18+pow(max(0.,cos(6.*r.x+3.)),180.)*.22;
      gl_FragColor=vec4(.65,.99,.89,.023+edge*.46+strip*smoothstep(.3,.9,abs(r.x)));
    }`,
  })
  mesh(chamber, new T.CylinderGeometry(1.89, 1.89, 2.96, 100, 1, true), glass, 0, 2, 0)
  for (const y of [0.6, 3.45]) {
    const trim = mesh(chamber, new T.TorusGeometry(1.88, 0.009, 6, 100), m.mint, 0, y, 0)
    trim.rotation.x = Math.PI / 2
  }
  disk(chamber, m.steel, 0, 3.68, 0, 1.97, 0.36)
  disk(chamber, m.black, 0, 3.49, 0, 1.96, 0.045)
  disk(chamber, m.mint, 0, 3.45, 0, 1.37, 0.04)
  disk(chamber, m.dark, 0, 4.9, 0, 1.64, 2.52)
  disk(chamber, m.mint, 0, 0.55, 0, 1.74, 0.035)
  disk(chamber, m.steel, 0, 0.58, 0, 1.7, 0.028)
  disk(chamber, m.black, 0, 0.665, -0.28, 1.27, 0.24)
  disk(chamber, m.dark, 0, 0.8, -0.28, 1.28, 0.02)
  const light = place(chamber, new T.PointLight(0x68ffbd, 12, 5), 0, 3.19, -0.5)
  place(chamber, new T.PointLight(0x42ffb4, 4, 6), 1.5, 1.2, -0.92)
  glow(chamber, m, 0, 3.31, 0, 0x55ffad, 5, 1.25, 0.78)
  glow(chamber, m, 0, 0.7, 1.7, 0x63ffba, 5, 0.5, 0.32)
  contact(chamber, m, 0, 0.612, 1, 2.7, 1.48)
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const z = -2 - i * 3
      box(p, m.black, s * 4.8, 3, z, 1.14, 6, 1.42)
      box(p, m.mint, s * 4.28, 1.5, z + 0.73, 0.029, 3, 0.025)
      glow(p, m, s * 4.27, 0.25, z + 0.81, 0x68ffbd, 1.62, 0.55, 0.62)
      box(p, m.steel, s * 3.6, 0.012, z, 0.032, 0.018, 3)
    }
  batch(chamber)
  // Smoked glazing behind the exhibit keeps bright windows away from the character.
  box(p, basic(0x061613, { transparent: true, opacity: 0.82, depthWrite: false }), 0, 3, -6.8, 22, 6, 0.018)
  for (const s of [-1, 1]) {
    box(p, m.amber, s * 3.41, 2.56, -5.9, 0.026, 4.9, 0.024)
    glow(p, m, s * 3.41, 1, -5.8, 0xffca89, 1.65, 4, 0.4)
    glow(p, m, s * 1.83, 2.3, 0, 0x37e699, 0.26, 4.5, 0.43)
  }
  const mascot = group(p, 0, 0.606, 0.03)
  mascot.scale.setScalar(0.87)
  let animate
  load(ASSET_PATHS.tower.bird, (asset) => {
    const bird = asset.scene.clone(true)
    bird.traverse((o) => {
      if (o.material?.name === 'Cream') o.material.color.set(0xffc790)
    })
    mascot.add(bird)
    for (const key of ['LowerBeak', 'UpperBeak']) bird.getObjectByName(key).userData.live = true
    for (const key of ['Bird', 'Eye_L', 'Eye_R', 'ForkWing', 'Fork', 'Bite', 'Float_1', 'Float_2', 'Float_3'])
      batch(bird.getObjectByName(key))
    animate = birdMotion(bird)
  })
  const sweep = place(p, new T.PointLight(0x73ffd1, 5, 4), 0, 0.3, 2)
  return (c) => {
    light.intensity = 3 + smooth(c.walk) * 4.2
    sweep.position.z = 6.9 - 5 * c.walk
    animate?.(c.t, c.bite)
  }
}
