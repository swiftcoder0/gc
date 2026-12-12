import React, { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { group, palette, environment, dispose, place } from './geometry'
import { city } from './city'
import { entrance } from './entrance'
import { cabin } from './cabin'
import { buildRoom } from './rooms'
import { config } from '../config'
import { floors, qualities, smooth } from './journey'

function makeScene(state, c, onFloor) {
  const { gl, camera, scene } = state
  const small = gl.domElement.clientWidth < 800
  const m = palette()
  m.crest = new T.TextureLoader().load(config.brand.logoPath)
  const shared = new Set(Object.values(m))
  scene.environment = environment()
  scene.environmentIntensity = 0.92
  scene.background = new T.Color(0x14202f)
  const cityTick = city(scene, m, small)
  const car = cabin(scene, m)
  const ambient = place(scene, new T.HemisphereLight(0xddeaff, 0xad805a, 1))
  const key = place(scene, new T.DirectionalLight(0xffedd7, 2.12), 4, 7, 5)
  const cool = place(scene, new T.DirectionalLight(0xb0d5ff, 2.6), -5, 4, -6)
  const warm = place(scene, new T.PointLight(0xffae62, 16, 15), 0, 3.7, -3.55)
  const rim = place(scene, new T.PointLight(0x7ecfff, 5, 7), 0, 2, 1.3)
  let active,
    remove,
    update,
    disposed = false,
    dawn = 0
  function switchRoom(id) {
    if (active === id) return
    remove?.()
    active = id
    const root = group(scene)
    const request = new AbortController()
    function load(url, done, optional = false) {
      const signal = request.signal
      fetch(url, { signal })
        .then((res) => {
          if (!res.ok) throw Error('Unavailable model')
          return res.arrayBuffer()
        })
        .then((bytes) => new GLTFLoader().parseAsync(bytes, ''))
        .then((asset) => {
          if (signal.aborted) {
            dispose(asset.scene)
            return
          }
          done(asset)
        })
        .catch(() => {
          if (!signal.aborted && !optional) c.lite()
        })
    }
    remove = () => {
      request.abort()
      dispose(root, shared)
    }
    if (id === -1) update = entrance(root, m, small, load)
    else if (id > 0) {
      root.position.set(12, floors[id].height, -15)
      root.rotation.y = -Math.PI / 2
      update = buildRoom(root, m, id, small, load)
    } else update = null
  }
  const ray = new T.Raycaster(),
    pointer = new T.Vector2()
  function pick(e) {
    if (c.view.phase !== 'still') return
    const r = gl.domElement.getBoundingClientRect()
    pointer.set((2 * (e.clientX - r.x)) / r.width - 1, 1 - (2 * (e.clientY - r.y)) / r.height)
    ray.setFromCamera(pointer, camera)
    if (c.view.page === 0) {
      const hit = ray.intersectObjects(car.buttons)[0]
      if (hit) onFloor.current(hit.object.userData.floor)
    } else if (
      c.view.page === 3 &&
      ray.ray.intersectsSphere(new T.Sphere(new T.Vector3(12, 49.85, -15), 1.73))
    )
      c.react()
  }
  const canvas = gl.domElement
  canvas.addEventListener('click', pick)
  canvas.addEventListener('webglcontextlost', c.lite)
  const aim = (e) => {
    const r = canvas.getBoundingClientRect()
    c.aim = T.MathUtils.clamp((2 * (e.clientX - r.x)) / r.width - 1, -1, 1)
  }
  const center = () => {
    c.aim = 0
  }
  canvas.addEventListener('pointermove', aim)
  canvas.addEventListener('pointerleave', center)
  let frames = 0,
    total = 0,
    warmup = 12
  return {
    dispose() {
      disposed = true
      canvas.removeEventListener('pointermove', aim)
      canvas.removeEventListener('pointerleave', center)
      canvas.removeEventListener('click', pick)
      canvas.removeEventListener('webglcontextlost', c.lite)
      remove?.()
      scene.environment.dispose()
      scene.environment = null
      for (const obj of [...scene.children]) dispose(obj, shared)
      shared.forEach((o) => o.dispose())
    },
    tick(state, dt) {
      if (disposed || document.hidden) return
      const { width: w, height: h } = state.size
      const portrait = w <= h
      if (--warmup < 0) {
        total += dt
        frames++
      }
      if (total >= 2 && frames >= 5) {
        const fps = frames / total
        canvas.dataset.fps = fps.toFixed(1)
        if (fps < (small ? 25 : 44) && state.viewport.dpr > qualities.minimum)
          state.setDpr(Math.max(qualities.minimum, state.viewport.dpr - 0.2))
        total = 0
        frames = 0
      }
      c.tick(Math.min(0.18, dt))
      const { phase, page } = c.view
      const entry = phase === 'enter',
        intro = phase === 'intro'
      const id = entry ? -1 : c.room === 0 ? (page === -1 ? -1 : 0) : c.room
      switchRoom(id)
      c.look = T.MathUtils.damp(c.look, c.aim, 4, dt)
      update?.(c, dt)
      car.update(c)
      dawn = T.MathUtils.damp(dawn, id === 4 ? c.walk : 0, 1.1, dt)
      const offset = portrait ? 0 : Math.min(id === 4 ? 0.216 : 0.176, ((id === 4 ? 0.39 : 0.31) * h) / w)
      let shift = offset,
        up = portrait ? 0.19 : 0
      camera.fov = 44
      camera.rotation.order = 'YXZ'
      if (id === -1) {
        const d = portrait ? Math.max(7.45, (5.74 * h) / w) : 7.03 + Math.max(0, 1.55 - w / h) * 3.7
        const t = entry ? c.progress * 5.3 : 0
        const a = intro ? 1 - c.progress : 0
        const u = smooth((t - 1.29) / 4.01)
        const flight = smooth(a)
        const z = d + flight * 64 - u * (d + 15)
        const y = 1.62 + smooth((a - 0.32) / 0.68) * 42
        camera.position.set(0, y, z)
        camera.rotation.set(
          -(0.036 + 0.052 * smooth((w / h - 1.3) / 0.45)) * (1 - u) - 0.52 * smooth((a - 0.28) / 0.72),
          0,
          0,
        )
        shift *= 1 - Math.max(smooth(t / 1.9), flight)
        up *= 1 - Math.max(smooth(t / 1.9), flight)
        camera.fov = portrait ? 48 + 32 * smooth((t - 3.55) / 1.75) : 44 + 14 * smooth((t - 3.55) / 1.75)
      } else {
        const wlk = c.walk
        const advance = smooth((wlk - 0.17) / 0.83)
        const dest = 7.22
        const zoom = id === 3 ? 0.44 * Math.sin(c.bite * Math.PI) : 0
        const final = 12 - dest + zoom
        camera.position.set(final * advance, c.height + 1.62 + advance * (id === 3 ? 0.57 : 0.28), -15)
        camera.rotation.set(-0.035 * (1 - advance) - 0.041 * advance, (-Math.PI / 2) * c.turn, 0)
        shift *= advance
        up *= advance
        if (portrait)
          camera.fov =
            80 +
            (Math.max(52, (Math.atan(((id === 2 ? 0.49 : 0.34) * h) / w) * 360) / Math.PI) - 80) * advance
      }
      if (id === 0 || (c.walk < 1 && id > 0)) {
        camera.fov += (portrait ? 0 : 14) * (1 - smooth(c.walk))
      }
      camera.setViewOffset(w, h, -w * shift, h * up, w, h)
      camera.updateMatrixWorld()
      warm.visible = rim.visible = id === -1
      ambient.intensity = id === 3 ? 0.39 : 0.62
      scene.environmentIntensity = id === 3 ? 0.45 : 0.66
      key.intensity = id === -1 ? 1.55 : 0.97 + dawn * 0.55
      cool.intensity = id === 3 ? 0.67 : 1.41
      cityTick(c, camera, dt, dawn)
      if (canvas.dataset.level !== String(c.view.level)) canvas.dataset.level = String(c.view.level)
      if (canvas.dataset.height !== c.height.toFixed(2)) canvas.dataset.height = c.height.toFixed(2)
    },
  }
}
function World({ controller, onFloor }) {
  const state = useThree((s) => s.get)
  const world = useRef()
  useEffect(() => {
    const scene = makeScene(state(), controller, onFloor)
    world.current = scene
    return () => {
      scene.dispose()
      world.current = null
    }
  }, [state, controller, onFloor])
  useFrame((s, dt) => world.current?.tick(s, dt))
  return null
}
export default function Renderer({ controller, onFloor }) {
  const handler = useRef(onFloor)
  handler.current = onFloor
  const [hidden, setHidden] = useState(document.hidden)
  useEffect(() => {
    const hide = () => {
      setHidden(document.hidden)
      if (document.hidden) controller.audio.speed(0)
    }
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [controller])
  return (
    <Canvas
      aria-hidden="true"
      frameloop={hidden ? 'never' : 'always'}
      dpr={Math.min(window.devicePixelRatio, innerWidth <= 800 ? qualities.mobile : qualities.desktop)}
      camera={{ fov: 44, near: 0.055, far: 500 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
    >
      <World controller={controller} onFloor={handler} />
    </Canvas>
  )
}
