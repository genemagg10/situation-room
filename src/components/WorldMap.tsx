import { geoGraticule, geoInterpolate, geoNaturalEarth1, geoPath } from 'd3-geo'
import { useEffect, useMemo, useRef, useState } from 'react'
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import type { Dataset, Force, Hotspot, Selection } from '../types'
import { assetUrl } from '../lib/loadData'
import { bandFor, scoreAt } from '../lib/model'

interface Props {
  data: Dataset
  year: string
  focusId: string | null
  selection: Selection | null
  onSelect: (selection: Selection) => void
}

interface CountryFeature {
  type: 'Feature'
  id?: string | number
  properties: { name?: string }
  geometry: GeoJSON.Geometry
}

export function WorldMap({ data, year, focusId, selection, onSelect }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 800, h: 460 })
  const [countries, setCountries] = useState<CountryFeature[]>([])
  const [hover, setHover] = useState<{ x: number; y: number; title: string; body: string } | null>(null)

  useEffect(() => {
    const node = wrapRef.current
    if (!node) return
    const observer = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect
      if (box) setSize({ w: Math.max(280, box.width), h: Math.max(280, box.height) })
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    let cancelled = false
    fetch(assetUrl('countries-110m.json'))
      .then((res) => res.json())
      .then((topology: Topology<{ countries: GeometryCollection }>) => {
        if (cancelled) return
        const collection = feature(topology, topology.objects.countries) as GeoJSON.FeatureCollection
        setCountries(collection.features as CountryFeature[])
      })
      .catch(() => setCountries([]))
    return () => {
      cancelled = true
    }
  }, [])

  const projection = useMemo(() => {
    return geoNaturalEarth1().fitExtent(
      [
        [4, 28],
        [size.w - 4, size.h - 8],
      ],
      { type: 'Sphere' },
    )
  }, [size])
  const path = useMemo(() => geoPath(projection), [projection])
  const graticule = useMemo(() => geoGraticule()(), [])

  const countryMeta = useMemo(() => new Map(data.countries.map((country) => [country.id, country])), [data.countries])
  const hotspotById = useMemo(() => new Map(data.hotspots.map((hotspot) => [hotspot.id, hotspot])), [data.hotspots])

  const focusForces = useMemo(() => {
    if (!focusId) return null
    return new Set([focusId])
  }, [focusId])

  function hotspotScore(hotspot: Hotspot): number {
    const forces = hotspot.forceIds
      .map((id) => data.forces.find((force) => force.id === id))
      .filter((force): force is Force => Boolean(force))
    if (!forces.length) return 0
    return Math.max(...forces.map((force) => scoreAt(force, data, year)))
  }

  function countryFill(id: string | undefined): string {
    if (!id) return '#13202b'
    const meta = countryMeta.get(id)
    if (!meta) return '#13202b'
    const selected = selection?.kind === 'country' && selection.id === id
    const related = focusForces ? meta.forceIds.some((forceId) => focusForces.has(forceId)) : meta.forceIds.length > 0
    if (selected) return '#2b5364'
    if (related) return '#1b3342'
    return '#13202b'
  }

  const markerPoints = useMemo(() => {
    const points = data.hotspots.map((hotspot) => {
      const projected = projection([hotspot.lng, hotspot.lat])
      return { id: hotspot.id, x: projected?.[0] ?? 0, y: projected?.[1] ?? 0, visible: Boolean(projected) }
    })
    for (let step = 0; step < 10; step += 1) {
      for (let i = 0; i < points.length; i += 1) {
        for (let j = i + 1; j < points.length; j += 1) {
          const dx = points[j].x - points[i].x
          const dy = points[j].y - points[i].y
          const dist = Math.hypot(dx, dy) || 0.01
          if (dist < 18) {
            const push = (18 - dist) / 2
            const ux = dx / dist
            const uy = dy / dist
            points[i].x -= ux * push
            points[i].y -= uy * push
            points[j].x += ux * push
            points[j].y += uy * push
          }
        }
      }
    }
    return new Map(points.map((point) => [point.id, point]))
  }, [data.hotspots, projection])

  function arcPath(fromId: string, toId: string): string | null {
    const from = hotspotById.get(fromId)
    const to = hotspotById.get(toId)
    if (!from || !to) return null
    const interpolate = geoInterpolate([from.lng, from.lat], [to.lng, to.lat])
    const coords = Array.from({ length: 32 }, (_, i) => interpolate(i / 31))
    return path({ type: 'LineString', coordinates: coords })
  }

  return (
    <div className="map-wrap" ref={wrapRef}>
      <svg viewBox={`0 0 ${size.w} ${size.h}`} role="img" aria-label="World map of force hotspots and influence arcs">
        <rect width={size.w} height={size.h} fill="#081018" />
        <path d={path({ type: 'Sphere' }) ?? ''} fill="#0b1620" stroke="#1d3344" />
        <path d={path(graticule) ?? ''} fill="none" stroke="#163040" strokeWidth={0.6} />
        {countries.map((country, index) => {
          const id = country.id != null ? String(country.id).padStart(3, '0') : undefined
          const meta = id ? countryMeta.get(id) : undefined
          return (
            <path
              key={id ?? `c-${index}`}
              d={path(country as never) ?? ''}
              fill={countryFill(id)}
              stroke="#2a4152"
              strokeWidth={0.4}
              style={{ cursor: meta ? 'pointer' : 'default' }}
              onClick={() => {
                if (id && meta) onSelect({ kind: 'country', id })
              }}
              onMouseMove={(event) => {
                if (!meta) return
                const rect = wrapRef.current?.getBoundingClientRect()
                setHover({
                  x: event.clientX - (rect?.left ?? 0) + 12,
                  y: event.clientY - (rect?.top ?? 0) + 12,
                  title: meta.name,
                  body: meta.forceIds.map((forceId) => data.forces.find((force) => force.id === forceId)?.short).filter(Boolean).join(' · ') || 'Honorable mention geography',
                })
              }}
              onMouseLeave={() => setHover(null)}
            />
          )
        })}
        {data.arcs.map((arc) => {
          const d = arcPath(arc.from, arc.to)
          if (!d) return null
          const active = !focusId || arc.forceIds.includes(focusId)
          return (
            <path
              key={arc.id}
              d={d}
              fill="none"
              stroke={active ? '#5ec8d8' : '#2a4658'}
              strokeOpacity={active ? 0.85 : 0.25}
              strokeWidth={active ? 1.6 : 1}
              style={{ cursor: 'pointer' }}
              onClick={() => onSelect({ kind: 'hotspot', id: arc.to })}
            >
              <title>{arc.label}</title>
            </path>
          )
        })}
        {[...data.hotspots].sort((a, b) => hotspotScore(a) - hotspotScore(b)).map((hotspot) => {
          const marker = markerPoints.get(hotspot.id)
          const point = marker?.visible ? [marker.x, marker.y] as [number, number] : null
          if (!point) return null
          const score = hotspotScore(hotspot)
          const band = bandFor(score, data.meta.tensionBands)
          const active = selection?.kind === 'hotspot' && selection.id === hotspot.id
          const related = !focusId || hotspot.forceIds.includes(focusId)
          const radius = 3.5 + score / 22
          return (
            <g
              key={hotspot.id}
              className="hotspot"
              tabIndex={0}
              role="button"
              aria-label={hotspot.name}
              transform={`translate(${point[0]} ${point[1]})`}
              opacity={related ? 1 : 0.28}
              style={{ cursor: 'pointer' }}
              onClick={() => onSelect({ kind: 'hotspot', id: hotspot.id })}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onSelect({ kind: 'hotspot', id: hotspot.id })
                }
              }}
              onMouseMove={(event) => {
                const rect = wrapRef.current?.getBoundingClientRect()
                setHover({
                  x: event.clientX - (rect?.left ?? 0) + 12,
                  y: event.clientY - (rect?.top ?? 0) + 12,
                  title: hotspot.name,
                  body: `${band.label} ${score || '—'} · ${hotspot.summary}`,
                })
              }}
              onMouseLeave={() => setHover(null)}
            >
              <circle r={Math.max(12, radius + 6)} fill="transparent" />
              <circle r={radius + 4} fill="none" stroke={band.id === 'severe' ? '#e07a6a' : '#e0a15a'} strokeOpacity={0.35} />
              <circle r={active ? radius + 1.5 : radius} fill={band.id === 'severe' ? '#e07a6a' : '#e0a15a'} stroke="#071018" strokeWidth={1.2} />
            </g>
          )
        })}
      </svg>
      <div className="map-legend">
        <span className="legend-item">Hotspot size = {year} score</span>
        <span className="legend-item">Arcs = influence / tension</span>
        <span className="legend-item">Click country or hotspot</span>
      </div>
      {hover ? (
        <div className="tooltip" style={{ left: hover.x, top: hover.y }}>
          <strong>{hover.title}</strong>
          {hover.body}
        </div>
      ) : null}
    </div>
  )
}
