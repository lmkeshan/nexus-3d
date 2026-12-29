import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { lightLamps } from '../utils/lightLamps'

// milliseconds the flash stays on, then fades
const HOLD = 320
const FADE = 280

// two lamps on each side
const LAMPS = [
  [-0.675, -0.04, 2.1],
  [-0.52, -0.026, 2.1],
  [0.52, -0.026, 2.1],
  [0.675, -0.04, 2.1]
]
const GLOW_SIZE = 0.8

// soft round glow, bright in the middle
function createGlow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const context = canvas.getContext('2d')
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)')
  gradient.addColorStop(0.15, 'rgba(255, 248, 228, 0.75)')
  gradient.addColorStop(0.4, 'rgba(255, 236, 190, 0.2)')
  gradient.addColorStop(1, 'rgba(255, 230, 170, 0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 128, 128)

  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return new THREE.SpriteMaterial({ map, depthTest: false, depthWrite: false })
}

// Flashes the headlights when the horn sounds
function Headlights({ honkedAtRef }) {
  const { scene } = useGLTF('/models/car.glb')
  const groupRef = useRef()
  const glow = useMemo(() => createGlow(), [])

  useFrame(({ camera }) => {
    const since = performance.now() - honkedAtRef.current
    const brightness = 1 - THREE.MathUtils.smoothstep(since, HOLD, HOLD + FADE)

    lightLamps(scene, brightness)

    // the glow only shows from the front
    const { x, y, z } = camera.position
    const facing = THREE.MathUtils.smoothstep(z / Math.hypot(x, y, z), -0.1, 0.6)
    groupRef.current.visible = brightness * facing > 0
    groupRef.current.children[0].material.opacity = brightness * facing
  })

  return (
    <group ref={groupRef}>
      {LAMPS.map((position) => (
        <sprite key={position[0]} position={position} scale={GLOW_SIZE} material={glow} renderOrder={1} />
      ))}
    </group>
  )
}

export default Headlights
