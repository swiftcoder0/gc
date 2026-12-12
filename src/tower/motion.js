// Optional helpers for Three.js. Create once per cloned scene, update with elapsed seconds.
// The GLBs use Y up and face +Z. Keep the parent free for positioning and scale.
const clamp = (n) => Math.min(1, Math.max(0, n))
const ease = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n))
function node(root, name) {
  const value = root.getObjectByName(name)
  if (!value) throw new Error('Missing GLB node ' + name)
  return value
}
export function portalMotion(root) {
  const rings = [1, 2, 3].map((i) => node(root, 'Ring_' + i))
  // opening is a normalized progress. Hold at 1 until the camera clears the gate.
  return function update(seconds, opening = 0, reduced = false) {
    const tilt = reduced ? 0 : 1 - ease(opening)
    rings.forEach((ring, i) => {
      const t = reduced ? 0 : seconds
      ring.rotation.set(
        tilt * [0.06, 0.32, 1.03][i] * (0.88 + 0.18 * Math.cos(0.58 * t + i)),
        tilt * [0.43, -0.72, 0.6][i] * (0.82 + 0.28 * Math.sin(0.53 * t + i)),
        [0.095, -0.16, 0.25][i] * t,
      )
    })
  }
}
export function birdMotion(root) {
  const bird = node(root, 'Bird')
  const wing = node(root, 'ForkWing')
  const fork = node(root, 'Fork')
  const lower = node(root, 'LowerBeak')
  const jaw = lower.position.y,
    rest = fork.rotation.z
  const bite = node(root, 'Bite')
  const eyes = ['Eye_L', 'Eye_R'].map((name) => node(root, name))
  const bubbles = [1, 2, 3].map((i) => node(root, 'Float_' + i))
  const heights = bubbles.map((o) => o.position.y)
  const base = bird.position.y,
    wingRest = wing.rotation.z,
    biteRest = bite.scale.clone()
  const eyeRest = eyes.map((e) => e.scale.y)
  // reaction is 0 at rest. Tween linearly from 0 to 1 in 1.85 seconds on activation.
  return function update(t, reaction = 0, reduced = false) {
    if (reduced) {
      t = 0
      reaction = 0
    }
    const reach = ease(reaction / 0.44) * (1 - ease((reaction - 0.58) / 0.38))
    const blink = reduced ? 0 : Math.max(0, 1 - Math.abs((t % 4.3) - 3.5) / 0.11)
    bird.position.y = base + 0.012 * Math.sin(2.1 * t)
    bird.rotation.y = 0.06 * Math.sin(0.9 * t) * (1 - reach) - 0.11 * reach
    bird.scale.y = 1 + 0.008 * Math.sin(t * 2.1)
    wing.rotation.z = wingRest + 0.5 * reach
    wing.position.x = 1.04 - 0.465 * reach
    wing.position.z = 0.76 + 0.29 * reach + 0.09 * Math.sin(reach * Math.PI)
    fork.rotation.z = rest + 0.27 * reach
    lower.position.y = jaw - 0.065 * ease((reaction - 0.25) / 0.16) * (1 - ease((reaction - 0.48) / 0.09))
    bite.scale
      .copy(biteRest)
      .multiplyScalar(1 - 0.999 * ease((reaction - 0.42) / 0.1) * (1 - ease((reaction - 0.84) / 0.15)))
    eyes.forEach((e, i) => {
      e.scale.y = eyeRest[i] * (1 - 0.93 * blink)
      e.rotation.y = 0.19 * reach
    })
    bubbles.forEach((o, i) => {
      o.position.y = heights[i] + (reduced ? 0 : 0.065 * Math.sin(1.5 * t + i * 2))
    })
  }
}
