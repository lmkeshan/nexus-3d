import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// how far behind the middle of the car the letters stand
const BEHIND_CAR = 2.5

const vertexShader = `
  uniform float depth;
  uniform float scroll;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 clip = projectionMatrix * vec4(0.0, 0.0, -depth, 1.0);
    gl_Position = vec4(position.x, position.y + scroll * 2.0, clip.z / clip.w, 1.0);
  }
`

const fragmentShader = `
  uniform sampler2D letters;
  varying vec2 vUv;

  void main() {
    if (texture2D(letters, vUv).a < 0.5) discard;
    gl_FragColor = vec4(0.0);
  }
`

// Draw the wordmark exactly where the page shows it
function drawLetters(canvas, wordmark) {
  const scale = Math.min(window.devicePixelRatio, 2)
  const area = wordmark.getBoundingClientRect()
  canvas.width = Math.max(Math.round(area.width * scale), 1)
  canvas.height = Math.max(Math.round(area.height * scale), 1)

  const range = document.createRange()
  range.selectNodeContents(wordmark)
  const box = range.getBoundingClientRect()

  const text = wordmark.textContent
  const style = getComputedStyle(wordmark)
  const context = canvas.getContext('2d')
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  context.fontStretch = 'expanded'
  context.letterSpacing = style.letterSpacing

  const { width, fontBoundingBoxAscent } = context.measureText(text)
  context.scale(scale, scale)
  context.translate(box.left - area.left, box.top - area.top + fontBoundingBoxAscent)
  context.scale(box.width / width, 1)
  context.fillText(text, 0, 0)
}

// Invisible letters that hide whatever is behind them,
// so the real wordmark on the page shows through instead
function WordmarkMask({ wordmarkRef, scrollerRef }) {
  const meshRef = useRef()
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          letters: { value: null },
          depth: { value: 1 },
          scroll: { value: 0 }
        },
        colorWrite: false
      }),
    []
  )

  useEffect(() => {
    const { uniforms } = meshRef.current.material
    const wordmark = wordmarkRef.current

    const draw = () => {
      const canvas = document.createElement('canvas')
      drawLetters(canvas, wordmark)
      uniforms.letters.value?.dispose()
      uniforms.letters.value = new THREE.CanvasTexture(canvas)
    }

    // again when the size changes or the font arrives
    const observer = new ResizeObserver(draw)
    observer.observe(wordmark)
    document.fonts.addEventListener('loadingdone', draw)

    return () => {
      observer.disconnect()
      document.fonts.removeEventListener('loadingdone', draw)
      uniforms.letters.value?.dispose()
    }
  }, [wordmarkRef])

  useFrame(({ camera }) => {
    const { uniforms } = meshRef.current.material
    const { scrollTop, clientHeight } = scrollerRef.current
    uniforms.scroll.value = scrollTop / clientHeight
    uniforms.depth.value = camera.position.length() + BEHIND_CAR
    meshRef.current.visible = scrollTop < clientHeight
  })

  return (
    <mesh ref={meshRef} material={material} frustumCulled={false} renderOrder={-2}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  )
}

export default WordmarkMask
