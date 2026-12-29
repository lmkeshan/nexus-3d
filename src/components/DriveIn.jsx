import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { DRIVE_IN } from '../utils/drivePath'

const DELAY = 0.3
const DURATION = 2.8

// the car steers around its rear axle
const REAR_AXLE_Z = -1.2

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

// Drives the car in from the right once the page is showing.
// driveInRef is how far it still has to go, as a negative distance.
function DriveIn({ path, started, driveInRef, children }) {
  const groupRef = useRef()
  const time = useRef(0)

  useFrame((_, delta) => {
    if (started) time.current += Math.min(delta, 0.1)

    const t = Math.min(Math.max(time.current - DELAY, 0) / DURATION, 1)
    // fast at first, then braking to a stop
    driveInRef.current = reducedMotion.matches ? 0 : -DRIVE_IN * (1 - t) ** 2.5

    const now = path.at(0, driveInRef.current)
    const end = path.at(0)
    groupRef.current.position.set(now.x - end.x, 0, now.z - end.z + REAR_AXLE_Z)
    groupRef.current.rotation.y = now.heading - end.heading
  })

  return (
    <group ref={groupRef}>
      <group position-z={-REAR_AXLE_Z}>{children}</group>
    </group>
  )
}

export default DriveIn
