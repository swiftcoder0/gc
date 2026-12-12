import { floors, HOME, smooth, clamp, plan, sample } from './journey.js'
import { createAudio } from './audio.js'

// Discrete UI state and continuous motion share one clock, advanced only by the public renderer.
export function controller(initial, intro, lite) {
  const audio = createAudio(),
    listeners = new Set()
  const view = {
    page: initial,
    phase: intro ? 'intro' : 'still',
    lite,
    beat: 0,
    level: Math.max(initial, 0),
    selected: Math.max(1, initial),
  }
  let snapshot = { ...view },
    trip,
    elapsed = 0,
    biteTime = 0
  function publish(patch) {
    Object.assign(view, patch)
    snapshot = { ...view }
    listeners.forEach((fn) => fn())
  }
  const c = {
    audio,
    aim: 0,
    look: 0,
    t: 0,
    height: floors[view.level].height,
    progress: 0,
    walk: initial > 0 ? 1 : 0,
    turn: initial > 0 ? 1 : 0,
    door: initial > 0 ? 1 : 0,
    room: Math.max(0, initial),
    bite: 0,
    view,
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    snapshot: () => snapshot,
    step(beat) {
      publish({ beat })
    },
    select(selected) {
      publish({ selected })
    },
    react() {
      if (!view.eating && !view.lite) {
        biteTime = 0
        publish({ eating: true })
      }
    },
    lite() {
      audio.close()
      view.lite = true
      c.skip()
    },
    jump(page, level = 0) {
      if (page == null) return
      level = page === 0 ? level : Math.max(page, 0)
      c.room = Math.max(page, 0)
      c.height = floors[level].height
      c.turn = c.walk = c.door = page > 0 ? 1 : 0
      c.progress = c.bite = 0
      elapsed = 0
      audio.speed(0)
      publish({ page, level, phase: 'still', beat: 0, eating: false, selected: level === 4 ? 3 : level + 1 })
    },
    skip() {
      c.jump(view.page, view.phase === 'back' || view.phase === 'still' ? view.level : 0)
    },
    go(page) {
      if (
        page === view.page &&
        view.phase !== 'intro' &&
        !(page === 0 && view.level > 0 && view.phase === 'still')
      )
        return
      if (view.phase === 'ride' && !c.turn && page >= 0) {
        elapsed = 0
        trip = plan(c.height, page)
        c.room = page
        return publish({ page })
      }
      if (view.lite || page === HOME || view.phase !== 'still' || (view.page === HOME && page > 0))
        return c.jump(page)
      elapsed = 0
      c.progress = c.bite = 0
      trip = plan(c.height, page)
      const phase =
        view.page === HOME
          ? 'enter'
          : view.page > 0 && page === 0
            ? 'back'
            : view.page === 0
              ? 'ride'
              : 'direct'
      if (phase === 'direct') return c.jump(page)
      if (phase === 'ride') c.room = page
      publish({ phase, page, beat: 0, eating: false })
    },
    tick(dt) {
      c.t += dt
      if (view.eating) {
        biteTime += dt
        c.bite = clamp(biteTime / 1.85)
        if (c.bite >= 1) {
          c.bite = 0
          publish({ eating: false })
        }
      }
      if (view.phase === 'still') return
      elapsed += dt
      if (view.phase === 'intro' || view.phase === 'enter') {
        c.progress = clamp(elapsed / (view.phase === 'intro' ? 3.7 : 5.3))
        if (c.progress === 1) c.skip()
      } else if (view.phase === 'back') {
        c.turn = 1 - smooth((elapsed - 1.62) / 0.88)
        c.walk = 1 - smooth(elapsed / 1.4)
        c.door = 1 - smooth((elapsed - 1.32) / 0.65)
        if (elapsed >= 2.5) c.skip()
      } else {
        const { height, level, velocity, done } = sample(trip, elapsed)
        c.height = height
        audio.speed(velocity)
        if (level !== view.level) publish({ level })
        if (done) {
          if (!trip.chimed) {
            audio.arrive()
            trip.chimed = true
          }
          const at = elapsed - trip.duration
          if (view.page === 0) return c.skip()
          c.turn = smooth(at / 0.88)
          c.door = smooth((at - 0.66) / 0.8)
          c.walk = smooth((at - 0.96) / 1.9)
          if (at >= 2.86) c.skip()
        }
      }
    },
  }
  return c
}
