# Data files

The situation room renders entirely from JSON in `data/`. Weekly reviews should change these files only. Do not invent numbers, sources, or events. Keep every score's label: `market-implied`, `analyst consensus`, or `our estimate`.

After editing, run `npm run validate` and `npm run build`. A push to `main` rebuilds GitHub Pages.

## Files

| File | Role |
| --- | --- |
| `data/meta.json` | Title, as-of date, overview, years, tension bands, view labels |
| `data/forces.json` | The Top 10 forces, yearly series, deep-dive text |
| `data/links.json` | Force-to-force cause-and-effect links |
| `data/bottlenecks.json` | AI bottleneck watchlist |
| `data/events.json` | Curated dated event log |
| `data/regions.json` | Map countries, hotspots, and geographic arcs |
| `data/changelog.json` | Weekly "what changed" entries |
| `data/methodology.json` | Selection notes and honorable mentions |
| `data/sources.json` | Linked sources from the analysis |

## Add or modify a force

1. Edit `data/forces.json`.
2. Keep `id` stable. Other files point at it.
3. `values` must have one number per year in `years` (`2027`, `2028`, `2030`, `2032`, `2035`).
4. `valueBasis` must have one row per year with `label` and `note`.
5. Update `rank` if the order changes.
6. Add or retarget links in `data/links.json`.
7. Add map coverage in `data/regions.json` (`forceIds` on countries, hotspots, arcs).
8. Add a changelog entry.

Required force fields: `id`, `rank`, `short`, `name`, `cat`, `metric`, `basis`, `scoreKind`, `values`, `valueBasis`, `peak`, `driver`, `now`, `moreLikely`, `lessLikely`, `catalysts`, `dampeners`, `breakdownTitle`, `breakdown`, `sources`, `sourceIds`, `regionIds`.

Categories: `Geopolitics`, `Macro & Markets`, `Technology`, `Society & Resources`.

## Add or modify a link

1. Add an object to `data/links.json` → `links`.
2. `id` should be unique, usually `from-to`.
3. `from` and `to` must be force ids.
4. `type` is `Accelerates`, `Constrains`, or `Triggers`.
5. `strength` is `High` or `Medium`.
6. `mech` is the one-sentence mechanism shown on hover and in the panel.
7. If the link is geographic, add or update an arc in `data/regions.json`.

## Add or modify an event

1. Add an object to `data/events.json` → `events`.
2. Use only dated items that have a real source. Put the citation in `sourceIds` and/or `sourceNote`.
3. `status` is `occurred` or `watch`.
4. `forceIds` lists the forces the event affects.
5. `linkIds` lists relationships it shifted. Use ids from `data/links.json`.
6. `shift` says what changed, without inventing a new probability.
7. Keep `"curated": true` and the disclaimer. This feed is not a live wire.

## Add a weekly changelog entry

1. Insert a new object at the **top** of `data/changelog.json` → `entries`.
2. Set `weekOf` to the review date (`YYYY-MM-DD`).
3. Summarize score, link, event, or bottleneck changes. Do not rewrite older entries except to fix a factual error.
4. Update `asOf` / `asOfLabel` in `data/meta.json` and the matching dates in forces, bottlenecks, events, and methodology.

## Bottlenecks, regions, sources

- Bottleneck `score` is a 1–10 durability estimate. Keep `forceIds` aligned with the named `links`.
- Region coordinates are display anchors for places named in the analysis. They are not new analytic scores.
- Add a source to `data/sources.json` only when you have the real URL. If the analysis names a source without a URL, list the name in `methodology.namedSourcesWithoutUrl` instead of inventing a link.

## Tension readout

The ops "threat level" is the force's own score for the selected year, banded in `meta.tensionBands`. It is not a separate model.
