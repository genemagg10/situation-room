import type { Dataset, Force, Link, TensionBand } from '../types'

export function forceById(data: Dataset, id: string): Force | undefined {
  return data.forces.find((force) => force.id === id)
}

export function yearIndex(data: Dataset, year: string): number {
  const index = data.years.indexOf(year)
  return index < 0 ? 0 : index
}

export function scoreAt(force: Force, data: Dataset, year: string): number {
  return force.values[yearIndex(data, year)] ?? force.values[0]
}

export function basisAt(force: Force, year: string) {
  return force.valueBasis.find((item) => item.year === year) ?? force.valueBasis[0]
}

export function bandFor(score: number, bands: TensionBand[]): TensionBand {
  return bands.find((band) => score >= band.min && score <= band.max) ?? bands[bands.length - 1]
}

export function linksFor(data: Dataset, forceId: string): { upstream: Link[]; downstream: Link[] } {
  return {
    upstream: data.links.filter((link) => link.to === forceId),
    downstream: data.links.filter((link) => link.from === forceId),
  }
}

export function eventsForForce(data: Dataset, forceId: string) {
  return data.events.filter((event) => event.forceIds.includes(forceId))
}

export function peakForce(data: Dataset, year: string): Force {
  return data.forces.reduce((best, force) => (scoreAt(force, data, year) > scoreAt(best, data, year) ? force : best))
}

export function avg(a: number, b: number): number {
  return Math.round((a + b) / 2)
}

export function horizonScores(force: Force) {
  return {
    near: avg(force.values[0], force.values[1]),
    medium: force.values[2],
    long: avg(force.values[3], force.values[4]),
  }
}

export function sourceById(data: Dataset, id: string) {
  return data.sources.find((source) => source.id === id)
}

export function formatClock(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date)
}

export function catColor(cat: string): string {
  if (cat === 'Geopolitics') return '#e0a15a'
  if (cat === 'Macro & Markets') return '#7eb6d9'
  if (cat === 'Technology') return '#7dcea0'
  return '#c9a0dc'
}
