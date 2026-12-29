import * as THREE from 'three'

export const WHEEL_RADIUS = 0.327

// how far the wheels turn (radians) for each screen scrolled
export const TURN_PER_SCREEN = 10
const DISTANCE_PER_SCREEN = TURN_PER_SCREEN * WHEEL_RADIUS

const STEP = 0.05

// the drive in from behind the wordmark, and how much it turns on the way
export const DRIVE_IN = 6.5
const DRIVE_IN_TURN = 1.1

// road before the first shot, long enough for the marks behind the car
const LEAD = 16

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
export function createDrivePath(shots) {
  const end = (shots.length - 1) * DISTANCE_PER_SCREEN
  const points = []
  let x = 0
  let z = 0
  let heading = DRIVE_IN_TURN

  for (let i = 0; i <= Math.ceil((LEAD + end) / STEP); i++) {
    const distance = i * STEP - LEAD
    points.push({ distance, x, z, heading })

    let turn =
      viewAngle(shots, distance / DISTANCE_PER_SCREEN) -
      viewAngle(shots, (distance + STEP) / DISTANCE_PER_SCREEN)
    if (distance >= -DRIVE_IN && distance < 0) turn = -DRIVE_IN_TURN * (STEP / DRIVE_IN)
    heading += THREE.MathUtils.clamp(turn, -MAX_BEND * STEP, MAX_BEND * STEP)
    x += Math.sin(heading) * STEP
    z += Math.cos(heading) * STEP
  }

  // where the car is on the road at this point of the scroll
  const at = (progress, offset = 0) => {
    const distance = progress * DISTANCE_PER_SCREEN + offset
    const exact = (distance + LEAD) / STEP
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
