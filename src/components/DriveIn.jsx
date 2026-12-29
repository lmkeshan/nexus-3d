import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { DRIVE_IN } from '../utils/drivePath'

const DELAY = 0.5
const DURATION = 2.8

// start a little lower so the letters cover the roof
const START_DROP = 1.3

// the car steers around its rear axle
const REAR_AXLE_Z = -1.2

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

// Drives the car out from behind the wordmark once the page is showing.
// driveInRef is how far it still has to go, as a negative distance.
function DriveIn({ path, started, driveInRef, children }) {
  const groupRef = useRef()
  const time = useRef(0)

  useFrame((_, delta) => {
    if (started) time.current += Math.min(delta, 0.1)

    const t = Math.min(Math.max(time.current - DELAY, 0) / DURATION, 1)
    const left = reducedMotion.matches ? 0 : 1 - THREE.MathUtils.smoothstep(t, 0, 1)
    driveInRef.current = -DRIVE_IN * left

    const now = path.at(0, driveInRef.current)
    const end = path.at(0)
    groupRef.current.position.set(now.x - end.x, -START_DROP * left, now.z - end.z + REAR_AXLE_Z)
    groupRef.current.rotation.y = now.heading - end.heading
  })

  return (
    <group ref={groupRef}>
      <group position-z={-REAR_AXLE_Z}>{children}</group>
    </group>
  )
}

export default DriveIn
