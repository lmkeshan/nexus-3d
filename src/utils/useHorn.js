import { useEffect } from 'react'
import hornSound from '../assets/sounds/horn.mp3'

// seconds: skip the silence at the start, then play a short bit
const START = 0.04
const LENGTH = 0.3
const FADE = 0.07

// Press H to honk, and note the time so the headlights can flash
export function useHorn(honkedAtRef) {
  useEffect(() => {
    const context = new AudioContext()
    let sound
    let playing

    fetch(hornSound)
      .then((response) => response.arrayBuffer())
      .then((data) => context.decodeAudioData(data))
      .then((decoded) => {
        sound = decoded
      })
      .catch(() => {})

    const honk = () => {
      if (!sound) return
      context.resume()
      playing?.stop()

      const volume = context.createGain()
      const end = context.currentTime + LENGTH
      volume.gain.setValueAtTime(1, end - FADE)
      volume.gain.linearRampToValueAtTime(0, end)
      volume.connect(context.destination)

      playing = context.createBufferSource()
      playing.buffer = sound
      playing.connect(volume)
      playing.start(0, START, LENGTH)
    }

    const onKeyDown = (event) => {
      if (event.code !== 'KeyH' || event.repeat) return
      if (event.ctrlKey || event.metaKey || event.altKey) return

      honkedAtRef.current = performance.now()
      honk()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      context.close()
    }
  }, [honkedAtRef])
}
