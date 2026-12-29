import * as THREE from 'three'
import { createWheelMaterials } from './wheelMaterials'

// wheel centres and size, in the model's own units
const AXLES = { front: 984.5, rear: 4177 }
const HUB_HEIGHT = 393.2
const TYRE_RADIUS = 396

// rubber starts at the edge of the rim and the tread is the outermost part
const RIM_RADIUS = 273
const TREAD_RADIUS = 393
const CAR_MIDDLE = 1191

// the model uses one dull metal for the tyres, rims and front splitter
const TYRES = 'tires'
const BRAKE_DISCS = ['DiscDiffuseMap', 'Charcoal']

// tyres, rims and their outlines. brakes use other materials, so they stay still
const WHEEL_MATERIALS = [
  TYRES,
  'edge_color282828255',
  'edge_color158158158255',
  'edge_color198198198255'
]

// Separate the rubber from the rim, and wrap the tread texture around it
function splitTyre(geometry, axleY) {
  const position = geometry.attributes.position
  const radius = (i) => Math.hypot(position.getY(i) - axleY, position.getZ(i) - HUB_HEIGHT)
  const angle = (i) => Math.atan2(position.getZ(i) - HUB_HEIGHT, position.getY(i) - axleY)
  const across = (i) => Math.abs(position.getX(i) - CAR_MIDDLE)

  const faces = { rubber: [], rim: [] }
  let inner = Infinity
  let outer = 0

  for (let i = 0; i < position.count; i += 3) {
    const face = [i, i + 1, i + 2]
    faces[face.every((v) => radius(v) > RIM_RADIUS) ? 'rubber' : 'rim'].push(...face)

    for (const v of face) {
      if (radius(v) < TREAD_RADIUS) continue
      inner = Math.min(inner, across(v))
      outer = Math.max(outer, across(v))
    }
  }

  const uv = new Float32Array(position.count * 2)
  for (let i = 0; i < position.count; i += 3) {
    const face = [i, i + 1, i + 2]
    const start = angle(i)
    const isOutside = face.reduce((sum, v) => sum + across(v), 0) / 3 > (inner + outer) / 2

    for (const v of face) {
      // keep each face on one side of the seam
      let turn = angle(v) - start
      if (turn > Math.PI) turn -= Math.PI * 2
      if (turn < -Math.PI) turn += Math.PI * 2
      uv[v * 2] = (start + turn) / (Math.PI * 2)

      // a quarter for each sidewall, half for the tread
      const height = (radius(v) - RIM_RADIUS) / (TREAD_RADIUS - RIM_RADIUS)
      const wall = Math.min(Math.max(height, 0), 1) * 0.25
      uv[v * 2 + 1] =
        height >= 1
          ? 0.25 + (0.5 * (across(v) - inner)) / (outer - inner)
          : isOutside ? 1 - wall : wall
    }
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))

  // share the points, but draw only the faces each part needs
  return Object.entries(faces).map(([name, index]) => {
    const part = new THREE.BufferGeometry()
    Object.assign(part.attributes, geometry.attributes)
    part.setIndex(index)
    return [name, part.toNonIndexed()]
  })
}

// The wheels are merged into bigger meshes, so pull them out
// into one group per axle that we can rotate.
export function splitWheels(scene) {
  if (scene.userData.axles) return scene.userData.axles

  const parts = []
  scene.traverse((object) => {
    if (WHEEL_MATERIALS.includes(object.material?.name)) {
      parts.push(object)
    }
    if (BRAKE_DISCS.includes(object.material?.name)) {
      object.material.color.set('#484a4f')
      object.material.metalness = 0.9
      object.material.roughness = 0.45
    }
  })

  const materials = createWheelMaterials()
  const axles = {}
  for (const [name, y] of Object.entries(AXLES)) {
    axles[name] = new THREE.Group()
    axles[name].position.set(0, y, HUB_HEIGHT)
    parts[0].parent.add(axles[name])
  }

  for (const part of parts) {
    const { geometry, material } = part
    const position = geometry.attributes.position
    const index = geometry.index.array
    const step = part.isLineSegments ? 2 : 3
    const split = { front: [], rear: [], body: [] }

    const isOnAxle = (vertex, y) =>
      Math.hypot(position.getY(vertex) - y, position.getZ(vertex) - HUB_HEIGHT) < TYRE_RADIUS

    for (let i = 0; i < index.length; i += step) {
      const face = Array.from(index.slice(i, i + step))
      const axle = Object.keys(AXLES).find((name) =>
        face.every((vertex) => isOnAxle(vertex, AXLES[name]))
      )
      split[axle ?? 'body'].push(...face)
    }

    for (const name of Object.keys(AXLES)) {
      const shared = new THREE.BufferGeometry()
      Object.assign(shared.attributes, geometry.attributes)
      shared.setIndex(split[name])

      // keep only this axle's points, so the car still centres correctly
      const wheel = shared.toNonIndexed()
      const pieces = material.name === TYRES
        ? splitTyre(wheel, AXLES[name]).map(([piece, shape]) => [shape, materials[piece]])
        : [[wheel, material]]

      for (const [shape, look] of pieces) {
        const piece = new part.constructor(shape, look)
        piece.position.set(0, -AXLES[name], -HUB_HEIGHT)
        axles[name].add(piece)
      }
    }

    geometry.setIndex(split.body)

    // what's left is the splitter, so make it black plastic
    if (material.name === TYRES) part.material = materials.plastic
  }

  scene.userData.axles = axles
  return axles
}
