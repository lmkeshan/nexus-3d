import './Details.css'

const performance = [
  { value: '840 hp', label: 'on 100 octane fuel' },
  { value: '770 lb-ft', label: 'of torque' },
  { value: '2.3 s', label: '0 to 60 mph' }
]

const specs = [
  ['Engine', '6.2 L supercharged HEMI V8'],
  ['Power', '808 hp, 840 hp on 100 octane'],
  ['Torque', '770 lb-ft'],
  ['Gearbox', '8-speed automatic'],
  ['Drive', 'Rear-wheel'],
  ['Tyres', '315/40 R18 drag radials'],
  ['Top speed', '168 mph']
]

// two opening screens, then one section per camera shot,
// same order as SHOTS in App.jsx
function Details() {
  return (
    <main className="details">
      <section id="top" />

      <section id="demon" className="detail detail-low">
        <p className="intro intro-fade">
          The 2018 Dodge Challenger SRT Demon. A road car built for the drag strip.
        </p>
      </section>

      <section id="design" className="detail">
        <div className="copy">
          <h2>Built to breathe</h2>
          <p>
            The hood scoop is one of the largest ever fitted to a production car.
            Openings in the headlights feed the engine even more cold air.
          </p>
        </div>
      </section>

      <section id="wheels" className="detail detail-low">
        <div className="copy">
          <h2>Drag tyres as standard</h2>
          <p>
            All four corners wear 315 mm Nitto drag radials. They are soft enough
            to grip the strip and still legal on the road.
          </p>
        </div>
      </section>

      <section id="performance" className="detail detail-split">
        <h2>Quarter mile in 9.65 seconds</h2>
        <dl className="stats">
          {performance.map(({ value, label }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="engine" className="detail detail-low">
        <div className="copy">
          <h2>Supercharged V8</h2>
          <p>
            A 2.7 litre supercharger sits on top of the 6.2 litre HEMI.
            An 8-speed automatic sends everything to the rear wheels.
          </p>
        </div>
      </section>

      <section id="specs" className="detail detail-right">
        <div className="copy">
          <h2>Specs</h2>
          <dl className="specs">
            {specs.map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="production" className="detail">
        <div className="copy">
          <h2>Only 3,300 built</h2>
          <p>3,000 went to the United States and 300 to Canada, all in one model year.</p>
          <a href="#top">Back to top</a>
        </div>
      </section>
    </main>
  )
}

export default Details
