import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (name) => JSON.parse(readFileSync(path.join(root, 'data', name), 'utf8'))

const forces = read('forces.json').forces
const links = read('links.json').links
const bottlenecks = read('bottlenecks.json').bottlenecks
const events = read('events.json').events
const sources = read('sources.json').sources
const regions = read('regions.json')
const changelog = read('changelog.json').entries
const methodology = read('methodology.json')

const forceIds = new Set(forces.map((force) => force.id))
const linkIds = new Set(links.map((link) => link.id))
const sourceIds = new Set(sources.map((source) => source.id))
const hotspotIds = new Set(regions.hotspots.map((hotspot) => hotspot.id))
const errors = []

if (forces.length !== 10) errors.push(`Expected 10 forces, found ${forces.length}`)
if (links.length !== 27) errors.push(`Expected 27 links, found ${links.length}`)
if (bottlenecks.length !== 8) errors.push(`Expected 8 bottlenecks, found ${bottlenecks.length}`)
if (sources.length !== 40) errors.push(`Expected 40 linked sources, found ${sources.length}`)
if (methodology.honorable.length !== 5) errors.push('Expected 5 honorable mentions')
if (changelog.length < 1) errors.push('Changelog is empty')

for (const force of forces) {
  if (force.values.length !== 5) errors.push(`${force.id} needs 5 yearly values`)
  if (force.valueBasis.length !== 5) errors.push(`${force.id} needs 5 valueBasis rows`)
  for (const id of force.sourceIds) if (!sourceIds.has(id)) errors.push(`${force.id} unknown source ${id}`)
}

for (const link of links) {
  if (!forceIds.has(link.from) || !forceIds.has(link.to)) errors.push(`Link ${link.id} has unknown force`)
}

for (const event of events) {
  for (const id of event.forceIds) if (!forceIds.has(id)) errors.push(`Event ${event.id} unknown force ${id}`)
  for (const id of event.linkIds) if (!linkIds.has(id)) errors.push(`Event ${event.id} unknown link ${id}`)
  for (const id of event.sourceIds) if (!sourceIds.has(id)) errors.push(`Event ${event.id} unknown source ${id}`)
}

for (const arc of regions.arcs) {
  if (!hotspotIds.has(arc.from) || !hotspotIds.has(arc.to)) errors.push(`Arc ${arc.id} has unknown hotspot`)
}

if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}

console.log(`Validated ${forces.length} forces, ${links.length} links, ${bottlenecks.length} bottlenecks, ${events.length} events, ${sources.length} sources.`)
