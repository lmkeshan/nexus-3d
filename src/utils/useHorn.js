import { useEffect } from 'react'
import hornSound from '../assets/sounds/horn.mp3'

// Press H to honk
export function useHorn() {
  useEffect(() => {
    const horn = new Audio(hornSound)

    const honk = (event) => {
      if (event.code !== 'KeyH' || event.repeat) return
      if (event.ctrlKey || event.metaKey || event.altKey) return

      horn.currentTime = 0
      horn.play().catch(() => {})
    }

    window.addEventListener('keydown', honk)
    return () => {
      window.removeEventListener('keydown', honk)
      horn.pause()
    }
  }, [])
}
