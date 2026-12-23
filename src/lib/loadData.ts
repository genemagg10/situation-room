import type { Dataset } from '../types'

const base = import.meta.env.BASE_URL

async function readJson<T>(path: string): Promise<T> {
  const res = await fetch(`${base}${path}`)
  if (!res.ok) throw new Error(`Failed to load ${path}: ${res.status}`)
  return res.json() as Promise<T>
}

export async function loadDataset(): Promise<Dataset> {
  const [
    meta,
    forcesFile,
    linksFile,
    bottlenecksFile,
    eventsFile,
    regionsFile,
    changelogFile,
    methodology,
    sourcesFile,
  ] = await Promise.all([
    readJson<Dataset['meta']>('data/meta.json'),
    readJson<{ years: string[]; forces: Dataset['forces'] }>('data/forces.json'),
    readJson<{ links: Dataset['links'] }>('data/links.json'),
    readJson<{ intro: string; caption: string; bottlenecks: Dataset['bottlenecks'] }>('data/bottlenecks.json'),
    readJson<{ disclaimer: string; events: Dataset['events'] }>('data/events.json'),
    readJson<{ countries: Dataset['countries']; hotspots: Dataset['hotspots']; arcs: Dataset['arcs'] }>('data/regions.json'),
    readJson<{ entries: Dataset['changelog'] }>('data/changelog.json'),
    readJson<Dataset['methodology']>('data/methodology.json'),
    readJson<{ sources: Dataset['sources'] }>('data/sources.json'),
  ])

  return {
    meta,
    forces: forcesFile.forces,
    years: forcesFile.years,
    links: linksFile.links,
    bottlenecks: bottlenecksFile.bottlenecks,
    bottleneckIntro: bottlenecksFile.intro,
    bottleneckCaption: bottlenecksFile.caption,
    events: eventsFile.events,
    eventsDisclaimer: eventsFile.disclaimer,
    countries: regionsFile.countries,
    hotspots: regionsFile.hotspots,
    arcs: regionsFile.arcs,
    changelog: changelogFile.entries,
    methodology,
    sources: sourcesFile.sources,
  }
}

export function assetUrl(path: string): string {
  return `${base}${path}`
}
