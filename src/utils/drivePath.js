import * as THREE from 'three'

const WHEEL_RADIUS = 0.327

// how far the wheels turn (radians) for each screen scrolled
export const TURN_PER_SCREEN = 10
const DISTANCE_PER_SCREEN = TURN_PER_SCREEN * WHEEL_RADIUS

const STEP = 0.05

// sharpest turn allowed, in radians per unit driven
const MAX_BEND = 0.4

// Angle the camera sees the car from
function viewAngle(shots, progress) {
  const p = THREE.MathUtils.clamp(progress, 0, shots.length - 1)
  const index = Math.min(Math.floor(p), shots.length - 2)
  const blend = THREE.MathUtils.smoothstep(p - index, 0, 1)
  const from = shots[index]
  const to = shots[index + 1]

  const x = THREE.MathUtils.lerp(from.position.x - from.target.x, to.position.x - to.target.x, blend)
  const z = THREE.MathUtils.lerp(from.position.z - from.target.z, to.position.z - to.target.z, blend)
  return Math.atan2(x, z)
}

// The road the car would drive if it turned instead of the camera.
// lead is the straight bit before the first shot.
export function createDrivePath(shots, lead) {
  const end = (shots.length - 1) * DISTANCE_PER_SCREEN
  const points = []
  let x = 0
  let z = 0
  let heading = 0

  for (let i = 0; i <= Math.ceil((lead + end) / STEP); i++) {
    const distance = i * STEP - lead
    points.push({ distance, x, z, heading })

    const turn =
      viewAngle(shots, distance / DISTANCE_PER_SCREEN) -
      viewAngle(shots, (distance + STEP) / DISTANCE_PER_SCREEN)
    heading += THREE.MathUtils.clamp(turn, -MAX_BEND * STEP, MAX_BEND * STEP)
    x += Math.sin(heading) * STEP
    z += Math.cos(heading) * STEP
  }

  // where the car is on the road at this point of the scroll
  const at = (progress) => {
    const distance = progress * DISTANCE_PER_SCREEN
    const exact = (distance + lead) / STEP
    const index = THREE.MathUtils.clamp(Math.floor(exact), 0, points.length - 2)
    const a = points[index]
    const b = points[index + 1]
    const blend = exact - index

    return {
      distance,
      x: THREE.MathUtils.lerp(a.x, b.x, blend),
      z: THREE.MathUtils.lerp(a.z, b.z, blend),
      heading: THREE.MathUtils.lerp(a.heading, b.heading, blend)
    }
  }

  return { points, at }
}
