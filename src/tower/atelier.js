import * as T from 'three'
import { group, mesh, box, disk, glow, batch, tube, place, basic } from './geometry'
import segments from './crest.json'
import { smooth } from './journey'
import { pedestal } from './vault'

// Contours sampled from the supplied GC crest. Each group has its own radial seam.
function crest(parent, m, height, y) {
  const root = group(parent, 0, y, 0)
  const parts = segments.map((paths, i) => {
    const part = group(root)
    for (const points of paths) {
      const shape = new T.Shape(
        points.map(([x, y]) => new T.Vector2((x / 1277) * height, (y / 1277) * height)),
      )
      const geo = new T.ExtrudeGeometry(shape, {
        depth: height * 0.105,
        bevelEnabled: true,
        bevelThickness: 0.013,
        bevelSize: 0.009,
        bevelSegments: 3,
      })
      mesh(part, geo, m.silver, 0, 0, -height * 0.0525)
    }
    const center = new T.Box3()
      .setFromObject(part)
      .getCenter(new T.Vector3())
      .sub(root.getWorldPosition(new T.Vector3()))
    part.userData.dir = center.normalize()
    return part
  })
  const animate = (open, t) => {
    const amount = height * open
    parts.forEach((part, i) => {
      part.position.copy(part.userData.dir).multiplyScalar(amount * (i < 5 ? 0.34 : 0.18) + height * 0.011)
      part.position.z += amount * Math.sin(i * 4) * 0.17
      part.rotation.y = amount * Math.sin(i + 2) * 0.17
    })
    root.rotation.y = 0.2 + Math.sin(t * 0.52) * 0.13
    root.rotation.x = -0.035
  }
  animate.root = root
  return animate
}
function desk(p, m, x, z) {
  const g = group(p, x, 0, z)
  box(g, m.dark, 0, 0.81, 0, 2.42, 0.095, 1.2)
  for (const s of [-1, 1]) {
    box(g, m.black, s * 1.06, 0.4, 0, 0.115, 0.8, 1.08)
    box(g, m.dark, s * 0.29, 0.69, 0.58, 0.046, 0.55, 0.54)
    box(g, m.steel, s * 0.29, 0.686, 0.34, 0.07, 0.04, 0.25)
  }
  box(g, m.black, 0, 1.46, -0.23, 1.13, 0.68, 0.084)
  box(g, m.steel, 0, 1.13, -0.23, 0.09, 0.56, 0.075)
  box(g, m.black, 0, 0.887, 0.16, 0.72, 0.02, 0.22)
  box(g, m.black, 0, 0.55, 0.99, 0.73, 0.12, 0.66)
  box(g, m.dark, 0, 0.99, 1.28, 0.73, 0.86, 0.12)
  disk(g, m.steel, 0, 0.28, 1, 0.06, 0.52)
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257
    tube(g, m.steel, [0, 0.21, 1], [0.38 * Math.cos(a), 0.086, 1 + 0.38 * Math.sin(a)], 0.034)
    disk(g, m.black, 0.38 * Math.cos(a), 0.069, 1 + 0.38 * Math.sin(a), 0.069, 0.12)
  }
  batch(g)
  const screen = box(g, basic(0x537187), 0, 1.46, -0.18, 1.06, 0.6, 0.014)
  const lamp = box(g, m.amber.clone(), 0, 2.53, 0, 1.32, 0.04, 0.081)
  const halo = glow(g, m, 0, 2.5, 0.055, 0xffbf74, 2.9, 0.46, 0.8)
  return (v) => {
    lamp.material.color.copy(m.amber.color).multiplyScalar(v)
    halo.material.opacity = v * 0.79
    screen.material.color.setRGB(0.12 * v, 0.26 * v, 0.39 * v)
  }
}
export function foundry(p, m) {
  const logo = crest(p, m, 3.24, 2.04)
  const deskLights = [desk(p, m, 0, -2.15)]
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) deskLights.push(desk(p, m, s * (2.87 + i * 2.82), -3.2))
  const spec = place(p, new T.PointLight(0xffe3c5, 13, 8), -2, 3.6, 1.72)
  const groupLogo = logo.root
  let stage = 0
  return (c, dt) => {
    stage = T.MathUtils.damp(stage, c.view.beat, 3.1, dt)
    deskLights.forEach((light, i) => light(i ? smooth(stage * 3 - i + 0.6) : 1))
    spec.position.x = 2.8 * Math.sin(c.t * 0.63)
    const appear = smooth(stage * 1.36)
    groupLogo.scale.setScalar(Math.max(0.0001, appear))
    groupLogo.visible = appear > 0.001
    logo(1 - smooth((stage - 1) * 0.5), c.t)
    groupLogo.rotation.y += 0.46 * c.look
  }
}
function robot(p, m, side) {
  const base = group(p, side * 2.94, 0.81, -0.7)
  for (const [y, r, h, mat] of [
    [0.14, 0.56, 0.28, m.black],
    [0.28, 0.53, 0.04, m.blue],
    [0.4, 0.51, 0.22, m.steel],
  ])
    disk(base, mat, 0, y, 0, r, h)
  const shoulder = group(base, 0, 0.52, 0)
  const elbow = group(shoulder, 0, 2.21, 0)
  const wrist = group(elbow, 0, 1.78, 0)
  const claws = []
  for (const [joint, len, r] of [
    [shoulder, 2.21, 0.39],
    [elbow, 1.78, 0.32],
    [wrist, 0.45, 0.18],
  ]) {
    const axis = disk(joint, m.dark, 0, 0, 0, r, r * 2.4)
    axis.rotation.x = Math.PI / 2
    for (const s of [-1, 1]) {
      disk(joint, m.steel, 0, 0, s * r * 1.21, r * 0.84, 0.038).rotation.x = Math.PI / 2
      disk(joint, m.black, 0, 0, s * r * 1.29, r * 0.54, 0.05).rotation.x = Math.PI / 2
      for (let i = 0; i < 8; i++)
        disk(
          joint,
          m.black,
          Math.cos(i * 0.785) * r * 0.68,
          Math.sin(i * 0.785) * r * 0.68,
          s * r * 1.29,
          0.019,
          0.04,
        ).rotation.x = Math.PI / 2
    }
    disk(joint, m.steel, 0, len * 0.5, 0, r * 0.63, len)
    for (const a of [0.22, 0.32, 0.72, 0.79]) disk(joint, m.black, 0, len * a, 0, r * 0.685, 0.062)
    tube(joint, m.black, [r * 0.79, 0.1, 0], [r * 0.79, len - 0.05, 0], 0.062)
    tube(joint, m.blue, [r * 0.82, 0.13, 0.056], [r * 0.82, len - 0.12, 0.056], 0.012)
    batch(joint)
  }
  for (const s of [-1, 1]) {
    const claw = group(wrist, s * 0.13, 0.4, 0)
    box(claw, m.black, 0, 0.12, 0, 0.083, 0.27, 0.12)
    box(claw, m.silver, -s * 0.032, 0.26, 0, 0.13, 0.046, 0.11)
    claws.push(claw)
  }
  return (stage, t) => {
    // Two-link inverse kinematics keeps the end effector on its inspection arc.
    const retract = smooth(stage - 1)
    const dx = -side * (1.77 + 0.61 * smooth(stage) - 0.84 * retract)
    const dy =
      1.3 + 0.24 * side + 0.18 * Math.cos(stage * Math.PI) + retract * 0.87 + 0.018 * Math.sin(t + side)
    const bend =
      side *
      Math.acos(T.MathUtils.clamp((dx * dx + dy * dy - 2.21 ** 2 - 1.78 ** 2) / (2 * 2.21 * 1.78), -1, 1))
    shoulder.rotation.z =
      Math.atan2(-dx, dy) - Math.atan2(1.78 * Math.sin(bend), 2.21 + 1.78 * Math.cos(bend))
    elbow.rotation.z = bend
    wrist.rotation.z = side * 2.42 - bend - shoulder.rotation.z
    claws.forEach((o, i) => (o.rotation.z = (i ? 1 : -1) * (0.2 - 0.55 * retract)))
  }
}
export function laboratory(p, m) {
  const bench = group(p)
  box(bench, m.dark, 0, 0.65, 0, 8, 0.32, 3.5)
  for (const x of [-3, 3]) box(bench, m.black, x, 0.26, 0, 0.86, 0.56, 3)
  for (let i = 0; i < 27; i++)
    for (let j = 0; j < 9; j++) disk(bench, m.black, i * 0.28 - 3.64, 0.814, j * 0.36 - 1.44, 0.031, 0.014)
  for (let i = -4; i <= 4; i++) {
    box(bench, m.dark, i * 2, 1.1, -4.65, 1.93, 2.2, 0.98)
    for (let j = 1; j < 7; j++) box(bench, m.black, i * 2, j * 0.31, -4.13, 1.87, 0.056, 0.07)
    box(bench, m.blue, i * 2, 2.26, -4.52, 1.91, 0.025, 0.42)
  }
  batch(bench)
  const base = pedestal(p, m, m.blue, 0x339aff)
  base.position.y = 0.81
  base.scale.set(0.67, 0.58, 0.67)
  batch(base)
  const arms = [robot(p, m, -1), robot(p, m, 1)]
  const assemble = crest(p, m, 1.63, 2.26)
  disk(p, m.black, 0, 4.42, 0, 0.78, 0.63)
  const lamp = disk(p, m.blue, 0, 4.09, 0, 0.69, 0.052)
  const beam = glow(p, m, 0, 4, 0.25, 0x61baff, 2.84, 0.69, 0.94)
  const inspection = place(p, new T.PointLight(0x47aaff, 11, 7), 0, 3.63, 0.45)
  const machineLight = place(p, new T.PointLight(0x218aff, 12, 6), 0, 1.37, 1.32)
  let stage = 0
  return (c, dt) => {
    stage = T.MathUtils.damp(stage, c.view.beat, 3.9, dt)
    const launch = smooth(stage - 1)
    arms.forEach((a) => a(stage, c.t))
    assemble(0.78 * (1 - smooth(stage)), c.t)
    lamp.material = stage > 1.5 ? m.white : m.blue
    inspection.color.set(0x47aaff).lerp(m.white.color, launch)
    inspection.intensity = 9 + launch * 16
    beam.material.color.copy(inspection.color)
    machineLight.intensity = 5 + 3 * Math.sin(c.t * 1.5) ** 2
  }
}
export function roof(p, m) {
  const logo = crest(p, m, 3.19, 2.14)
  disk(p, m.black, 0, 0.24, 0, 2, 0.48)
  disk(p, m.amber, 0, 0.079, 0, 2.012, 0.029)
  disk(p, m.steel, 0, 0.49, 0, 2.01, 0.052)
  const rail = group(p)
  for (let i = -7; i <= 7; i++) {
    box(rail, m.glass, i * 1.57, 0.565, -3, 1.54, 1.13, 0.046)
    box(rail, m.dark, i * 1.57 + 0.77, 0.565, -3, 0.025, 1.13, 0.046)
  }
  tube(rail, m.steel, [-12, 1.14, -3], [12, 1.14, -3], 0.028)
  batch(rail)
  const light = place(p, new T.PointLight(0xff963d, 31, 8), -2, 2.96, 1.85)
  const glowSun = glow(p, m, -2.53, 2.23, -3.6, 0xff9e4c, 5.54, 3, 0.65)
  return (c) => {
    logo(0, c.t)
    glowSun.material.opacity = c.walk * 0.65
    light.intensity = 42 * c.walk
    logo.root.rotation.y = -0.41 + 0.11 * Math.sin(c.t * 0.38) + 0.42 * c.look
  }
}
