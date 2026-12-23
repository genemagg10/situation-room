import { useEffect, useMemo, useState } from 'react'
import { Network } from './components/Network'
import { SidePanel } from './components/SidePanel'
import { Timeline } from './components/Timeline'
import { WorldMap } from './components/WorldMap'
import { loadDataset } from './lib/loadData'
import { bandFor, basisAt, forceById, formatClock, peakForce, scoreAt } from './lib/model'
import type { Dataset, Filter, Selection, ViewId } from './types'

function readHash(): ViewId {
  const raw = window.location.hash.replace(/^#\/?/, '')
  const allowed: ViewId[] = ['room', 'network', 'timeline', 'bottlenecks', 'events', 'changelog', 'method']
  return allowed.includes(raw as ViewId) ? (raw as ViewId) : 'room'
}

export default function App() {
  const [data, setData] = useState<Dataset | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState<ViewId>(readHash)
  const [year, setYear] = useState('2027')
  const [filter, setFilter] = useState<Filter>('All')
  const [focusId, setFocusId] = useState('hormuz')
  const [selection, setSelection] = useState<Selection | null>({ kind: 'force', id: 'hormuz' })
  const [sheetOpen, setSheetOpen] = useState(false)
  const [now, setNow] = useState(() => new Date())
  const [bnId, setBnId] = useState('grid')

  useEffect(() => {
    loadDataset()
      .then((dataset) => {
        setData(dataset)
        setYear(dataset.meta.defaultYear)
        setFocusId(dataset.meta.defaultForceId)
        setSelection({ kind: 'force', id: dataset.meta.defaultForceId })
        setBnId(dataset.meta.defaultBottleneckId)
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to load data'))
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const onHash = () => setView(readHash())
    window.addEventListener('hashchange', onHash)
    if (!window.location.hash) window.location.hash = '#/room'
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const shownForces = useMemo(() => {
    if (!data) return []
    return data.forces.filter((force) => filter === 'All' || force.cat === filter)
  }, [data, filter])

  function go(next: ViewId) {
    window.location.hash = `#/${next}`
    setView(next)
  }

  function select(next: Selection) {
    setSelection(next)
    if (next.kind === 'force') setFocusId(next.id)
    if (next.kind === 'bottleneck') setBnId(next.id)
    setSheetOpen(true)
  }

  if (error) return <div className="error">{error}</div>
  if (!data) return <div className="loading">LOADING SITUATION ROOM…</div>

  const peak = peakForce(data, year)
  const peakScore = scoreAt(peak, data, year)
  const peakBand = bandFor(peakScore, data.meta.tensionBands)
  const focus = forceById(data, focusId) ?? data.forces[0]
  const yearIdx = Math.max(0, data.years.indexOf(year))

  const panel = <SidePanel data={data} year={year} selection={selection} onSelect={select} />

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand-kicker">{data.meta.shortTitle} · {data.meta.classification}</div>
          <h1>{data.meta.title}</h1>
          <p>{data.meta.subtitle}</p>
        </div>
        <div className="status-row">
          <div className="chip"><span className="dot" /> UTC <strong>{formatClock(now, 'UTC')}</strong></div>
          <div className="chip">PT <strong>{formatClock(now, 'America/Los_Angeles')}</strong></div>
          <div className="chip"><span className="dot amber" /> {data.meta.asOfLabel}</div>
          <div className="chip">{data.meta.feedStatusLabel}</div>
          <div className={`chip band-${peakBand.id}`}>PEAK {peakBand.label} <strong>{peak.short} {peakScore}</strong></div>
        </div>
      </header>

      <nav className="nav" aria-label="Situation room views">
        {data.meta.views.map((item) => (
          <button key={item.id} className={view === item.id ? 'active' : ''} onClick={() => go(item.id)}>{item.label}</button>
        ))}
      </nav>

      <main className="stage">
        {view === 'room' ? (
          <div className="room">
            <aside className="rail">
              <div className="rail-head">
                <h2>Force board · {year}</h2>
              </div>
              <div className="filters">
                {(['All', ...data.meta.categories] as Filter[]).map((item) => (
                  <button key={item} className={`filter-btn ${filter === item ? 'active' : ''}`} onClick={() => setFilter(item)}>{item}</button>
                ))}
              </div>
              {shownForces.map((force) => {
                const score = scoreAt(force, data, year)
                const band = bandFor(score, data.meta.tensionBands)
                return (
                  <button key={force.id} className={`force-row ${focusId === force.id ? 'active' : ''}`} onClick={() => select({ kind: 'force', id: force.id })}>
                    <span className="rank">{String(force.rank).padStart(2, '0')}</span>
                    <span>
                      <strong>{force.short}</strong>
                      <small>{force.cat} · {basisAt(force, year).label}</small>
                    </span>
                    <span className={`score band-${band.id}`}>{score}</span>
                    <span className={`bar band-${band.id}`}><span style={{ width: `${score}%` }} /></span>
                  </button>
                )
              })}
            </aside>
            <WorldMap data={data} year={year} focusId={focusId} selection={selection} onSelect={select} />
            <aside className="panel">
              <div className="panel-head"><h2>Intel panel</h2></div>
              {panel}
            </aside>
          </div>
        ) : null}

        {view === 'network' ? (
          <div className="page page-wide">
            <div className="section-head"><h2>Influence network</h2></div>
            <p className="muted">Click a node to focus a force. The map and timeline follow the same year scrubber.</p>
            <div className="filters">
              {(['All', ...data.meta.categories] as Filter[]).map((item) => (
                <button key={item} className={`filter-btn ${filter === item ? 'active' : ''}`} onClick={() => setFilter(item)}>{item}</button>
              ))}
            </div>
            <div className="split">
              <Network data={data} year={year} filter={filter} focusId={focusId} onPick={(id) => select({ kind: 'force', id })} onLink={(link) => select({ kind: 'link', id: link.id })} />
              <div className="card">{panel}</div>
            </div>
          </div>
        ) : null}

        {view === 'timeline' ? (
          <div className="page page-wide">
            <div className="section-head"><h2>Probability & expectation timeline</h2></div>
            <p>{data.meta.scoreNote}</p>
            <div className="callout"><strong>{data.meta.hormuzCallout.lead}</strong> {data.meta.hormuzCallout.body}</div>
            <div className="metric-grid">
              {data.meta.metrics.map((metric) => (
                <div className="metric" key={metric.label}>
                  <b>{metric.value}</b>
                  <span>{metric.label}</span>
                  <small>{metric.detail} · {metric.basis}</small>
                </div>
              ))}
            </div>
            <Timeline data={data} year={year} filter={filter} focusId={focusId} onYear={setYear} onPick={(id) => select({ kind: 'force', id })} />
            <h3>Master matrix</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Force</th><th>Category</th><th>2027</th><th>2030</th><th>2035</th><th>Peak window</th><th>Primary driver</th><th>Key sources</th>
                  </tr>
                </thead>
                <tbody>
                  {data.forces.map((force) => (
                    <tr key={force.id}>
                      <td><button className="ghost" onClick={() => select({ kind: 'force', id: force.id })}>{force.short}</button></td>
                      <td>{force.cat}</td>
                      <td>{force.values[0]}%</td>
                      <td>{force.values[2]}%</td>
                      <td>{force.values[4]}%</td>
                      <td>{force.peak}</td>
                      <td>{force.driver}</td>
                      <td>{force.sources}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="card">{panel}</div>
          </div>
        ) : null}

        {view === 'bottlenecks' ? (
          <div className="page">
            <div className="section-head"><h2>AI bottleneck watchlist</h2></div>
            <p>{data.bottleneckIntro}</p>
            <p className="muted">{data.bottleneckCaption}</p>
            {data.bottlenecks.map((bottleneck) => (
              <button key={bottleneck.id} className={`bn ${bnId === bottleneck.id ? 'active' : ''}`} onClick={() => select({ kind: 'bottleneck', id: bottleneck.id })}>
                <div className="event-date">#{bottleneck.rank} · {bottleneck.score}/10 · our estimate</div>
                <strong>{bottleneck.name}</strong>
                <div className="muted">{bottleneck.tier} · {bottleneck.window}</div>
                <div>Constrains: {bottleneck.links.join(', ')}</div>
              </button>
            ))}
            <div className="card">{panel}</div>
          </div>
        ) : null}

        {view === 'events' ? (
          <div className="page">
            <div className="section-head"><h2>Curated event feed</h2></div>
            <div className="callout">{data.eventsDisclaimer}</div>
            {data.events.map((event) => (
              <button key={event.id} className={`event ${selection?.kind === 'event' && selection.id === event.id ? 'active' : ''}`} onClick={() => select({ kind: 'event', id: event.id })}>
                <div className={`event-date ${event.status === 'watch' ? 'watch' : ''}`}>{event.dateLabel} · {event.status === 'watch' ? 'WATCH' : 'CURATED'}</div>
                <strong>{event.title}</strong>
                <p>{event.summary}</p>
                <p className="muted">{event.shift}</p>
                <div>{event.forceIds.map((id) => <span className="tag" key={id}>{forceById(data, id)?.short}</span>)}</div>
              </button>
            ))}
            <div className="card">{panel}</div>
          </div>
        ) : null}

        {view === 'changelog' ? (
          <div className="page">
            <div className="section-head"><h2>What changed</h2></div>
            {data.changelog.map((entry) => (
              <article className="change" key={entry.id}>
                <div className="event-date">Week of {entry.weekOf}</div>
                <h3>{entry.title}</h3>
                <p>{entry.summary}</p>
                <ul className="list">{entry.changes.map((change) => <li key={change.text}>{change.text}</li>)}</ul>
                <p className="muted">{entry.sourceNote}</p>
              </article>
            ))}
          </div>
        ) : null}

        {view === 'method' ? (
          <div className="page">
            <div className="section-head"><h2>Methodology & sources</h2></div>
            <p>{data.methodology.summary}</p>
            {data.methodology.selection.map((item) => (
              <div className="card" key={item.label}>
                <h3>{item.label}</h3>
                <p>{item.value}</p>
              </div>
            ))}
            <h3>Score labels</h3>
            <ul className="list">{data.methodology.scoreRules.map((rule) => <li key={rule}>{rule}</li>)}</ul>
            <h3>Honorable mentions</h3>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Candidate</th><th>Why it missed the cut</th><th>Key Dec 2026 evidence</th></tr></thead>
                <tbody>
                  {data.methodology.honorable.map((item) => (
                    <tr key={item.id}><td>{item.name}</td><td>{item.why}</td><td>{item.evidence}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h3>Linked sources</h3>
            <div className="sources">
              {data.sources.map((source) => (
                <a key={source.id} className="source" href={source.href} target="_blank" rel="noreferrer">
                  {source.title}
                  <small>{source.site}{source.date ? ` · ${source.date}` : ''}</small>
                </a>
              ))}
            </div>
            <h3>Named in the analysis without a URL in the original source list</h3>
            <p className="muted">{data.methodology.namedSourcesWithoutUrl.join(' · ')}</p>
          </div>
        ) : null}
      </main>

      <div className="scrubber">
        <span className="year-readout">{year}</span>
        <input
          type="range"
          min={0}
          max={data.years.length - 1}
          step={1}
          value={yearIdx}
          aria-label="Timeline year"
          onChange={(event) => setYear(data.years[Number(event.target.value)] ?? data.years[0])}
        />
        {data.years.map((item) => (
          <button key={item} className={`year-btn ${item === year ? 'active' : ''}`} onClick={() => setYear(item)}>{item}</button>
        ))}
        <span className="muted scrub-focus">{focus.short} {scoreAt(focus, data, year)}</span>
      </div>

      <div className={`sheet-backdrop ${sheetOpen ? 'open' : ''}`} onClick={() => setSheetOpen(false)} />
      <div className={`sheet ${sheetOpen ? 'open' : ''}`}>
        <button className="close-sheet" onClick={() => setSheetOpen(false)}>Close panel</button>
        {panel}
      </div>
    </div>
  )
}
