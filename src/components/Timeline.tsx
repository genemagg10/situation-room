import type { Dataset, Filter, Force } from '../types'
import { catColor, horizonScores, scoreAt } from '../lib/model'

interface Props {
  data: Dataset
  year: string
  filter: Filter
  focusId: string
  onYear: (year: string) => void
  onPick: (id: string) => void
}

function heatColor(value: number): string {
  const t = Math.max(0, Math.min(1, value / 100))
  const r = Math.round(18 + t * 150)
  const g = Math.round(36 + t * 70)
  const b = Math.round(48 + (1 - t) * 20)
  return `rgb(${r}, ${g}, ${b})`
}

export function Timeline({ data, year, filter, focusId, onYear, onPick }: Props) {
  const shown = data.forces.filter((force) => filter === 'All' || force.cat === filter)
  const width = 920
  const height = 280
  const pad = { l: 36, r: 16, t: 16, b: 32 }
  const innerW = width - pad.l - pad.r
  const innerH = height - pad.t - pad.b

  function x(index: number) {
    return pad.l + (index * innerW) / (data.years.length - 1)
  }
  function y(value: number) {
    return pad.t + innerH - (value / 100) * innerH
  }

  function line(force: Force) {
    return force.values.map((value, index) => `${index === 0 ? 'M' : 'L'}${x(index)},${y(value)}`).join(' ')
  }

  return (
    <div>
      <svg className="chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Probability and expectation timeline">
        {[0, 25, 50, 75, 100].map((tick) => (
          <g key={tick}>
            <line x1={pad.l} x2={width - pad.r} y1={y(tick)} y2={y(tick)} stroke="#1d2b38" />
            <text x={8} y={y(tick) + 4} fill="#627489" fontSize="11">{tick}</text>
          </g>
        ))}
        {data.years.map((item, index) => (
          <g key={item}>
            <line x1={x(index)} x2={x(index)} y1={pad.t} y2={height - pad.b} stroke={item === year ? '#5ec8d8' : '#1d2b38'} />
            <text x={x(index)} y={height - 10} textAnchor="middle" fill={item === year ? '#e7eef6' : '#8ea0b5'} fontSize="12">{item}</text>
          </g>
        ))}
        {shown.map((force) => (
          <path
            key={force.id}
            d={line(force)}
            fill="none"
            stroke={catColor(force.cat)}
            strokeWidth={force.id === focusId ? 3 : 1.6}
            opacity={force.id === focusId ? 1 : 0.7}
            style={{ cursor: 'pointer' }}
            onClick={() => onPick(force.id)}
          />
        ))}
      </svg>
      <div className="table-wrap">
        <table className="heat">
          <thead>
            <tr>
              <th>Force</th>
              {data.years.map((item) => (
                <th key={item}>
                  <button className={`year-btn ${item === year ? 'active' : ''}`} onClick={() => onYear(item)}>{item}</button>
                </th>
              ))}
              <th>Near</th>
              <th>Medium</th>
              <th>Long</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((force) => {
              const horizons = horizonScores(force)
              return (
                <tr key={force.id}>
                  <td>
                    <button className="ghost" onClick={() => onPick(force.id)}>{force.short}</button>
                  </td>
                  {force.values.map((value, index) => (
                    <td key={data.years[index]} className="cell" style={{ background: heatColor(value) }}>
                      {value}
                    </td>
                  ))}
                  <td>{horizons.near}</td>
                  <td>{horizons.medium}</td>
                  <td>{horizons.long}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="muted">{data.meta.timelineNote} Selected year {year}: focus score {scoreAt(data.forces.find((force) => force.id === focusId) ?? data.forces[0], data, year)}.</p>
    </div>
  )
}
