
import { Canvas } from '@react-three/fiber'
import { OrbitControls, useGLTF, Bounds, Center } from '@react-three/drei'
import { Suspense } from 'react'
import './App.css'

function Car() {
  const { scene } = useGLTF('/models/car.glb')

  return (
    <Center>
      <primitive object={scene} />
    </Center>
  )
}

function App() {
  return (
    <Canvas
      camera={{ position: [5, 3, 5], fov: 45 }}
      style={{ width: '100%', height: '100%' }}
    >
      <color attach="background" args={['#151525']} />

      <ambientLight intensity={1.5} />
      <directionalLight position={[5, 5, 5]} intensity={2} />

      <Suspense fallback={null}>
        <Bounds fit clip observe margin={1.5}>
          <Car />
        </Bounds>
      </Suspense>

      <OrbitControls makeDefault />
    </Canvas>
  )
}

export default App
