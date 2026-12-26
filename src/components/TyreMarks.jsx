import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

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
    float behind = vUv.y * ${LENGTH.toFixed(1)};
    float side = abs(vUv.x - 0.5) * 2.0;

    // two long grooves and slanted tread blocks
    float grooves = band(abs(side - 0.36), 0.05);
    float slant = (behind - travel) * 5.0 + side * 0.9;
    float blocks = band(abs(fract(slant) - 0.5), 0.09);
    float edges = 1.0 - band(side, 0.96);

    float fade = pow(1.0 - behind / ${LENGTH.toFixed(1)}, 1.6);
    gl_FragColor = vec4(color, grooves * blocks * edges * fade);
    #include <colorspace_fragment>
  }
`

function TyreMarks({ travelRef }) {
  const groupRef = useRef()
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
        depthWrite: false
      }),
    []
  )

  // slide the pattern along as the wheels turn
  useFrame(() => {
    groupRef.current.children[0].material.uniforms.travel.value = travelRef.current
  })

  return (
    <group ref={groupRef}>
      {[-TYRE_X, TYRE_X].map((x) => (
        <mesh
          key={x}
          position={[x, GROUND_Y, START_Z - LENGTH / 2]}
          rotation-x={-Math.PI / 2}
          renderOrder={-1}
          material={material}
        >
          <planeGeometry args={[WIDTH, LENGTH]} />
        </mesh>
      ))}
    </group>
  )
}

export default TyreMarks
