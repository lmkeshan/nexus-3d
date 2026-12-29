import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF, Center, Resize } from '@react-three/drei'
import * as THREE from 'three'
import { ENTRY_DISTANCE, TURN_PER_SCREEN, WHEEL_RADIUS } from '../utils/drivePath'
import { splitWheels } from '../utils/splitWheels'

// The model file is thousands of units long, so scale it to a workable size
const CAR_LENGTH = 4.5
const MAX_SPEED = 30

// scroll faster than this (screens per second) for a burnout
const BURNOUT_SCROLL = 0.9
const BURNOUT_BOOST = 2.5

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

function Car({ progressRef, burnoutRef, entryRef }) {
  const { scene } = useGLTF('/models/car.glb')
  const axles = useMemo(() => splitWheels(scene), [scene])
  const lastProgress = useRef(0)
  const lastEntry = useRef(1)

  useFrame((_, delta) => {
    if (delta === 0) return

    // positive when scrolling down, negative when scrolling up
    const scrollSpeed = (progressRef.current - lastProgress.current) / delta
    lastProgress.current = progressRef.current

    const burning = scrollSpeed > BURNOUT_SCROLL && !reducedMotion.matches
    burnoutRef.current = burning

    // rolling in from the right
    const entrySpeed = ((lastEntry.current - entryRef.current) / delta) * ENTRY_DISTANCE
    lastEntry.current = entryRef.current

    const speed = scrollSpeed * TURN_PER_SCREEN + entrySpeed / WHEEL_RADIUS
    const rearSpeed = burning ? speed * BURNOUT_BOOST : speed
    const limit = (value) => THREE.MathUtils.clamp(value, -MAX_SPEED, MAX_SPEED)

    axles.front.rotateX(limit(speed) * delta)
    axles.rear.rotateX(limit(rearSpeed) * delta)
  })

  return (
    <Center>
      <Resize scale={CAR_LENGTH}>
        <primitive object={scene} />
      </Resize>
    </Center>
  )
}

export default Car
