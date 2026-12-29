import './IconButton.css'

function SoundToggle({ on, onToggle }) {
  const label = on ? 'Turn engine sound off' : 'Turn engine sound on'

  return (
    <button
      type="button"
      className="icon-button"
      onClick={onToggle}
      aria-label={label}
      title={label}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" />
        {on ? (
          <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />
        ) : (
          <path d="m16 9.5 5 5M21 9.5l-5 5" />
        )}
      </svg>
    </button>
  )
}

export default SoundToggle
