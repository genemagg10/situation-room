import type { Dataset, Selection } from '../types'
import { bandFor, basisAt, eventsForForce, forceById, linksFor, scoreAt, sourceById } from '../lib/model'

interface Props {
  data: Dataset
  year: string
  selection: Selection | null
  onSelect: (selection: Selection) => void
}

function SourceList({ data, ids }: { data: Dataset; ids: string[] }) {
  if (!ids.length) return null
  return (
    <div className="sources">
      {ids.map((id) => {
        const source = sourceById(data, id)
        if (!source) return null
        return (
          <a key={id} className="source" href={source.href} target="_blank" rel="noreferrer">
            {source.title}
            <small>{source.site}{source.date ? ` · ${source.date}` : ''}</small>
          </a>
        )
      })}
    </div>
  )
}

export function SidePanel({ data, year, selection, onSelect }: Props) {
  if (!selection) {
    return (
      <div className="panel-body">
        <p className="kicker">Standby</p>
        <p>Select a force, hotspot, country, event, bottleneck or influence link.</p>
        <p className="muted">{data.meta.tensionNote}</p>
      </div>
    )
  }

  if (selection.kind === 'force') {
    const force = forceById(data, selection.id)
    if (!force) return null
    const score = scoreAt(force, data, year)
    const band = bandFor(score, data.meta.tensionBands)
    const basis = basisAt(force, year)
    const { upstream, downstream } = linksFor(data, force.id)
    const events = eventsForForce(data, force.id)
    return (
      <div className="panel-body">
        <p className="kicker">{force.cat} · rank {force.rank}</p>
        <h3>{force.name}</h3>
        <p className={`score band-${band.id}`}>{band.label} · {score}% · {year}</p>
        <p className="muted">{basis.label}: {basis.note}</p>
        <p><strong>What the number means.</strong> {force.metric}</p>
        <p><strong>Basis.</strong> {force.basis}</p>
        <p><strong>Peak window.</strong> {force.peak}</p>
        <p><strong>Primary driver.</strong> {force.driver}</p>
        <p>{force.now}</p>
        <div className="metric-grid">
          {force.values.map((value, index) => (
            <div className="metric" key={force.valueBasis[index].year}>
              <b>{value}%</b>
              <span>{force.valueBasis[index].year}</span>
              <small>{force.valueBasis[index].label}</small>
            </div>
          ))}
        </div>
        <h3>More likely when</h3>
        <p>{force.moreLikely}</p>
        <h3>Less likely when</h3>
        <p>{force.lessLikely}</p>
        <h3>Catalysts</h3>
        <ul className="list">{force.catalysts.map((item) => <li key={item}>{item}</li>)}</ul>
        <h3>Dampeners</h3>
        <ul className="list">{force.dampeners.map((item) => <li key={item}>{item}</li>)}</ul>
        <h3>{force.breakdownTitle}</h3>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Stage</th><th>Window</th><th>Detail</th></tr></thead>
            <tbody>
              {force.breakdown.map((row) => (
                <tr key={row.stage}><td>{row.stage}</td><td>{row.window}</td><td>{row.detail}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3>What drives this force</h3>
        {upstream.length ? upstream.map((link) => (
          <button key={link.id} className="event" onClick={() => onSelect({ kind: 'link', id: link.id })}>
            <strong>{forceById(data, link.from)?.short}</strong>
            <div className="muted">{link.type} · {link.strength}</div>
            <div>{link.mech}</div>
          </button>
        )) : <p className="muted">No other Top 10 force drives this one directly.</p>}
        <h3>What this force drives</h3>
        {downstream.length ? downstream.map((link) => (
          <button key={link.id} className="event" onClick={() => onSelect({ kind: 'link', id: link.id })}>
            <strong>{forceById(data, link.to)?.short}</strong>
            <div className="muted">{link.type} · {link.strength}</div>
            <div>{link.mech}</div>
          </button>
        )) : <p className="muted">It feeds no other Top 10 force directly.</p>}
        <h3>Linked curated events</h3>
        {events.map((event) => (
          <button key={event.id} className="event" onClick={() => onSelect({ kind: 'event', id: event.id })}>
            <div className="event-date">{event.dateLabel}</div>
            <strong>{event.title}</strong>
          </button>
        ))}
        <h3>Sources</h3>
        <p className="muted">{force.sources}</p>
        <SourceList data={data} ids={force.sourceIds} />
      </div>
    )
  }

  if (selection.kind === 'hotspot') {
    const hotspot = data.hotspots.find((item) => item.id === selection.id)
    if (!hotspot) return null
    return (
      <div className="panel-body">
        <p className="kicker">{hotspot.kind}</p>
        <h3>{hotspot.name}</h3>
        <p>{hotspot.summary}</p>
        <h3>Forces</h3>
        {hotspot.forceIds.map((id) => {
          const force = forceById(data, id)
          if (!force) return null
          return (
            <button key={id} className="event" onClick={() => onSelect({ kind: 'force', id })}>
              <strong>{force.short}</strong>
              <div className="muted">{scoreAt(force, data, year)}% in {year} · {basisAt(force, year).label}</div>
            </button>
          )
        })}
        {hotspot.honorableIds?.length ? <p className="muted">Honorable mention geography: {hotspot.honorableIds.join(', ')}</p> : null}
        <h3>Influence arcs</h3>
        {data.arcs.filter((arc) => arc.from === hotspot.id || arc.to === hotspot.id).map((arc) => (
          <p key={arc.id}>{arc.label}</p>
        ))}
      </div>
    )
  }

  if (selection.kind === 'country') {
    const country = data.countries.find((item) => item.id === selection.id)
    if (!country) return null
    return (
      <div className="panel-body">
        <p className="kicker">Country / bloc node</p>
        <h3>{country.name}</h3>
        {country.forceIds.map((id) => {
          const force = forceById(data, id)
          if (!force) return null
          return (
            <button key={id} className="event" onClick={() => onSelect({ kind: 'force', id })}>
              <strong>{force.short}</strong>
              <div className="muted">{scoreAt(force, data, year)}% in {year}</div>
              <div>{force.driver}</div>
            </button>
          )
        })}
        {country.regionIds.map((id) => {
          const hotspot = data.hotspots.find((item) => item.id === id)
          if (!hotspot) return null
          return (
            <button key={id} className="event" onClick={() => onSelect({ kind: 'hotspot', id })}>
              {hotspot.name}
            </button>
          )
        })}
      </div>
    )
  }

  if (selection.kind === 'event') {
    const event = data.events.find((item) => item.id === selection.id)
    if (!event) return null
    return (
      <div className="panel-body">
        <p className="kicker">{event.status === 'watch' ? 'Watch item' : 'Curated event'} · {event.dateLabel}</p>
        <h3>{event.title}</h3>
        <p>{event.summary}</p>
        <h3>What it shifted</h3>
        <p>{event.shift}</p>
        <div>
          {event.forceIds.map((id) => (
            <button key={id} className="tag" onClick={() => onSelect({ kind: 'force', id })}>{forceById(data, id)?.short}</button>
          ))}
        </div>
        {event.linkIds.map((id) => {
          const link = data.links.find((item) => item.id === id)
          if (!link) return null
          return <p key={id} className="muted">{forceById(data, link.from)?.short} → {forceById(data, link.to)?.short}: {link.mech}</p>
        })}
        <p className="muted">{event.sourceNote}</p>
        <SourceList data={data} ids={event.sourceIds} />
      </div>
    )
  }

  if (selection.kind === 'bottleneck') {
    const bottleneck = data.bottlenecks.find((item) => item.id === selection.id)
    if (!bottleneck) return null
    return (
      <div className="panel-body">
        <p className="kicker">Bottleneck #{bottleneck.rank} · our estimate</p>
        <h3>{bottleneck.name}</h3>
        <p className="score">{bottleneck.score}/10 · {bottleneck.tier}</p>
        <p><strong>Binding window.</strong> {bottleneck.window}</p>
        <p><strong>Why it binds.</strong> {bottleneck.why}</p>
        <p><strong>Evidence.</strong> {bottleneck.evidence}</p>
        <h3>What it constrains</h3>
        <p>{bottleneck.links.join(' · ')}</p>
        {bottleneck.forceIds.map((id) => (
          <button key={id} className="tag" onClick={() => onSelect({ kind: 'force', id })}>{forceById(data, id)?.short}</button>
        ))}
        <h3>Easing signals</h3>
        <ul className="list">{bottleneck.signals.map((item) => <li key={item}>{item}</li>)}</ul>
        <p className="muted">{bottleneck.proxy}</p>
        <SourceList data={data} ids={bottleneck.sourceIds} />
      </div>
    )
  }

  const link = data.links.find((item) => item.id === selection.id)
  if (!link) return null
  return (
    <div className="panel-body">
      <p className="kicker">{link.type} · {link.strength}</p>
      <h3>{forceById(data, link.from)?.short} → {forceById(data, link.to)?.short}</h3>
      <p>{link.mech}</p>
      <button className="event" onClick={() => onSelect({ kind: 'force', id: link.from })}>Open {forceById(data, link.from)?.short}</button>
      <button className="event" onClick={() => onSelect({ kind: 'force', id: link.to })}>Open {forceById(data, link.to)?.short}</button>
    </div>
  )
}
