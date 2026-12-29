import { useEffect } from 'react'
import photo from '../assets/opening.jpg'
import './Opening.css'

// the navbar stays light on dark until the photo has mostly gone
const PHOTO_GONE = 1.5

// The photo first, then the wordmark fades in over it while scrolling.
// The fades are in Opening.css, driven by --scroll (in screens).
function Opening({ scrollerRef }) {
  useEffect(() => {
    const scroller = scrollerRef.current
    const page = document.documentElement

    const update = () => {
      const scroll = scroller.scrollTop / Math.max(scroller.clientHeight, 1)
      page.style.setProperty('--scroll', Math.min(scroll, 2).toFixed(4))
      page.toggleAttribute('data-opening', scroll < PHOTO_GONE)
    }

    update()
    scroller.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      scroller.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [scrollerRef])

  return (
    <div className="opening">
      <img className="opening-photo" src={photo} alt="" />
      <h1 className="wordmark">Demon</h1>
    </div>
  )
}

export default Opening
