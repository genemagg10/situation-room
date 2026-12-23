import { useMemo, useState } from 'react'
import type { Dataset, Filter, Link } from '../types'
import { catColor, scoreAt } from '../lib/model'

interface Props {
  data: Dataset
  year: string
  filter: Filter
  focusId: string
  onPick: (id: string) => void
  onLink: (link: Link) => void
}

export function Network({ data, year, filter, focusId, onPick, onLink }: Props) {
  const [hover, setHover] = useState<Link | null>(null)
  const width = 980
  const height = 620
  const cx = 490
  const cy = 300
  const rx = 340
  const ry = 210

  const positions = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>()
    data.forces.forEach((force, index) => {
      const angle = -Math.PI / 2 + (index * 2 * Math.PI) / data.forces.length
      map.set(force.id, { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) })
    })
    return map
  }, [data.forces])

  return (
    <div>
      <svg className="network" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Force-to-force influence network">
        <defs>
          <marker id="arrow-high" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="#e0a15a" />
          </marker>
          <marker id="arrow-rest" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="#4d6478" />
          </marker>
        </defs>
        {data.links.map((link) => {
          const source = positions.get(link.from)
          const target = positions.get(link.to)
          if (!source || !target) return null
          const mx = (source.x + target.x) / 2
          const my = (source.y + target.y) / 2
          const qx = mx + (cx - mx) * 0.28 + (target.y - source.y) * 0.08
          const qy = my + (cy - my) * 0.28 - (target.x - source.x) * 0.08
          const dx = target.x - qx
          const dy = target.y - qy
          const dist = Math.sqrt(dx * dx + dy * dy) || 1
          const ex = target.x - (dx / dist) * 22
          const ey = target.y - (dy / dist) * 22
          const related = link.from === focusId || link.to === focusId
          const hovered = hover?.id === link.id
          return (
            <path
              key={link.id}
              d={`M${source.x},${source.y} Q${qx},${qy} ${ex},${ey}`}
              fill="none"
              stroke={related || hovered ? '#e0a15a' : '#4d6478'}
              strokeOpacity={related || hovered ? 0.95 : 0.22}
              strokeWidth={related || hovered ? (link.strength === 'High' ? 3.2 : 2) : 1.2}
              strokeDasharray={link.type === 'Constrains' ? '6 5' : undefined}
              markerEnd={`url(#${related || hovered ? 'arrow-high' : 'arrow-rest'})`}
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHover(link)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onLink(link)}
            >
              <title>{`${link.type} · ${link.strength}: ${link.mech}`}</title>
            </path>
          )
        })}
        {data.forces.map((force) => {
          const point = positions.get(force.id)
          if (!point) return null
          const selected = force.id === focusId
          const dim = filter !== 'All' && force.cat !== filter
          const below = point.y >= cy
          return (
            <g
              key={force.id}
              tabIndex={0}
              role="button"
              aria-label={force.name}
              opacity={dim ? 0.28 : 1}
              style={{ cursor: 'pointer' }}
              onClick={() => onPick(force.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onPick(force.id)
                }
              }}
            >
              <circle
                cx={point.x}
                cy={point.y}
                r={selected ? 18 : 13}
                fill={catColor(force.cat)}
                stroke={selected ? '#e7eef6' : '#071018'}
                strokeWidth={selected ? 3 : 2}
              />
              <text x={point.x} y={below ? point.y + 36 : point.y - 28} textAnchor="middle" fill="#e7eef6" fontSize="13">
                {force.short}
              </text>
              <text x={point.x} y={below ? point.y + 52 : point.y - 12} textAnchor="middle" fill="#8ea0b5" fontSize="11" fontFamily="IBM Plex Mono, monospace">
                {scoreAt(force, data, year)}% · {year}
              </text>
            </g>
          )
        })}
      </svg>
      <p className="muted">
        Solid arrows accelerate or trigger. Dashed arrows constrain. Thick arrows are high strength. Hover or tap an edge to read the mechanism.
        {hover ? ` ${hover.type} (${hover.strength}): ${hover.mech}` : ''}
      </p>
    </div>
  )
}
