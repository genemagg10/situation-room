export type Category = 'Geopolitics' | 'Macro & Markets' | 'Technology' | 'Society & Resources'
export type Filter = 'All' | Category
export type EdgeType = 'Accelerates' | 'Constrains' | 'Triggers'
export type Strength = 'High' | 'Medium'
export type ViewId = 'room' | 'network' | 'timeline' | 'bottlenecks' | 'events' | 'changelog' | 'method'
export type ScoreLabel = 'market-implied' | 'analyst consensus' | 'our estimate'

export interface ValueBasis {
  year: string
  label: ScoreLabel
  note: string
}

export interface Stage {
  stage: string
  window: string
  detail: string
}

export interface Force {
  id: string
  rank: number
  short: string
  name: string
  cat: Category
  metric: string
  basis: string
  scoreKind: string
  values: number[]
  valueBasis: ValueBasis[]
  peak: string
  driver: string
  now: string
  moreLikely: string
  lessLikely: string
  catalysts: string[]
  dampeners: string[]
  breakdownTitle: string
  breakdown: Stage[]
  sources: string
  sourceIds: string[]
  regionIds: string[]
}

export interface Link {
  id: string
  from: string
  to: string
  type: EdgeType
  strength: Strength
  mech: string
}

export interface Bottleneck {
  id: string
  rank: number
  name: string
  short: string
  score: number
  tier: string
  window: string
  why: string
  evidence: string
  signals: string[]
  links: string[]
  forceIds: string[]
  proxy: string
  sourceIds: string[]
}

export interface Source {
  id: string
  title: string
  site: string
  date?: string
  href: string
}

export interface WorldEvent {
  id: string
  date: string
  dateLabel: string
  precision: string
  status: 'occurred' | 'watch'
  title: string
  summary: string
  forceIds: string[]
  honorableIds?: string[]
  bottleneckIds?: string[]
  linkIds: string[]
  shift: string
  sourceIds: string[]
  sourceNote: string
}

export interface CountryRegion {
  id: string
  name: string
  forceIds: string[]
  honorableIds?: string[]
  regionIds: string[]
}

export interface Hotspot {
  id: string
  name: string
  kind: string
  lat: number
  lng: number
  forceIds: string[]
  honorableIds?: string[]
  summary: string
}

export interface GeoArc {
  id: string
  from: string
  to: string
  forceIds: string[]
  linkIds: string[]
  label: string
}

export interface ChangelogEntry {
  id: string
  weekOf: string
  title: string
  summary: string
  changes: { kind: string; text: string }[]
  forceIds: string[]
  sourceNote: string
}

export interface Honorable {
  id: string
  name: string
  why: string
  evidence: string
}

export interface TensionBand {
  min: number
  max: number
  id: string
  label: string
}

export interface Meta {
  title: string
  shortTitle: string
  subtitle: string
  asOf: string
  asOfLabel: string
  feedStatus: string
  feedStatusLabel: string
  classification: string
  overview: string
  scoreNote: string
  hormuzCallout: { lead: string; body: string }
  timelineNote: string
  years: string[]
  horizons: Record<string, { label: string; years: string[] }>
  categories: Category[]
  metrics: { value: string; label: string; detail: string; basis: string }[]
  tensionBands: TensionBand[]
  tensionNote: string
  defaultYear: string
  defaultForceId: string
  defaultBottleneckId: string
  views: { id: ViewId; label: string }[]
}

export interface Methodology {
  asOf: string
  summary: string
  selection: { label: string; value: string }[]
  scoreRules: string[]
  honorable: Honorable[]
  namedSourcesWithoutUrl: string[]
}

export interface Dataset {
  meta: Meta
  forces: Force[]
  years: string[]
  links: Link[]
  bottlenecks: Bottleneck[]
  bottleneckIntro: string
  bottleneckCaption: string
  events: WorldEvent[]
  eventsDisclaimer: string
  countries: CountryRegion[]
  hotspots: Hotspot[]
  arcs: GeoArc[]
  changelog: ChangelogEntry[]
  methodology: Methodology
  sources: Source[]
}

export type Selection =
  | { kind: 'force'; id: string }
  | { kind: 'hotspot'; id: string }
  | { kind: 'country'; id: string }
  | { kind: 'event'; id: string }
  | { kind: 'bottleneck'; id: string }
  | { kind: 'link'; id: string }
