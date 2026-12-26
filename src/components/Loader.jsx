import './Loader.css'

function Loader({ done, failed }) {
  return (
    <div className={done ? 'loader loader-done' : 'loader'} role="status">
      {failed ? (
        <p>The car didn't load. Refresh the page to try again.</p>
      ) : (
        <>
          <svg className="loader-wheel" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="43" strokeWidth="12" />
            <circle cx="50" cy="50" r="8" strokeWidth="5" />
            {[0, 72, 144, 216, 288].map((angle) => (
              <path key={angle} d="M50 40V15" strokeWidth="7" transform={`rotate(${angle} 50 50)`} />
            ))}
          </svg>
          <p>Loading the car</p>
        </>
      )}
    </div>
  )
}

export default Loader
