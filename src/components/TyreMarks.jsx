import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createDrivePath } from '../utils/drivePath'

// same red as the brake calipers
const COLOR = '#ff2f45'

const WIDTH = 0.3
const LENGTH = 9

// start under the rear tyres and run out behind the car
const TYRE_X = 0.757
const START_Z = -1.2
const GROUND_Y = -0.645

const vertexShader = `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = `
  uniform vec3 color;
  uniform float travel;
  varying vec2 vUv;

  float band(float value, float edge) {
    float blur = fwidth(value) + 0.001;
    return smoothstep(edge - blur, edge + blur, value);
  }

  void main() {
    float behind = travel - vUv.y;
    float side = abs(vUv.x - 0.5) * 2.0;

    // two long grooves and slanted tread blocks
    float grooves = band(abs(side - 0.36), 0.05);
    float slant = side * 0.9 - vUv.y * 5.0;
    float blocks = band(abs(fract(slant) - 0.5), 0.09);
    float edges = 1.0 - band(side, 0.96);

    // nothing ahead of the tyres, fading out behind them
    float fade = step(0.0, behind) * pow(clamp(1.0 - behind / ${LENGTH.toFixed(1)}, 0.0, 1.0), 1.6);
    gl_FragColor = vec4(color, grooves * blocks * edges * fade);
    #include <colorspace_fragment>
  }
`

// One strip per rear tyre, following the whole road
function createStrips(points) {
  const positions = []
  const uvs = []
  const indices = []

  for (const tyre of [-TYRE_X, TYRE_X]) {
    points.forEach(({ distance, x, z, heading }, i) => {
      const first = positions.length / 3
      for (const edge of [0, 1]) {
        const offset = tyre + (edge - 0.5) * WIDTH
        positions.push(x + Math.cos(heading) * offset, 0, z - Math.sin(heading) * offset)
        uvs.push(edge, distance)
      }
      if (i < points.length - 1) {
        indices.push(first, first + 2, first + 1, first + 1, first + 2, first + 3)
      }
    })
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  return geometry
}

function TyreMarks({ shots, progressRef }) {
  const roadRef = useRef()
  const path = useMemo(() => createDrivePath(shots, LENGTH), [shots])
  const geometry = useMemo(() => createStrips(path.points), [path])
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          color: { value: new THREE.Color(COLOR) },
          travel: { value: 0 }
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      }),
    []
  )

  // the car stays put, so move and turn the road under it
  useFrame(() => {
    const { distance, x, z, heading } = path.at(progressRef.current)
    const road = roadRef.current
    road.rotation.y = -heading
    road.children[0].position.set(-x, 0, -z)
    road.children[0].material.uniforms.travel.value = distance
  })

  return (
    <group ref={roadRef} position={[0, GROUND_Y, START_Z]}>
      <mesh geometry={geometry} material={material} renderOrder={-1} />
    </group>
  )
}

export default TyreMarks
