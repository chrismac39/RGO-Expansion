# RGO Expansion

RGO Expansion is the source repository for a single EU5 mod combining fruit,
orchard, and tuber goods. It defines 18 custom raw-material goods: 15 fruit and
orchard goods plus cassava, taro, and sweet potato.

The Phase 1 release applies 1,041 starting RGO assignments: 961 fruit and
orchard assignments (759 reviewed assignments, 18 additional location
overrides, and 184 effective Wine-to-Grapes conversions) plus 80 reviewed
tuber assignments (38 Cassava, 34 Taro, and eight Sweet Potato). The tuber
review leaves 98 locations as Legumes and 38 newly inventoried candidates
unreviewed; those locations and ten earlier provisional handoffs receive no
tuber assignment. Version 0.2.1 adds the rural Vineyard Village and urban
Vintner buildings. Each has one Grapes-to-Wine production method that outputs
1 Wine per building level without output modifiers; matching building levels
are added at game start where Wine RGOs are converted to Grapes. Each level
consumes 0.75 Grapes, leaving 25% of matching unmodified RGO output available
for food markets.

See the [synthesis design](docs/RGO-Synthesis-Design.md),
[tuber design](docs/RGO-Tubers-Design.md),
[tuber location review](decisions/tuber-location-review.md),
[asset workflow](docs/assets.md), and
[research workflow](docs/rgo-research.md) before changing these materials.
The Workshop page and change notes describe the combined mod. See the
[Workshop publishing guide](docs/workshop-publishing.md) for the explicit CMT
publish workflow; build, validation, and CMT preparation never upload.

## Dependencies and load order

The mod is designed for a vanilla EU5 map with Historical RGOs - Global and
Just Goods. Just Goods requires Community Mod Framework (CMF). There is no
separate Just Tubers dependency; all three tuber goods are part of this mod.
Load RGO Expansion after Historical RGOs - Global and Just Goods.

## Build and validate

The repository tracks source definitions, decisions, localization, original
artwork and game-ready DDS files, Workshop materials, and game-content files.
The build refreshes generated source and assembles the complete package under
ignored `dist/rgo_expansion/`. The vanilla-derived Lancaster event override is
generated only in that package. No upstream source snapshots are bundled.

A clean checkout needs an installed EU5 copy and installed Historical RGOs -
Global and Just Goods sources. Copy
`config/rgo-research.local.example.json` to the ignored
`.local/rgo-research.json` and set the local paths before building.

```sh
npm run build:mod
npm run validate:mod
npm test
npm run typecheck
```

Install the assembled `dist/rgo_expansion` folder as one mod and enable it
after its required dependencies. Start a fresh campaign to apply all reviewed
fruit, orchard, and tuber assignments. Existing saves will not receive these
initial assignments.

For local visual inspection, the explicit provisional preview adds the ten
early tuber handoffs (four Cassava and six Taro) on top of the 80 approved
tuber assignments without changing the decision file; Maiana Atoll remains
Coconut. This overwrites `dist/rgo_expansion` with preview assignments. Rebuild
with the default command to restore the release package.

```sh
npm run build:mod:tuber-preview
npm run validate:mod:tuber-preview
```

## Research and contribution

The RGO research workflow supports the 769-location fruit inventory and the
separate provisional tuber location review. It creates place-resolution and
historical-evidence reports for human review; it does not change game
assignments. See [the research workflow](docs/rgo-research.md).

Use installed EU5 files as the source of truth for game syntax and definitions.
Treat vanilla files as read-only, follow `.editorconfig` for game-content
encoding, document location decisions, and validate the final assembled mod
before release.
