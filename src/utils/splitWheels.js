import * as THREE from 'three'

// wheel centres and size, in the model's own units
const AXLES = { front: 984.5, rear: 4177 }
const HUB_HEIGHT = 393.2
const TYRE_RADIUS = 396

// tyres, rims and their outlines. brakes use other materials, so they stay still
const WHEEL_MATERIALS = [
  'tires',
  'edge_color282828255',
  'edge_color158158158255',
  'edge_color198198198255'
]

// The wheels are merged into bigger meshes, so pull them out
// into one group per axle that we can rotate.
export function splitWheels(scene) {
  if (scene.userData.axles) return scene.userData.axles

  const parts = []
  scene.traverse((object) => {
    if (WHEEL_MATERIALS.includes(object.material?.name)) {
      parts.push(object)
    }
  })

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
      const wheel = new part.constructor(shared.toNonIndexed(), material)
      wheel.position.set(0, -AXLES[name], -HUB_HEIGHT)
      axles[name].add(wheel)
    }

    geometry.setIndex(split.body)
  }

  scene.userData.axles = axles
  return axles
}
