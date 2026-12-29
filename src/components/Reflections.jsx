import { Environment, Lightformer } from '@react-three/drei'

// A small studio for the paint to reflect, built here so nothing has to download

function Reflections() {
  return (
    <Environment resolution={256} environmentIntensity={0.9}>
      <color attach="background" args={['#4a4d55']} />

      {/* Floor */}
      <Lightformer
        form="circle"
        color="#6d6a68"
        intensity={0.5}
        scale={40}
        position={[0, -4, 0]}
      />

      {/* Overhead panels */}
      <Lightformer intensity={3} scale={[5, 12]} position={[-4, 8, 0]} />
      <Lightformer intensity={3} scale={[5, 12]} position={[4, 8, 0]} />

      {/* Front and back */}
      <Lightformer color="#e8eeff" intensity={2} scale={[14, 3]} position={[0, 4, 12]} />
      <Lightformer color="#e8eeff" intensity={2} scale={[14, 3]} position={[0, 4, -12]} />

      {/* Long strips down each side */}
      <Lightformer intensity={2.5} scale={[16, 1.5]} position={[12, 3, 0]} />
      <Lightformer intensity={2.5} scale={[16, 1.5]} position={[-12, 3, 0]} />
    </Environment>
  )
}

export default Reflections
