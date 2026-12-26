
import { Canvas, useFrame } from '@react-three/fiber'
import { Suspense } from 'react'
import { useGLTF, Center, Environment, Resize } from '@react-three/drei'
import * as THREE from 'three'
import './App.css'

// The model file is thousands of units long, so scale it to a workable size
const CAR_LENGTH = 4.5

// Direction the camera looks from, and how far away it sits
const CAMERA_DIRECTION = new THREE.Vector3(5, 3, 5).normalize()
const CAMERA_DISTANCE = 11.5

function Car() {
  const { scene } = useGLTF('/models/car.glb')

  return (
    <Center>
      <Resize scale={CAR_LENGTH}>
        <primitive object={scene} />
      </Resize>
    </Center>
  )
}

// Smooth camera movement following the mouse

function MouseTracking() {
  useFrame(({ camera, pointer, size }, delta) => {
    // Move back on portrait screens so the whole car stays in view
    const aspect = size.width / size.height
    const distance = CAMERA_DISTANCE / Math.min(aspect, 1)

    // Convert the resting camera position into spherical coordinates
    const spherical = new THREE.Spherical()
      .setFromVector3(CAMERA_DIRECTION)
    spherical.radius = distance

    // Small rotation based on mouse position
    spherical.theta -= pointer.x * 0.15
    spherical.phi += pointer.y * 0.08

    // Prevent extreme camera angles
    spherical.phi = THREE.MathUtils.clamp(
      spherical.phi,
      0.2,
      Math.PI - 0.2
    )

    const targetPosition = new THREE.Vector3()
      .setFromSpherical(spherical)

    // Smooth camera movement at the same speed on any refresh rate
    camera.position.lerp(targetPosition, 1 - Math.exp(-2.5 * delta))

    camera.lookAt(0, 0, 0)
  })

  return null
}


function Scene() {
  return (
    <>
      {/* Reflections (own Suspense so the car doesn't wait for them) */}
      <Suspense fallback={null}>
        <Environment preset="city" environmentIntensity={1.5} />
      </Suspense>

      <directionalLight
        position={[5, 8, 5]}
        intensity={3}
        color="#ffffff"
      />

      <pointLight
        position={[-4, 2, 3]}
        intensity={30}
        color="#0066ff"
        distance={20}
      />

      <pointLight
        position={[4, 3, -3]}
        intensity={40}
        color="#b000ff"
        distance={20}
      />

      {/* Background */}
      <color attach="background" args={['#070711']} />

      {/* Base lighting */}
      <ambientLight intensity={0.8} />

      <hemisphereLight
        color="#8a9cff"
        groundColor="#090018"
        intensity={1.2}
      />

      {/* Blue neon lighting */}
      <pointLight
        position={[-5, 3, 2]}
        color="#0055ff"
        intensity={120}
        distance={15}
      />

      {/* Purple neon lighting */}
      <pointLight
        position={[5, 2, -3]}
        color="#a020f0"
        intensity={150}
        distance={15}
      />

      {/* White top lighting */}
      <spotLight
        position={[0, 8, 0]}
        angle={0.6}
        penumbra={1}
        intensity={100}
        color="#ffffff"
      />

      {/* Front illumination */}
      <directionalLight
        position={[0, 3, 6]}
        intensity={2}
      />

      {/* Dodge Demon */}
      <Suspense fallback={null}>
        <Car />
      </Suspense>

      {/* Mouse tracking */}
      <MouseTracking />
    </>
  )
}

function App() {
  return (
    <Canvas
      camera={{
        position: CAMERA_DIRECTION.clone()
          .multiplyScalar(CAMERA_DISTANCE)
          .toArray(),
        fov: 45
      }}
      dpr={[1, 2]}
    >
      <Scene />
    </Canvas>
  )
}

export default App
