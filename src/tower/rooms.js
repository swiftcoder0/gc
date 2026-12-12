import { marble, box, batch, group, glow } from './geometry'
import { foundry, laboratory, roof } from './atelier'
import { vault } from './vault'
export function buildRoom(p, m, id, small, load) {
  marble(p, m, 25, id === 4 ? 14 : 27, id === 4 ? 4 : -3, small)
  const walls = group(p)
  if (id !== 4) {
    box(walls, m.black, 0, 6, -5, 22, 0.21, 27)
    for (let i = 0; i < 10; i++) {
      const x = i * 2 - 9
      box(walls, m.dark, x, 3, -7, 0.12, 6, 0.12)
      box(walls, m.black, x, 3, -7.01, 2, 0.075, 0.09)
      if (i % 2) {
        box(walls, m.white, x, 5.87, -3, 0.05, 0.026, 14)
        glow(p, m, x, 5.74, -2, 0xfff3d2, 0.6, 0.55, 0.6)
      }
    }
  }
  batch(walls)
  return [null, foundry, laboratory, vault, roof][id](p, m, load)
}
