import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF, Center, Resize } from '@react-three/drei'
import * as THREE from 'three'
import { splitWheels } from '../utils/splitWheels'

// The model file is thousands of units long, so scale it to a workable size
const CAR_LENGTH = 4.5
const WHEEL_RADIUS = 0.327

// how far the wheels turn (radians) for each screen scrolled
const TURN_PER_SCREEN = 10
const MAX_SPEED = 30

// scroll faster than this (screens per second) for a burnout
const BURNOUT_SCROLL = 0.9
const BURNOUT_BOOST = 2.5

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

function Car({ progressRef, burnoutRef, travelRef }) {
  const { scene } = useGLTF('/models/car.glb')
  const axles = useMemo(() => splitWheels(scene), [scene])
  const lastProgress = useRef(0)

  useFrame((_, delta) => {
    if (delta === 0) return

    // positive when scrolling down, negative when scrolling up
    const scrollSpeed = (progressRef.current - lastProgress.current) / delta
    lastProgress.current = progressRef.current

    const burning = scrollSpeed > BURNOUT_SCROLL && !reducedMotion.matches
    burnoutRef.current = burning

    const speed = scrollSpeed * TURN_PER_SCREEN
    const rearSpeed = burning ? speed * BURNOUT_BOOST : speed
    const limit = (value) => THREE.MathUtils.clamp(value, -MAX_SPEED, MAX_SPEED)

    // how far the car would have rolled
    travelRef.current += limit(speed) * delta * WHEEL_RADIUS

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
