export const floors = [
  ['Lobby', 0, 'lobby'],
  ['Our Story', 12, 'story'],
  ['The Engine', 28, 'engine'],
  ['Chatty Bird', 48, 'projects'],
  ['Vision', 72, 'vision'],
].map(([name, height, slug], id) => ({ name, height, slug, id, number: '0' + id }))
export const project = { label: 'Project 001', title: floors[3].name, status: 'In development' }
export const story = [
  'Where’s your team?',
  'Investors kept asking me that. Without a team, I kept hearing no.',
  'By second year, students can already help build products as interns. Why is it so hard to find a team for our own ideas?',
  'We started Gotham Collage to make that first team easier to find. Today, there are seven of us.',
]
export const steps = [
  ['Connect', 'Find people whose skills complement yours.'],
  ['Build', 'Work together on a real product.'],
  ['Launch', 'Take a promising project toward launch.'],
]
export const HOME = -1
export function parseRoute(hash) {
  const key = hash.toLowerCase().replace(/^#\/?/, '')
  if (['admin', 'member', 'login', 'signin'].includes(key)) return null
  if (key === 'about') return 1
  if (key === 'studio' || key === 'elevator') return 0
  if (key === 'chatty-bird') return 3
  return floors.findIndex((f) => [f.slug, f.number, 'floor-' + f.number, String(f.id)].includes(key))
}
export function plan(start, dest) {
  const end = floors[dest].height
  const distance = Math.abs(start - end)
  return {
    start,
    end,
    direction: Math.sign(end - start),
    duration: distance ? 1.35 + Math.sqrt(distance) * 0.34 : 0,
  }
}
export const clamp = (x) => Math.min(1, Math.max(0, x))
export const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x))
export function sample(trip, elapsed) {
  const t = trip.duration ? clamp(elapsed / trip.duration) : 1
  const delta = trip.end - trip.start
  const height = trip.start + delta * (t * t * t * (10 + t * (-15 + 6 * t)))
  const velocity = (delta * 30 * t * t * (t - 1) ** 2) / (trip.duration || 1)
  const passed =
    trip.direction < 0
      ? floors.find((f) => f.height >= height - 0.0001)
      : floors.findLast((f) => f.height <= height + 0.0001)
  return { height, velocity, level: passed.id, done: t === 1 }
}
export const qualities = { desktop: 1.45, mobile: 1.1, minimum: 0.7 }
export function initialMode({ reduced, webgl, lite }) {
  return reduced || !webgl || lite ? 'lite' : '3d'
}
export function read(key, storage = 'sessionStorage') {
  try {
    return window[storage].getItem('tower-' + key) === 'yes'
  } catch {
    return false
  }
}
export function save(key, value, storage = 'sessionStorage') {
  try {
    window[storage].setItem('tower-' + key, value ? 'yes' : 'no')
  } catch {
    /* private browsing */
  }
}
