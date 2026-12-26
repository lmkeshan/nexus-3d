import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF, Center, Resize } from '@react-three/drei'
import * as THREE from 'three'
import { splitWheels } from '../utils/splitWheels'

// The model file is thousands of units long, so scale it to a workable size
const CAR_LENGTH = 4.5

// wheel speeds in radians per second
const ROLL_SPEED = 3
const BURNOUT_SPEED = 28

// shots where the rear tyres light up
const BURNOUT_SHOTS = [0, 3, 4, 6]
const BURNOUT_LENGTH = 1.8
const BURNOUT_EVERY = 5

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

function Car({ progressRef, burnoutRef }) {
  const { scene } = useGLTF('/models/car.glb')
  const axles = useMemo(() => splitWheels(scene), [scene])
  const timer = useRef(0)
  const rearSpeed = useRef(ROLL_SPEED)

  useFrame((_, frameDelta) => {
    if (reducedMotion.matches) {
      burnoutRef.current = false
      return
    }

    // avoid a big jump after switching tabs
    const delta = Math.min(frameDelta, 0.1)

    const shot = progressRef.current
    const inShot = BURNOUT_SHOTS.some((number) => Math.abs(shot - number) < 0.4)
    timer.current = inShot ? timer.current + delta : 0

    const burning = inShot && timer.current % BURNOUT_EVERY < BURNOUT_LENGTH
    burnoutRef.current = burning

    rearSpeed.current = THREE.MathUtils.damp(
      rearSpeed.current,
      burning ? BURNOUT_SPEED : ROLL_SPEED,
      burning ? 6 : 2,
      delta
    )

    axles.front.rotateX(ROLL_SPEED * delta)
    axles.rear.rotateX(rearSpeed.current * delta)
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
