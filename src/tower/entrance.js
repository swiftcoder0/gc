import * as T from 'three'
import { box, mesh, group, glow, batch, marble, basic, seed, disk } from './geometry'
import { portalMotion } from './motion'
import { hostScene } from './hosts'
import { smooth } from './journey'
import { ASSET_PATHS } from '../constants/assets'

export function entrance(p, m, small, load) {
  const architecture = group(p)
  marble(p, m, 48, 114, 31, small)
  const warm = basic(0x513622)
  const rand = seed(57)
  const lamps = []
  for (const side of [-1, 1]) {
    const x = side * 5.7
    box(architecture, m.black, x, 42, -11, 4.65, 84, 15)
    for (let i = 0; i < 34; i++) {
      box(architecture, i % 3 ? m.dark : m.steel, side * (3.4 + i * 0.14), 40, -3.45, 0.042, 80, 0.17)
    }
    box(architecture, m.red, side * 7.6, 43, -3.34, 0.055, 80, 0.08)
    for (let i = 0; i < 6; i++) {
      const x = side * (3.52 + i * 0.74)
      for (let j = 0; j < 3; j++) {
        const y = 1.02 + j * 2.84
        box(architecture, m.amber, x, y, -3.3, 0.055, 0.43, 0.04)
        glow(p, m, x, y, -3.21, 0xffae53, 1.36, 2.3, 0.87)
      }
    }
    for (let i = 0; i < 19; i++) {
      box(architecture, m.black, side * 3.6, 3, -3.5 - i * 0.62, 0.26, 6, 0.23)
      box(architecture, m.steel, side * 3.42, 3, -3.5 - i * 0.62, 0.03, 6, 0.035)
      if (i % 3 === 0) {
        box(architecture, m.amber, side * 3.43, 2, -3.35 - i * 0.62, 0.07, 3, 0.054)
        glow(p, m, side * 3.37, 2, -3.24 - i * 0.62, 0xffb364, 1, 5, 0.64)
      }
    }
    for (let i = 0; i < 8; i++) {
      const z = -i * 1.45 - 1.5
      const lamp = box(p, m.amber.clone(), side * 1.32, 0.012, z, 0.035, 0.02, 1.25)
      lamps.push(lamp)
    }
    for (let i = 0; i < 15; i++) {
      const z = i * 4 + 2,
        xx = side * (7 + rand())
      box(architecture, m.dark, xx, 1.7, z, 0.064, 3.4, 0.064)
      box(architecture, m.white, xx, 3.5, z, 0.11, 0.31, 0.11)
      glow(p, m, xx, 3.5, z, 0xffbd7a, 1.65, 1.7, 0.96)
      box(architecture, m.dark, side * 5, 0.14, z, 1, 0.28, 3.99)
    }
    for (let i = 0; i < 3; i++) {
      const xx = side * (4 + i * 0.87)
      disk(architecture, m.dark, xx, 0.21, -2, 0.57, 0.42)
      disk(architecture, m.amber, xx, 0.42, -2, 0.53, 0.018)
      for (let j = 0; j < 45; j++) {
        const leaf = mesh(
          architecture,
          new T.SphereGeometry(1, 6, 4),
          m.black,
          xx + (rand() - 0.5) * 0.8,
          0.57,
          -2 + rand() * 0.6 - 0.3,
        )
        leaf.scale.set(0.056, 0.15 + rand() * 0.3, 0.043)
        leaf.rotation.z = rand() * 1.8 - 0.9
      }
      glow(p, m, xx, 0.46, -1.52, 0xffc357, 1.3, 0.55, 0.68)
    }
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const x = side * (2.18 + 0.34 * i)
      box(architecture, m.dark, x, 2.72, -12.55, 0.23, 5.46, 0.45)
      box(architecture, m.amber, x + 0.1, 2.72, -12.31, 0.031, 5.46, 0.04)
      glow(p, m, x, 1.8, -12.19, 0xff9a48, 0.76, 4, 0.86)
      for (const y of [1, 3.4, 5.8]) glow(p, m, side * (3.72 + i * 1.22), y, -3.1, 0xffa247, 1.7, 2, 0.63)
    }
  box(architecture, m.black, 0, 5.82, -7, 7.35, 0.22, 14)
  for (let i = 0; i < 14; i++) {
    box(architecture, m.dark, 0, 5.65, -i, 7, 0.12, 0.98)
    box(architecture, m.white, 0, 5.56, -i, 3.3, 0.039, 0.042)
    box(architecture, m.amber, 0, 5.55, -i, 3.6, 0.026, 0.072)
    glow(p, m, 0, 5.49, -i, 0xffb161, 5.6, 0.55, 0.52)
  }
  for (let i = 0; i < 20; i++) {
    const y = 6 + i * 3.8
    box(architecture, m.black, 0, y, -9, 7, 0.55, 11)
    box(architecture, warm, 0, y + 1.9, -7.5, 7.1, 3.45, 0.08)
    box(architecture, m.amber, 0, y + 2.68, -5, 5, 0.072, 0.1)
    for (const s of [-1, 1]) {
      box(architecture, m.dark, s * 1.75, y + 1.16, -5.5, 2.45, 0.095, 1.2)
      box(architecture, m.black, s * 1.4, y + 1.54, -5.32, 0.87, 0.56, 0.15)
    }
    for (let j = -4; j <= 4; j++) box(architecture, m.dark, j * 0.84, y + 1.9, -3.5, 0.071, 3.8, 0.14)
  }
  box(architecture, m.black, 0, 0.002, 0, 3.6, 0.004, 0.23)
  box(architecture, m.black, 0, 4.55, -12.95, 4.32, 2.21, 0.18)
  for (const side of [-1, 1]) {
    box(architecture, m.steel, side * 2.03, 1.73, -12.75, 0.1, 3.46, 0.1)
    box(architecture, m.amber, side * 2.14, 1.73, -12.72, 0.03, 3.46, 0.03)
  }
  box(architecture, m.amber, 0, 3.46, -12.77, 4.13, 0.028, 0.04)
  batch(architecture)
  const door = [-1, 1].map((i) => {
    const leaf = group(p, i * 0.98, 1.72, -12.9)
    box(leaf, m.dark, 0, 0, 0, 1.955, 3.45, 0.14)
    box(leaf, m.steel, -i * 0.945, 0, 0.08, 0.04, 3.44, 0.023)
    return leaf
  })
  for (const i of [-1, 1]) {
    box(p, m.dark, i * 2.6, 2.8, -13, 1.25, 5.6, 0.34)
    box(p, m.white, i * 2, 2.1, -12.78, 0.04, 4.2, 0.03)
  }
  const logo = mesh(
    p,
    new T.PlaneGeometry(1.1, 1.1),
    basic(0xffffff, { map: m.crest, transparent: true }),
    0,
    4.12,
    -12.74,
  )
  const gate = group(p, 0, 1.45, 0)
  gate.scale.setScalar(0.64)
  let rotate
  const people = []
  load(ASSET_PATHS.tower.portal, ({ scene }) => {
    const model = scene.clone(true)
    gate.add(model)
    for (const ring of model.children) {
      for (const o of ring.children) {
        if (o.material.name === 'Brushed titanium') {
          o.material.color.set(0xaca69b)
          o.material.roughness = 0.225
          o.material.onBeforeCompile = m.steel.onBeforeCompile
        }
        if (o.material.name === 'Ice inlay') o.material.emissiveIntensity = 3
      }
      batch(ring)
    }
    rotate = portalMotion(model)
  })
  ASSET_PATHS.tower.hosts.forEach((path, i) =>
    load(
      path,
      (asset) => {
        people.push(hostScene(p, m, asset, i))
      },
      true,
    ),
  )
  return (c) => {
    const enter = c.view.phase === 'enter' ? c.progress * 5.3 : 0
    rotate?.(c.t, enter / 1.42)
    people.forEach((move) => move(c.t, enter))
    const open = smooth((enter - 3.1) / 0.85)
    door.forEach((d, i) => (d.position.x = (i ? 1 : -1) * (0.98 + open * 2)))
    logo.visible = enter < 4.35
    lamps.forEach((l) =>
      l.material.color
        .copy(m.amber.color)
        .multiplyScalar(0.12 + 1.45 * smooth((enter - 1.45 + l.position.z * 0.135) / 0.32)),
    )
  }
}
