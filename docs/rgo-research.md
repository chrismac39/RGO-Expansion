# Fruit-location RGO research workflow

The research workflow prepares evidence and reviewable RGO candidates for
every location in [the fruit-location inventory](../decisions/fruit-location-review.md).
It never changes an assignment in game files. Candidate suggestions are
discovery leads, not historical conclusions.

The current working inventory contains 769 effective `fruit` locations for
its documented EU5 1.4.9, Historical RGOs - Global 1.4.0, and Just Goods 1.1.0
baseline. It remains the active review for project planning. A separate
inventory has now been generated from the refreshed installed source stack
below for comparison; the existing working review remains unchanged. This
does not change the design document's stated target game version. Historical
RGOs - Global establishes the fruit-location set; it is not a source of
candidate goods.

On 2026-12-17, the installed source stack was checked and found synchronized
with Steam (`NeedsUpdate=0`, `NeedsDownload=0`). It consists of EU5 1.4.10,
Historical RGOs - Global 1.4, Just Goods 1.1.0, and the English geography
localization shipped with EU5 1.4.10. Steam's installed EU5 build ID is
27086590. The Workshop items' installed manifests match their latest
timestamps: 2026-11-25 for Historical RGOs - Global and 2026-11-29 for Just
Goods. The local research configuration points to the installed EU5 and Just
Goods goods definitions. Current source fingerprints are:

| Input | Current version / fingerprint |
| --- | --- |
| EU5 map | 1.4.10; `in_game/map_data/location_templates.txt` SHA-256 `e2aa09feeb4416a0599b0b39b225c533e2e5b2dfb4f99ea778f7ea99a203af61`; `definitions.txt` SHA-256 `9a9df23e4415e9d450db7d015231708540d151285017bb5b8aca61cadf2ed265` |
| EU5 raw goods | 1.4.10; `in_game/common/goods/` tree SHA-256 `010ec9bcac96189a0f24c85cbdd34740ed9ef32e51bd915c5d1d98d662359f88` (6 files) |
| Historical RGOs - Global map | Workshop 3602513956, version 1.4 (metadata supports 1.4.0), updated 2026-11-25; `in_game/map_data/location_templates.txt` SHA-256 `381c327a92645c0ac8bc202b1c7aed64b0aa084c1ec03bd4691e2301586c7d9b` |
| Historical RGOs - Global source | Installed Workshop manifest `9186995408435366040`; source-tree SHA-256 `63baa1aca8d199c6f007d62f846d3e91c99beeb943f24a6e053cd0cf56a649a8` (5 files) |
| Just Goods source | Workshop 3785316314, version 1.1.0, updated 2026-11-29; installed Workshop manifest `128299940889447788`; source-tree SHA-256 `6a2d2282eccd50fd18968026ff368054997ace4d17df30de9a472e041323ca8f` (1,039 files) |
| Just Goods raw goods | `in_game/common/goods/` tree SHA-256 `ea4c6b15529a5107a5800f2a6f26f137743b1850432ef434293ee508791ef43c` (8 files) |
| EU5 English location names | `location_names/location_names_l_english.yml` SHA-256 `dfe51d8ddafde62910d80f2e1aebc11a311bc76ac94d76dc3150d1efd54af44e` |
| EU5 English province names | `province_names_l_english.yml` SHA-256 `88a5fd7198599b16a47c62c25299fb4d758f2c5ec09c64e0a46e46c2dd9bd8d4` |
| EU5 English area names | `area_l_english.yml` SHA-256 `0a968593fe99d946eb52551524bb205fd10eaba528877c92ee36466524895141` |
| EU5 English region names | `region_names_l_english.yml` SHA-256 `a10b2f0d60e45203a3d5b945829052400cc82f9e9b039121fb45bd6d7fbdabc0` |

Tree fingerprints use ordinally sorted slash-separated relative paths and
SHA-256 over each UTF-8 path, a NUL byte, raw file bytes, and a NUL byte;
nested `.git` directories are excluded.

The new [EU5 1.4.10 inventory](../decisions/fruit-location-review-1.4.10.md)
and [comparison report](../decisions/fruit-location-review-comparison-1.4.10.md)
are generated from this installed source stack. The effective fruit set still
contains 769 locations: no locations were added or removed. One shared
location, Wathaurong, has a climate change from `cold_semi_arid` to `oceanic`.
The Just Goods audit counts 1,197 startup setter statements targeting 1,197
locations, versus the previous inventory's 1,198 statements targeting the
same 1,197 IDs. One Just Goods setter assigns `gunflint` to `angelholm`, which
is absent from both installed location maps and EU5 definitions; it does not
affect the effective inventory. Startup assignments are split between
`common/on_action/` and `common/scripted_effects/*_rgo_effects.txt`; both
layers were followed. Review the comparison before making final RGO
assignments.

## Local setup

Install the project's development dependencies with `npm install`. Configure
the installed EU5 game directory and local Just Goods source directory in the
ignored `.local/rgo-research.json` file. Start from the tracked
[`rgo-research.local.example.json`](../config/rgo-research.local.example.json)
template and replace its placeholder paths.

The game path must be the `game` directory containing `in_game`; the Just Goods
path must contain its raw-material definition `.txt` files. The Global map
path is also required by `npm run build:mod` and must point to the installed
mod's `in_game/map_data/location_templates.txt`. Alternatively, set
`EU5_GAME_PATH` and `JUST_GOODS_GOODS_PATH`, or pass `--game-path` and
`--just-goods-goods-path` for the research workflow. Machine-specific paths
and API cache data remain under ignored `.local/`.

## Three-stage workflow

1. Run `npm run rgo:research -- resolve`. The default input is the full
   769-location decision inventory. The resolver reads each location's region,
   area, and province from the installed game's
   `in_game/map_data/definitions.txt`, then queries Wikidata for geographic
   place candidates and their Wikipedia sitelinks. It writes:
   - `reports/rgo-research/pilot-resolution.json`
   - `reports/rgo-research/pilot-resolution.md`
   - `reports/rgo-research/pilot-resolution.csv`
2. Review every location and candidate in the CSV. Set `correct` to `TRUE` for
   one confirmed place candidate per location; leave all candidates `FALSE`
   when uncertain. The tool does not automatically choose a place.
3. Run `npm run rgo:research -- discover`. This checks exact-title availability
   for locally linked Wikipedia pages, falling back to linked English
   Wikipedia only when no local page is linked. Wikipedia existence checks are
   batched by language, with at most 50 titles per request. It also checks
   Grokipedia using the English Wikipedia title when available, or the
   resolved place label otherwise. Grokipedia's public page route is tried
   first; its public search page is used only as a fallback, and a result is
   accepted only when its title exactly matches. The workflow does not use
   Grokipedia's internal API. The discovery pass writes
   `reports/rgo-research/pilot-discovery.json` and a page-availability
   Markdown report, and caches discovered Grokipedia HTML for the next stage.
4. Run `npm run rgo:research -- research`. It reads the discovery JSON, fetches
   Wikipedia revision content in batches of at most 50 titles, and extracts
   history, economy, agriculture, trade, and industry sections. The workflow
   records page and section citations plus numeric year signals, and matches
   configured RGO aliases. Grokipedia content is read from the cached public
   page discovered in the previous stage.
5. Review the generated JSON, Markdown, and
   `reports/rgo-research/pilot-research.rgo-review.csv`. The CSV includes a
   row for every researched location, including locations with no keyword
   matches. Every `valid_rgo` value starts `FALSE`.

Use `--output path.json` to select another report name. The resolution
`discover` command accepts `--resolution path.json` and `--review path.csv`;
`research` accepts `--discovery path.json`. Paths are resolved from the
repository root. To resolve the provisional tuber review, pass
`--input decisions/tuber-location-review.md`. For another custom subset, pass
`--input locations.json` to `resolve`; provide an array of objects with stable
`id`, `englishName`, and `context` strings.

The current tuber review inventory contains the 216 effective-start Legumes
locations in the user's 24 selected regions, including 45 in Brazil, four in
Bengal, and 17 each in Indochina and South China. Its RGO layers are shown
explicitly; the ten provisional tuber preview handoffs are excluded. Of the
216 candidates, 80 reviewed tuber placements are in the Phase 1 package, 98
retain Legumes, and 38 blank proposals remain unassigned.

## Candidate goods and preference

Selectable candidates are only:

- Raw-material goods defined by installed vanilla EU5.
- Raw-material goods defined by the local Just Goods source.
- The planned RGO Expansion goods configured in
  `config/rgo-research-crops.json`: Africa orchard, America tropical orchard,
  Asia tropical orchard, banana, citrus orchard, coconut, date palm, Eurasia
  stone-fruit orchard, Eurasia temperate orchard, grapes, mango,
  Mediterranean orchard, pineapple, tamarind, cassava, taro, and sweet potato.
  The tuber inventory is the source for reviewed Phase 1 tuber placements;
  blank proposals are not emitted as assignments.

Generic `fruit` is always excluded. Historical RGOs - Global, RGO Harmony, and
other mods are not candidate sources. The candidate preference order is:

1. Planned RGO Expansion fruit or tuber good.
2. Existing vanilla or Just Goods raw material with a positive EU5 `food`
   output.
3. Any other available vanilla or Just Goods raw material.

The EU5 `food` output is only a mechanical preference signal; it is not proof
that a good was historically consumed or cultivated at a particular location.
Keyword occurrence counts also do not establish suitability. The report and
CSV include candidate source, preference tier, and food output so these
signals remain visible during review. If the same good ID occurs in both
source catalogs, its Just Goods definition supplies the food-output value used
for ranking, while both source names remain visible.

## Historical interpretation

EU5's starting date is 1337. Numeric years earlier than 1337 are surfaced as
signals, alongside 1300–1899 year signals, but the tool does not infer a crop's
historical range from them. Review the cited passages for crop-specific,
location-specific evidence and distinguish a local claim from a regional one.
Modern cultivation is not evidence for the 1337 starting RGO.

For American locations, evaluate cultivation and use before sustained
European contact separately from later crop diffusion. For Sub-Saharan
locations, do not assume that a crop mention justifies an orchard RGO at the
territorial scale represented by EU5. A suitable non-fruit food or other
raw-material RGO may be preferable. Evidence from a later period or from a
nearby location should be explicitly treated as uncertain.

The configured keywords are literal matches in selected Wikipedia and
Grokipedia article sections. Wikidata resolves place names and linked
Wikipedia articles; Grokipedia lookup uses its public pages, not its internal
API. This workflow does not perform semantic classification. Coverage and
historical detail vary by source and article. A missing match is not evidence
that a good was absent.

Wikipedia excerpts are attributed to the linked page and revision in the
report. Wikipedia text is available under CC BY-SA; retain attribution and
follow the applicable license terms if redistributing excerpts. Grokipedia
content is AI-generated: treat its claims as leads and verify them against
its linked references. Grokipedia material is subject to the SpaceXSI
Community License Agreement, and some material may also be CC BY-SA. Check
the applicable terms and permissions before redistributing any excerpts.

## Other commands and source notes

- `npm test` runs the focused research workflow tests.
- `npm run typecheck` checks the TypeScript scripts and tests.
- `npm run rgo:research:index` regenerates the country administrative-scale
  hints in `config/rgo-research-admin-scales.json`.
- Successful API responses are cached in ignored
  `.local/rgo-research/api-cache.json`; successful public-page responses and
  404 responses are cached there as well. Wikimedia requests use a
  project-identifying User-Agent, a shared cap of three in-flight requests,
  and a minimum 300 ms between request starts (at most 200 starts per minute).
  They also use API batching and `maxlag=10`; maxlag responses trigger a
  shared cooldown and exponential backoff that honors `Retry-After`. See the
  [Wikimedia rate limits](https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits)
  and [API etiquette](https://www.mediawiki.org/wiki/API:Etiquette/en).
  Grokipedia requests use public page/search routes only and remain serial,
  with at least one second between requests; its `robots.txt` disallows
  `/api/`.

Vanilla game files are read-only inputs. The research scripts read map
definitions and raw-material definitions but never copy or modify them.
Generated reports are local review artifacts and are not source decisions.
