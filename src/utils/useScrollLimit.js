import { useEffect } from 'react'

// top speed, in screens per second
const MAX_SCROLL = 1.5

// how far ahead (in screens) a hard flick can reach, so it stops soon after you do
const MAX_AHEAD = 0.6

const LINE_HEIGHT = 40

// Scroll the page ourselves on wheel and trackpad, so it can't go too fast
export function useScrollLimit(scrollerRef) {
  useEffect(() => {
    const scroller = scrollerRef.current
    let frame = 0
    let lastTime = 0
    let current = 0
    let target = 0

    const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

    const step = (time) => {
      const delta = Math.min((time - lastTime) / 1000, 0.05)
      lastTime = time

      // something else moved the page, like a link or the scrollbar
      if (Math.abs(scroller.scrollTop - current) > 2) {
        frame = 0
        return
      }

      const limit = MAX_SCROLL * scroller.clientHeight * delta
      const move = (target - current) * (1 - Math.exp(-12 * delta))
      current += clamp(move, -limit, limit)

      const done = Math.abs(target - current) < 0.5
      if (done) current = target
      scroller.scrollTo({ top: current, behavior: 'instant' })
      frame = done ? 0 : requestAnimationFrame(step)
    }

    const onWheel = (event) => {
      // leave zooming and sideways scrolling alone
      if (event.ctrlKey || event.shiftKey || !event.deltaY) return
      event.preventDefault()

      const { clientHeight, scrollHeight, scrollTop } = scroller
      if (!frame) {
        current = scrollTop
        target = scrollTop
      }

      const unit = [1, LINE_HEIGHT, clientHeight][event.deltaMode]
      const ahead = MAX_AHEAD * clientHeight
      target = clamp(target + event.deltaY * unit, current - ahead, current + ahead)
      target = clamp(target, 0, scrollHeight - clientHeight)

      if (!frame) {
        lastTime = performance.now()
        frame = requestAnimationFrame(step)
      }
    }

    // let links, keys and the scrollbar take over straight away
    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }
    const takeovers = ['pointerdown', 'click', 'keydown']

    scroller.addEventListener('wheel', onWheel, { passive: false })
    for (const name of takeovers) window.addEventListener(name, stop, true)
    return () => {
      scroller.removeEventListener('wheel', onWheel)
      for (const name of takeovers) window.removeEventListener(name, stop, true)
      stop()
    }
  }, [scrollerRef])
}
