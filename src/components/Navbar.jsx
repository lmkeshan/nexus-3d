import SoundToggle from './SoundToggle'
import ThemeToggle from './ThemeToggle'
import './Navbar.css'

function Navbar({ soundOn, onSoundToggle }) {
  return (
    <nav className="navbar" aria-label="Main">
      <a className="navbar-brand" href="#top">Nexus</a>

      <div className="navbar-links">
        <a href="#design">Design</a>
        <a href="#performance">Performance</a>
        <a href="#engine">Engine</a>
        <a href="#specs">Specs</a>
        <SoundToggle on={soundOn} onToggle={onSoundToggle} />
        <ThemeToggle />
      </div>
    </nav>
  )
}

export default Navbar
