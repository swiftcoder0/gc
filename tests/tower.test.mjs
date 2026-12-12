import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { controller } from '../src/tower/controller.js'
import { floors, initialMode, parseRoute, plan, sample } from '../src/tower/journey.js'
import { birdMotion, portalMotion } from '../src/tower/motion.js'

test('Public aliases and account routes stay separate', () => {
  for (const f of floors) {
    for (const hash of [f.slug, f.number, 'floor-' + f.number, String(f.id)])
      assert.equal(parseRoute('#' + hash), f.id)
  }
  assert.deepEqual(
    ['', '#Home', '#studio', '#about', '#Projects', '#chatty-bird'].map(parseRoute),
    [-1, -1, 0, 1, 3, 3],
  )
  for (const k of ['member', 'login', 'signin', 'admin']) assert.equal(parseRoute('#' + k), null)
})

test('Altitude, braking and indicators follow the cabin in both directions', () => {
  for (const [start, end, expected] of [
    [0, 3, [0, 1, 2, 3]],
    [4, 1, [4, 3, 2, 1]],
    [2, 2, [2]],
  ]) {
    const trip = plan(floors[start].height, end)
    const levels = new Set()
    let previous = trip.start
    for (let i = 0; i <= 200; i++) {
      const s = sample(trip, (trip.duration * i) / 200)
      levels.add(s.level)
      assert.ok(trip.direction * (s.height - previous) >= -1e-7)
      assert.ok(trip.direction * s.velocity >= 0)
      if (!i || i === 200) assert.ok(Math.abs(s.velocity) < 1e-6)
      previous = s.height
    }
    assert.deepEqual([...levels], expected)
    assert.ok(Math.abs(previous - trip.end) < 1e-6)
  }
  assert.ok(plan(0, 1).duration < plan(0, 4).duration)
})

test('Repeat, retarget, door interlock, same floor and skip', () => {
  const c = controller(0, false, false)
  c.go(3)
  c.tick(1)
  const altitude = c.height
  c.go(3)
  c.go(4)
  assert.equal(c.height, altitude)
  for (let i = 0; i < 500 && c.view.phase !== 'still'; i++) {
    c.tick(0.025)
    if (c.door > 0) assert.equal(c.height, 72)
    if (c.walk > 0.18) assert.equal(c.door, 1)
  }
  assert.equal(c.view.phase, 'still')
  c.go(0)
  c.tick(3)
  assert.equal(c.view.level, 4)
  c.go(4)
  c.tick(0.9)
  assert.equal(c.height, 72)
  c.skip()
  c.go(0)
  c.skip()
  c.go(1)
  c.tick(1)
  assert.ok(c.height < 72 && c.height > 12)
  c.skip()
  assert.equal(c.height, 12)
  c.go(0)
  c.skip()
  c.go(0)
  c.tick(5)
  assert.equal(c.height, 0)
})

test('Fallback can interrupt an intro, entry or ride without further frames', () => {
  assert.equal(initialMode({ webgl: true }), '3d')
  for (const params of [{ webgl: true, reduced: true }, { webgl: true, lite: true }, { webgl: false }])
    assert.equal(initialMode(params), 'lite')
  for (const start of [-1, 0]) {
    const c = controller(start, start < 0, false)
    let changes = 0
    const stop = c.subscribe(() => changes++)
    if (start < 0) c.skip()
    c.go(start + 1)
    c.tick(0.7)
    c.lite()
    assert.equal(c.view.phase, 'still')
    assert.equal(c.view.page, start + 1)
    stop()
    const last = changes
    c.go(3)
    assert.equal(c.view.phase, 'still')
    assert.equal(c.height, 48)
    assert.equal(changes, last)
  }
})

test('Both formal hosts include textures, a skeleton, idle motion and eyelid targets', async () => {
  for (const name of ['HostMale', 'HostFemale']) {
    const data = await readFile('public/assets/tower/' + name + '.glb')
    const asset = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)))
    assert.ok(asset.images.length && asset.images.every((image) => image.bufferView !== undefined))
    assert.equal(asset.animations[0].name, 'Idle')
    const bones = asset.skins[0].joints.map((index) => asset.nodes[index].name)
    for (const joint of ['LeftEye', 'RightEye', 'Neck', 'Spine2', 'Head']) {
      assert.ok(bones.includes('mixamorig:' + joint))
    }
    assert.ok(asset.nodes.some((n) => n.name === 'Outfit_formal' && n.skin === 0))
    const body = asset.nodes.find((n) => n.name === 'Body')
    for (const side of ['Left', 'Right']) {
      assert.ok(asset.meshes[body.mesh].extras.targetNames.includes('eyeBlink' + side))
    }
  }
})

async function load(name) {
  const bytes = await readFile('public/assets/tower/' + name + '.glb')
  const source = await readFile('Gotham-Tower/models/' + name + '.glb').catch(() => null)
  if (source) assert.ok(bytes.equals(source))
  const gltf = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
    '',
  )
  return gltf.scene.clone(true)
}
test('Supplied rings rotate and align around a clear axis', async () => {
  const root = await load('Portal')
  const move = portalMotion(root)
  move(3, 0)
  assert.ok(root.getObjectByName('Ring_3').rotation.x > 0.55)
  move(6, 1)
  for (let i = 1; i <= 3; i++) {
    const ring = root.getObjectByName('Ring_' + i)
    assert.ok(!ring.rotation.x && !ring.rotation.y && ring.rotation.z)
  }
})

test('Supplied fork moves to the beak, blinks and returns without drift', async () => {
  const root = await load('ChattyBird')
  const move = birdMotion(root)
  const pos = (name) => root.getObjectByName(name).getWorldPosition(new Vector3())
  const eye = root.getObjectByName('Eye_R')
  move(0, 0)
  const rest = pos('Bite'),
    open = eye.scale.y
  move(3.5, 0)
  assert.ok(eye.scale.y < 0.1 * open)
  for (let i = 0; i < 4; i++) {
    move(0, 0.44)
    const food = pos('Bite')
    assert.ok(Math.abs(food.x - pos('LowerBeak').x) < 0.05)
    assert.ok(food.y > pos('LowerBeak').y && food.y < pos('UpperBeak').y)
    assert.ok(food.distanceTo(pos('Eye_R')) > 0.48)
    move(0, 1)
    assert.ok(rest.distanceTo(pos('Bite')) < 0.00001)
  }
})
