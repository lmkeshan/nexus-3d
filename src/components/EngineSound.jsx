import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createEngine } from '../utils/engine'

// engine speeds, in cylinder firings per second
const IDLE = 40
const SCROLLING = 165
const BURNOUT = 205

// scroll speed (screens per second) that reaches full revs
const FULL_SCROLL = 1.4

// Revs the engine with the scroll, starting it when the car drives in
function EngineSound({ progressRef, burnoutRef, entryRef }) {
  const engineRef = useRef(null)
  const revsRef = useRef(IDLE)
  const lastRef = useRef({ progress: 0, entry: 1 })

  useEffect(() => {
    const engine = createEngine()
    engineRef.current = engine

    // stay quiet while the tab is hidden
    const onVisibility = () => {
      if (document.hidden) engine.context.suspend()
      else engine.context.resume()
    }

    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      engineRef.current = null
      engine.close()
    }
  }, [])

  useFrame((_, delta) => {
    if (delta === 0) return

    const last = lastRef.current
    const progress = progressRef.current
    const entry = entryRef.current
    const speed = (Math.abs(progress - last.progress) + Math.abs(entry - last.entry) * 0.5) / delta
    last.progress = progress
    last.entry = entry

    const effort = Math.min(speed / FULL_SCROLL, 1)
    const target = burnoutRef.current ? BURNOUT : THREE.MathUtils.lerp(IDLE, SCROLLING, effort)

    // engines rev up faster than they slow down
    const rising = target > revsRef.current
    revsRef.current = THREE.MathUtils.damp(revsRef.current, target, rising ? 6 : 2, delta)

    engineRef.current?.update({
      on: entry < 0.96,
      revs: revsRef.current,
      load: rising ? effort : effort * 0.5,
      side: Math.min(entry, 1) * 0.8
    })
  })

  return null
}

export default EngineSound
