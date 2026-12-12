import * as T from 'three'
import { group, mesh, box, glow, batch, disk, tube, basic, place } from './geometry'
import { floors } from './journey'

export function cabin(root, m) {
  const lift = group(root, 0, 0, -15)
  const shaft = group(root, 0, 0, -15)
  for (let y = -4; y <= 78; y += 4) {
    for (const s of [-1, 1]) box(shaft, m.dark, s * 2.65, y, 0, 0.32, 0.19, 5.28)
    box(shaft, m.black, 0, y, -2.72, 5.64, 0.19, 0.43)
    box(shaft, m.white, 0, y + 0.07, -2.48, 5.64, 0.016, 0.022)
  }
  for (const s of [-1, 1])
    for (const x of [-1, 1]) {
      box(shaft, m.steel, x * 2.54, 37, s * 2.65, 0.22, 82, 0.22)
      box(lift, m.dark, x * 2.12, 1.72, s * 2.12, 0.19, 3.44, 0.19)
      box(lift, m.steel, x * 2.04, 1.72, s * 2.04, 0.055, 3.44, 0.055)
      box(lift, m.red, x * 2, 1.72, s * 2, 0.017, 3.4, 0.017)
    }
  for (const y of [0, 3.43]) {
    box(lift, m.black, 0, y, 0, 4.42, 0.085, 4.42)
    box(lift, m.white, 0, y ? 3.36 : 0.062, -1.98, 4.02, 0.021, 0.043)
    for (const side of [-1, 1]) box(lift, m.white, side * 1.99, y ? 3.36 : 0.062, 0, 0.03, 0.02, 4)
  }
  for (const x of [-1, 0, 1]) {
    box(lift, m.steel, x * 1.14, 1.71, -2.13, 0.04, 3.4, 0.06)
    box(lift, m.glass, x * 1.36, 1.71, -2.14, 1.35, 3.4, 0.024)
  }
  box(lift, m.glass, -2.1, 1.7, 0, 0.024, 3.4, 4.2)
  tube(lift, m.silver, [-2, 1.01, -1.88], [2, 1.01, -1.88], 0.038)
  tube(lift, m.silver, [-1.98, 1.01, -1.88], [-1.98, 1.01, 2], 0.038)
  const rear = box(lift, m.black, 0, 1.7, 2.13, 4.24, 3.4, 0.08)
  rear.userData.live = true
  const lining = box(lift, m.steel, 0, 1.73, 2.075, 3.9, 3.46, 0.04)
  lining.userData.live = true
  for (const s of [-1, 1]) box(lift, m.dark, 2.14, 1.7, s * 1.76, 0.16, 3.4, 0.82)
  const doors = [-1, 1].map((s) => {
    const door = box(lift, m.steel, 2.22, 1.7, s * 0.675, 0.1, 3.4, 1.35)
    door.userData.live = true
    return door
  })
  const panel = group(lift, 1.14, 1.59, -1.73)
  box(panel, m.steel, 0, 0, 0, 0.55, 7.6, 0.1)
  for (const s of [-1, 1]) box(panel, m.black, s * 0.274, 0, 0, 0.026, 7.6, 0.14)
  const buttons = floors.map((f) => {
    const y = (f.id - 2) * 0.374
    const rim = disk(panel, m.dark, 0, y, 0.066, 0.156, 0.045)
    rim.rotation.x = Math.PI / 2
    const btn = disk(panel, m.silver, 0, y, 0.094, 0.133, 0.035)
    btn.rotation.x = Math.PI / 2
    btn.userData.floor = f.id
    const flare = glow(panel, m, 0, y, 0.092, 0xff1610, 0.69, 0.69, 0.92)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const ctx = canvas.getContext('2d')
    ctx.font = 'bold 54px Arial'
    ctx.textAlign = 'center'
    ctx.fillText(f.number, 64, 83)
    const label = mesh(
      panel,
      new T.PlaneGeometry(0.21, 0.21),
      basic(0x08090a, { map: new T.CanvasTexture(canvas), transparent: true }),
      0,
      y,
      0.114,
    )
    return { btn, flare, rim, label }
  })
  batch(lift)
  batch(shaft)
  const light = place(lift, new T.PointLight(0xffefe3, 3.4, 6), 0.4, 3.19, -0.83)
  return {
    buttons: buttons.map((item) => item.btn),
    lift,
    shaft,
    update(c) {
      const entering = c.view.phase === 'enter'
      lift.position.y = c.height
      rear.visible = lining.visible = !entering
      lift.visible = shaft.visible = c.view.page >= 0 && c.walk < 0.85
      const aspect = window.innerWidth / window.innerHeight
      const narrow = aspect <= 1
      panel.rotation.y = narrow ? -0.22 : -0.49
      panel.scale.setScalar(narrow ? 0.52 : 0.72)
      panel.position.set(narrow ? aspect * 0.83 : Math.min(1.14, aspect * 0.65), narrow ? 2.05 : 1.59, -1.73)
      panel.visible = !entering || c.progress > 0.8
      light.intensity = entering ? 2 : 4
      doors.forEach((d, i) => (d.position.z = (i ? 1 : -1) * (0.675 + 1.38 * c.door)))
      buttons.forEach(({ rim, flare }, i) => {
        const active = c.view.level === i
        rim.material = active ? m.red : m.black
        flare.visible = active
      })
    },
  }
}
