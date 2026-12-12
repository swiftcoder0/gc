import * as T from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { contact, group, mesh, basic } from './geometry'
import { smooth } from './journey'

const rig = {
  neck: 'mixamorigNeck',
  spine: 'mixamorigSpine2',
  head: 'mixamorigHead',
  eyes: ['mixamorigLeftEye', 'mixamorigRightEye'],
  lids: ['eyeBlinkLeft', 'eyeBlinkRight'],
}
const axis = new T.Vector3(),
  inverse = new T.Quaternion(),
  delta = new T.Quaternion()
function rotateWorld(bone, x, y, z, radians) {
  bone.parent.getWorldQuaternion(inverse).invert()
  axis.set(x, y, z).applyQuaternion(inverse)
  bone.quaternion.premultiply(delta.setFromAxisAngle(axis, radians))
}

export function hostScene(parent, m, gltf, index) {
  const root = clone(gltf.scene),
    side = index ? 1 : -1
  const base = group(parent, side * 1.48, 0, 2.67)
  base.add(root)
  const bone = (name) => root.getObjectByName(name)
  const spine = bone(rig.spine),
    neck = bone(rig.neck),
    head = bone(rig.head),
    body = bone('Body')
  const eyes = rig.eyes.map(bone)
  if (!spine || !neck || !head || !body || !bone('Outfit_formal') || !gltf.animations[0])
    throw Error('Incomplete host')
  const mixer = new T.AnimationMixer(root)
  mixer.clipAction(gltf.animations[0]).play()
  mixer.setTime(0.5)
  const bounds = new T.Box3().setFromObject(root, true)
  const scale = (index ? 1.73 : 1.85) / (bounds.max.y - bounds.min.y)
  base.scale.setScalar(scale)
  root.position.y = -bounds.min.y
  base.rotation.y = -side * 0.34
  for (const part of [body, bone('Skin_formal')]) if (part) part.material.color.set(0xc6aa9b)
  const pin = mesh(
    base,
    new T.PlaneGeometry(0.044, 0.044),
    basic(0xffffff, { map: m.crest, transparent: true, depthWrite: false }),
    0.113 / scale,
    (index ? 1.36 : 1.45) / scale,
    0.155 / scale,
  )
  pin.scale.setScalar(1 / scale)
  spine.attach(pin)
  const suit = bone('Outfit_formal').material
  suit.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      '#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.21,.7,.09))),.86)*vec3(.62,.68,.78);',
    )
  }
  for (const part of [body, bone('Outfit_formal'), bone('Hair'), bone('Skin_formal')]) {
    if (!part) continue
    const material = part.material
    const prepare = material.onBeforeCompile.bind(material)
    material.onBeforeCompile = (shader) => {
      prepare(shader)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float rimLight=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.4);
        outgoingLight+=vec3(.54,.28,.105)*rimLight*(.6+.4*normal.y);
        #include <opaque_fragment>
      `,
      )
    }
    material.customProgramCacheKey = () => part.name
  }
  const shade = contact(parent, m, side * 1.48, 0.009, 2.67, 1.7, 1.1)
  function morph(key, value) {
    const i = body.morphTargetDictionary?.[key]
    if (i !== undefined) body.morphTargetInfluences[i] = value
  }
  for (const s of ['Left', 'Right']) morph('mouthSmile' + s, 0.55)
  const bones = [neck, spine, head, ...eyes].filter(Boolean)
  const rest = bones.map((b) => b.quaternion.clone())
  return (time, entry) => {
    const aspect = innerWidth / innerHeight
    const close = smooth((aspect - 1.3) / 0.45)
    base.position.x = shade.position.x = side * (1.48 - 0.25 * close)
    base.position.z = shade.position.z = 2.67 + 0.73 * close
    const t = time + index * 1.87,
      delay = entry - index * 0.15
    const bow = smooth(delay / 0.53) * (1 - smooth((delay - 0.74) / 0.68))
    // Restore local transforms before layering a world-space nod over captured posture.
    bones.forEach((b, i) => b.quaternion.copy(rest[i]))
    mixer.setTime(0.9 + 0.65 * Math.sin(0.49 * t))
    bones.forEach((b, i) => rest[i].copy(b.quaternion))
    rotateWorld(spine, 1, 0, 0, 0.07 * bow + Math.sin(t * 1.8) * 0.006)
    rotateWorld(spine, 0, 0, 1, 0.009 * Math.sin(t * 0.84))
    rotateWorld(neck, 1, 0, 0, 0.24 * bow)
    rotateWorld(head, 0, 1, 0, 0.026 * Math.sin(t * 0.79))
    for (const eye of eyes) if (eye) rotateWorld(eye, 0, 1, 0, 0.045 * Math.sin(t * 0.94))
    const blink = Math.max(0, 1 - Math.abs((t % 4.18) - 2.5) / 0.13)
    rig.lids.forEach((k) => morph(k, Math.max(bow * 0.38, blink)))
  }
}
