import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const COUNT = 260
const PUFFS_PER_SECOND = 95

// where the rear tyres touch the ground
const TYRE_X = 0.76
const TYRE_Y = -0.6
const TYRE_Z = -1.35

const SMOKE_COLORS = { dark: '#cfcbdc', light: '#8d879d' }

const vertexShader = `
  attribute float size;
  attribute float alpha;
  attribute float seed;
  uniform float viewHeight;
  varying float vAlpha;
  varying float vSeed;

  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vAlpha = alpha;
    vSeed = seed;
    gl_Position = projectionMatrix * viewPosition;
    gl_PointSize = size * viewHeight * 0.5 * projectionMatrix[1][1] / -viewPosition.z;
  }
`

const fragmentShader = `
  uniform vec3 color;
  varying float vAlpha;
  varying float vSeed;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = smoothstep(0.0, 1.0, fract(p));
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    vec2 uv = gl_PointCoord;
    vec2 p = uv * 3.0 + vSeed * 50.0;
    float cloud = noise(p) * 0.65 + noise(p * 2.3) * 0.35;
    float edge = smoothstep(0.5, 0.05, length(uv - 0.5));
    gl_FragColor = vec4(color, vAlpha * edge * smoothstep(0.3, 0.8, cloud));
    #include <colorspace_fragment>
  }
`

const random = THREE.MathUtils.randFloat

function createSmoke() {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3))
  for (const name of ['size', 'alpha', 'seed']) {
    geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(COUNT), 1))
  }

  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      color: { value: new THREE.Color() },
      viewHeight: { value: 1 }
    },
    transparent: true,
    depthWrite: false
  })

  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false

  const puffs = Array.from({ length: COUNT }, () => ({
    age: 1,
    life: 1,
    velocity: new THREE.Vector3()
  }))

  return { points, puffs, next: 0, waiting: 0 }
}

function addPuff(smoke) {
  const i = smoke.next
  const puff = smoke.puffs[i]
  const side = i % 2 ? 1 : -1
  const { position, seed } = smoke.points.geometry.attributes

  puff.age = 0
  puff.life = random(1.4, 2.8)
  puff.velocity.set(side * random(-0.1, 0.5), random(0.15, 0.6), random(-1.9, -0.5))
  position.setXYZ(i, side * TYRE_X + random(-0.12, 0.12), TYRE_Y, TYRE_Z + random(-0.1, 0.1))
  seed.setX(i, Math.random())

  smoke.next = (i + 1) % COUNT
}

function updateSmoke(smoke, burning, delta) {
  smoke.waiting = burning ? smoke.waiting + PUFFS_PER_SECOND * delta : 0
  while (smoke.waiting >= 1) {
    addPuff(smoke)
    smoke.waiting -= 1
  }

  const { position, size, alpha } = smoke.points.geometry.attributes
  smoke.puffs.forEach((puff, i) => {
    puff.age += delta
    const t = Math.min(puff.age / puff.life, 1)

    // slow down in the air while spreading out
    puff.velocity.multiplyScalar(Math.exp(-1.1 * delta))
    position.setXYZ(
      i,
      position.getX(i) + puff.velocity.x * delta,
      position.getY(i) + puff.velocity.y * delta,
      position.getZ(i) + puff.velocity.z * delta
    )
    size.setX(i, THREE.MathUtils.lerp(0.25, 1.6, t ** 0.7))
    alpha.setX(i, 0.26 * Math.min(t * 8, 1) * (1 - t) ** 1.5)
  })

  position.needsUpdate = true
  size.needsUpdate = true
  alpha.needsUpdate = true
  smoke.points.geometry.attributes.seed.needsUpdate = true
}

function TyreSmoke({ burnoutRef }) {
  const pointsRef = useRef()
  const smoke = useMemo(() => createSmoke(), [])

  useFrame(({ gl }, delta) => {
    const { uniforms } = pointsRef.current.material
    const { theme } = document.documentElement.dataset
    uniforms.color.value.set(SMOKE_COLORS[theme] ?? SMOKE_COLORS.dark)
    uniforms.viewHeight.value = gl.domElement.height

    updateSmoke(smoke, burnoutRef.current, Math.min(delta, 0.1))
  })

  return <primitive ref={pointsRef} object={smoke.points} />
}

export default TyreSmoke
