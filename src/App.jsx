
import { Canvas, useFrame } from '@react-three/fiber'
import { Suspense, useEffect, useRef, useState } from 'react'
import { Environment } from '@react-three/drei'
import * as THREE from 'three'
import Car from './components/Car'
import Details from './components/Details'
import ErrorBoundary from './components/ErrorBoundary'
import Headlights from './components/Headlights'
import Loader from './components/Loader'
import Navbar from './components/Navbar'
import Opening from './components/Opening'
import TyreMarks from './components/TyreMarks'
import TyreSmoke from './components/TyreSmoke'
import { createDrivePath } from './utils/drivePath'
import { useHorn } from './utils/useHorn'
import './App.css'

// screens of scrolling before the first shot
const OPENING_SCREENS = 2

// where in the opening the car slides in, and how far (in screen widths)
const ENTRY_START = 1.4
const ENTRY_SHIFT = 1.1

// Camera shots, played in order while scrolling down.
// shift moves the car sideways to leave room for text
// The car is centred at 0,0,0 with its nose pointing towards +z.
const SHOTS = [
  // Low front view
  { position: [1.8, 0.3, 5.2], target: [0, -0.1, 1.4], fov: 40, shift: 0.17 },
  // Front wheel close-up
  { position: [3, 0, 2.7], target: [0.8, -0.25, 1.4], fov: 32, shift: 0.24 },
  // Side profile
  { position: [7, 0.5, 0], target: [0, 0, 0], fov: 45 },
  // Low rear view
  { position: [3, 0.9, -5], target: [0, 0, -1], fov: 42, shift: 0.17 },
  // Looking down from above
  { position: [0, 7.5, 2.5], target: [0, 0, 0], fov: 45, shift: -0.18 },
  // Pull back to the full view from the other side
  { position: [-5.8, 2.7, 5.8], target: [0, 0, 0], fov: 45, shift: 0.17 }
].map(({ position, target, fov, shift = 0 }) => ({
  position: new THREE.Vector3(...position),
  target: new THREE.Vector3(...target),
  fov,
  shift
}))

const PATH = createDrivePath(SHOTS)

// Moves the camera between shots on scroll, with a slight mouse follow

function CameraRig({ scrollerRef, progressRef, entryRef }) {
  const lookTarget = useRef(SHOTS[0].target.clone())

  useFrame(({ camera, pointer, size }, delta) => {
    // How far down the page we are, measured in shots
    const { scrollTop, clientHeight } = scrollerRef.current
    const screens = scrollTop / Math.max(clientHeight, 1)
    const scrolled = THREE.MathUtils.clamp(screens - OPENING_SCREENS, 0, SHOTS.length - 1)

    // Glide towards it, so the camera passes through the shots in between
    progressRef.current = THREE.MathUtils.damp(
      progressRef.current,
      scrolled,
      5,
      delta
    )

    // 1 is off screen to the right, 0 is in place
    const waiting = 1 - THREE.MathUtils.clamp(
      (screens - ENTRY_START) / (OPENING_SCREENS - ENTRY_START),
      0,
      1
    )
    entryRef.current = THREE.MathUtils.damp(entryRef.current, waiting ** 2, 5, delta)

    // Find the two shots we are between, easing in and out of each one
    const progress = progressRef.current
    const index = Math.min(Math.floor(progress), SHOTS.length - 2)
    const from = SHOTS[index]
    const to = SHOTS[index + 1]
    const blend = THREE.MathUtils.smoothstep(progress - index, 0, 1)

    const target = from.target.clone().lerp(to.target, blend)
    const offset = from.position.clone().lerp(to.position, blend).sub(target)

    // Move back on portrait screens so the subject stays in view
    offset.divideScalar(Math.min(size.width / size.height, 1))

    // Convert the camera offset into spherical coordinates
    const spherical = new THREE.Spherical().setFromVector3(offset)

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
      .add(target)

    // Smooth camera movement at the same speed on any refresh rate
    const smoothing = 1 - Math.exp(-5 * delta)
    camera.position.lerp(targetPosition, smoothing)
    lookTarget.current.lerp(target, smoothing)
    camera.lookAt(lookTarget.current)

    camera.fov = THREE.MathUtils.lerp(
      camera.fov,
      THREE.MathUtils.lerp(from.fov, to.fov, blend),
      smoothing
    )

    // sideways on wide screens, up on phones
    const { width, height } = size
    const wide = width > height
    const shift = THREE.MathUtils.lerp(from.shift, to.shift, blend)
    // slide the picture instead of the car, so the angle never changes
    const entry = entryRef.current * ENTRY_SHIFT
    camera.setViewOffset(
      width,
      height,
      -(wide ? shift + entry : entry) * width,
      wide ? 0 : height * 0.12,
      width,
      height
    )
  })

  return null
}

// Calls onReady once everything next to it has loaded and been drawn

function Ready({ onReady }) {
  const frames = useRef(0)

  useFrame(() => {
    frames.current += 1
    if (frames.current === 3) onReady()
  })

  return null
}

function Scene({ scrollerRef, honkedAtRef, onCarReady, onReflectionsReady }) {
  const progressRef = useRef(0)
  const burnoutRef = useRef(false)
  const entryRef = useRef(1)

  return (
    <>
      {/* Reflections (own Suspense so the car doesn't wait for them) */}
      <ErrorBoundary onError={onReflectionsReady}>
        <Suspense fallback={null}>
          <Environment preset="city" environmentIntensity={0.9} />
          <Ready onReady={onReflectionsReady} />
        </Suspense>
      </ErrorBoundary>

      <directionalLight
        position={[5, 8, 5]}
        intensity={1.6}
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

      {/* Base lighting */}
      <ambientLight intensity={0.5} />

      <hemisphereLight
        color="#8a9cff"
        groundColor="#090018"
        intensity={0.7}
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
        intensity={50}
        color="#ffffff"
      />

      {/* Front illumination */}
      <directionalLight
        position={[0, 3, 6]}
        intensity={1.1}
      />

      {/* Dodge Demon */}
      <Suspense fallback={null}>
        <Car progressRef={progressRef} burnoutRef={burnoutRef} entryRef={entryRef} />
        <Headlights honkedAtRef={honkedAtRef} />
        <TyreMarks path={PATH} progressRef={progressRef} entryRef={entryRef} />
        <TyreSmoke burnoutRef={burnoutRef} />
        <Ready onReady={onCarReady} />
      </Suspense>

      {/* Scroll and mouse camera movement */}
      <CameraRig
        scrollerRef={scrollerRef}
        progressRef={progressRef}
        entryRef={entryRef}
      />
    </>
  )
}

function App() {
  const scrollerRef = useRef(null)
  const honkedAtRef = useRef(-Infinity)
  const [carReady, setCarReady] = useState(false)
  const [reflectionsReady, setReflectionsReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const loaded = carReady && reflectionsReady

  useHorn(honkedAtRef)

  // don't let slow reflections hold up the page
  useEffect(() => {
    if (!carReady) return
    const timer = setTimeout(() => setReflectionsReady(true), 3000)
    return () => clearTimeout(timer)
  }, [carReady])

  return (
    <>
      <Loader done={loaded} failed={failed} />

      <div className="page" inert={!loaded}>
        <Navbar />
        <div className="scroller" ref={scrollerRef}>
          {/* The opening, then one screen of scrolling per shot; the canvas stays pinned */}
          <div
            className="track"
            style={{ height: `${(OPENING_SCREENS + SHOTS.length) * 100}%` }}
          >
            <div className="stage">
              <Opening scrollerRef={scrollerRef} />
              <ErrorBoundary onError={() => setFailed(true)}>
                <Canvas
                  camera={{
                    position: SHOTS[0].position.toArray(),
                    fov: SHOTS[0].fov
                  }}
                  dpr={[1, 2]}
                >
                  <Scene
                    scrollerRef={scrollerRef}
                    honkedAtRef={honkedAtRef}
                    onCarReady={() => setCarReady(true)}
                    onReflectionsReady={() => setReflectionsReady(true)}
                  />
                </Canvas>
              </ErrorBoundary>
            </div>

            <Details />
          </div>
        </div>
      </div>
    </>
  )
}

export default App
