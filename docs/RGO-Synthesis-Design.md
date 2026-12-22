# RGO - Synthesis Phase 1 design

## Status and scope

This document records the Phase 1 design described in the RGO Synthesis
Workshop draft, its implementation status, and the remaining compatibility and
production-chain questions. The approved fruit and orchard assignments and 80
reviewed tuber placements are implemented in RGO Expansion. Cassava, taro, and
sweet potato are integrated as raw-material goods; 38 additional tuber
candidates remain unreviewed and unchanged. The
in-game playtest exposed a startup-order
collision at Qalyub: Just Goods' Limestone setter ran after the regular RGO
Expansion Citrus assignment. The generated package now reapplies every fruit
and orchard assignment that conflicts with an installed Just Goods
startup setter through a post-lobby finalizer. A fresh-campaign playtest
confirmed the fruit fix: Qalyub shows the upstream Limestone on the
country-selection screen, then switches to Citrus after the campaign starts.
A fresh-campaign playtest of the new tuber placements remains required before
publishing. Broader economic balancing remains outside Phase 1.

## Vanilla-content modding permission

The project maintainer reports that PDX Tinto permits using, altering, and
modifying vanilla EU5 files and images for modding purposes, including
redistribution of modified or derived content as part of EU5 mods on the
Steam Workshop. The quoted permission, its Discord provenance, and the
maintainer's redistribution-scope confirmation are recorded in the
[Phase 1 release decisions](../decisions/phase-one-release.md). This scope
does not extend to third-party mod assets or uses outside EU5 modding.

Permission does not change repository handling: installed vanilla files remain
read-only. Implement changes as maintained mod patches or overrides, and
reference vanilla assets through supported game mechanisms rather than editing
the game installation or copying vanilla files into this repository.

## Release phases

The mod is organized in two phases:

1. **Phase 1 — Simple RGO placement (complete).** Establish the planned RGO
   categories and their geographic placement. This release is deliberately
   limited to RGO placement; it does not depend on the agricultural buildings,
   production methods, or crop-development mechanics proposed below.
2. **Phase 2 — Agricultural systems.** Implement the broader agricultural
   system, including buildings and production methods for development,
   secondary cultivation, and specialization. The Phase 2 scope will require
   its own technical validation, balancing, and in-game testing.

The detailed agricultural-development proposal below is a foundation for
Phase 2, not a Phase 1 release requirement. Phase 1's approved roster and
assignments are recorded in the [release decisions](../decisions/phase-one-release.md).

Version 0.2.1 implements one narrow part of Phase 2: the rural Vineyard
Village and urban Vintner buildings, each with a single Grapes-to-Wine
production method. Their game-start levels match the Wine RGO levels at
locations converted to Grapes. The broader agricultural-development proposal
in [Agricultural development and
diversification](#agricultural-development-and-diversification) remains
design work.

The former Concordia `rgo-synthesis` profile targeted EU5 1.4.5 and reused
RGO Harmony's compatibility payload unchanged. This standalone repository
now defines 18 custom raw goods and applies 1,041 game-start RGO assignments:
961 fruit and orchard assignments (759 reviewed assignments, 18 additional
location overrides, and 184 effective Wine-to-Grapes conversions), plus 80
reviewed tuber placements; it does not import that compatibility payload.
Beyond the Vineyard Village and Vintner, new cultivation systems,
consolidation rules, and broader production changes remain out of scope.
RGO Expansion is intended to replace Fruits Expanded integration in the
playset; Fruits Expanded is not a dependency.

## Objective and design rationale

Develop a standalone agricultural RGO overhaul that improves historical
geographic representation while reducing unnecessary commodity granularity.
RGOs should represent distinct agricultural systems, economic activities, or
historically meaningful geographic differences—not every botanical species.
The intended timeframe is 1337–1836, including the Columbian Exchange and
subsequent crop spread between the Old and New Worlds.

The design responds to two issues with vanilla EU5:

- Generic `fruit` is unusually abstract compared with foodstuffs such as
  wheat, maize, potatoes, and rice, whose RGOs distinguish climate and
  geographic origin.
- Some vanilla RGOs are anachronistic for the game's timeframe, assigning
  specialized, developed agricultural activity to places where it was not
  historically significant. RGOs remain useful abstractions of agricultural
  potential and historical output, but their assignments should reflect that
  distinction.

The design also responds to Fruits Expanded's species-level granularity:

- It adds more botanical granularity than the broader RGO system supports,
  such as separate apple and pear varieties and separate plums, peaches, and
  cherries.

Cassava, taro, and sweet potato are integrated into this mod as separate goods.
Their 80 reviewed starting location assignments are implemented; later crop
diffusion and 38 additional unreviewed candidates remain out of scope. See the
[tuber design](./RGO-Tubers-Design.md) and
[tuber location review](../decisions/tuber-location-review.md).

Synthesis therefore groups related fruit crops into economically meaningful
categories while separately representing distinctive fruit crops and Old
World / New World agricultural origins.

## Agricultural development and diversification

The project is intended to grow beyond geographically accurate primary RGO
placement into a limited system for agricultural development, crop
diversification, specialization, and globalization across the 1337–1836
campaign. Its core distinction from Fruits Expanded is **economic depth, not
commodity quantity**.

The primary RGO represents a location's dominant agricultural resource.
Buildings, advances, and production methods represent how that resource is
cultivated and which additional crops are produced. Regional orchard RGOs
remain viable agricultural systems throughout the campaign, not temporary
placeholders awaiting replacement by specialized crops.

### Regional orchard scope

The broad regional orchard categories remain central: African, Eurasian
temperate, Eurasian stone-fruit, Mediterranean, citrus, Asian tropical,
American tropical, and American temperate orchards. Each abstracts multiple
related fruits, nuts, and food-tree products into an economically meaningful
commodity. A standalone crop RGO remains appropriate only when its historical
economic significance, cultivation requirements, or geographic diffusion
cannot be adequately represented by a regional orchard, secondary cultivation,
production method, or advance.

### Selective location-specific RGO modifiers

Just Goods provides precedent for adding location modifiers to selected RGO
sites. A future RGO Expansion flavor pass may do the same where historical,
ecological, or gameplay evidence supports a distinct local advantage. These
bonuses are optional and should not be added to every fruit location for
parity; each should have a clear rationale and be balance-checked in game.
The existing Nile Delta modifier remains the Phase 1 implementation.

Distinctive crops such as mangoes, bananas, pineapples, coconuts, dates, and
grapes remain candidates for standalone RGOs where supported by historical
and gameplay evidence. Tamarind's standalone status is under review: its
cultivation may instead be represented through appropriate regional tropical
orchards. This updates the earlier Phase 1 position that treated tamarind as a
settled standalone crop.

Avoid both species-level commodity proliferation and replacing it with
excessive numbers of buildings or production methods. Prefer shared,
reusable mechanics and data-driven eligibility.

### Agricultural development and labor systems

Advances should unlock buildings that express distinct land-use, cultivation,
and labor systems. The proposal distinguishes indigenous development from
colonial agricultural reorganization:

- **Indigenous development:** a baseline native food-forest or foraging
  system, followed by advanced native agroforestry accessible without
  colonial contact or European agricultural institutions. The second tier
  improves the existing RGO and represents established management,
  propagation, and harvesting. A proposed third tier for advanced Indigenous
  societies, such as the Aztec, Maya, and Inca, represents intensive,
  diversified farming systems without treating them as monocultures or
  requiring colonial institutions. Low marketable output must not be mistaken
  for low subsistence productivity.
- **Aztec-specific Tier 4 — Chinampas:** a unique Chinampas advance would
  unlock a distinctive, high-output food-production building representing
  Aztec chinampa agriculture. This is a proposed exceptional tier, not a
  general orchard upgrade; its advance and building eligibility, placement,
  food output, and implementation need technical and historical review.

  When a location passes into a colonial nation's control, its advanced
  Indigenous agricultural tiers and associated techniques—including any
  Chinampas-specific tier or building—should be lost or disabled rather than
  transferred intact. This is intended to represent disruption from conquest,
  cultural clash, and colonial upheaval. The precise conditions and effects
  remain to be designed and technically validated.

- **Colonial development:** an initial low-productivity land regime can
  develop into independent free-labor farms or plantations requiring enslaved
  pops. Later tiers may offer large free-labor enterprises or cooperatives,
  and larger slave plantations requiring a substantial enslaved workforce.

These are proposed alternatives, not finalized EU5 definitions or balance
values. Mutually exclusive land-use buildings must not stack unrestricted
bonuses. Labor requirements must constrain production; do not grant enslaved
labor an arbitrary intrinsic efficiency bonus. Free-labor and coerced-labor
paths should both remain viable, and late-game abolition and restructuring
should be possible. Colonial governments should not use the proposed
indigenous advanced-development tiers. Verify that each restriction and
workforce requirement is technically expressible before adopting it.

### Secondary cultivation

Rural agricultural buildings should, if vanilla mechanics support them,
produce secondary fruit commodities without replacing the location's primary
RGO. For example, an American tropical orchard location could also produce
mangoes or bananas, subject to crop availability and suitability.

Prefer a small number of generic agricultural buildings with selectable
production methods over a separate building for each species. Secondary
production should use existing Synthesis or vanilla goods, be materially
below a fully developed primary RGO, require suitable climate and agricultural
advances, consume labor and potentially agricultural inputs, and be limited
to eligible rural locations with an effective production cap.

### Crop globalization and primary-RGO conversion

Players and AI may eventually convert an eligible primary orchard RGO to an
introduced commercial crop, representing landscape reorganization rather
than an automatic upgrade. Conversion should require climatic and geographic
suitability, relevant advances or infrastructure, access to the crop through
production, markets, trade, or an overlord's economic network, and meaningful
investment and establishment time.

Conversion replaces the primary RGO and should incur substantial initial
productivity loss, infrastructure or development restart costs, and delay.
It can enable greater later specialization and export profitability, but
should carry risk when market conditions change. Safeguards should prevent
repeated switching in response to short-term price changes. An optional
progression is crop access → secondary cultivation → commercial
establishment → primary-RGO conversion.

Mixed orchards and specialized agriculture should have different economic
profiles. Mixed systems represent diverse local food-tree production and
reduced dependence on one commodity; specialization concentrates production
and export potential while increasing price exposure and reorganizing or
displacing prior land use. Where feasible, distinguish subsistence food
contributions from marketable RGO output. Do not assume indigenous systems
were universally less productive per worker than colonial plantations.

### Technical validation and phased implementation

Before implementation, inspect installed vanilla EU5 definitions and working
examples for RGO-changing effects, rural building eligibility, raw-material
output, independent building commodity production, production methods,
advance gates, labor and enslaved-pop requirements, colony/overlord
relationships, market or trade access, agricultural suitability,
mutually-exclusive buildings, AI decisions, and location-level performance.
Separate confirmed vanilla functionality from mechanics that would need
custom scripting or workarounds. Validate employment, building behavior, and
economic balance before expanding the framework to more orchard categories.

This is a foundation for research and phased design, not an instruction to
implement every proposed mechanic at once. Static validation alone cannot
establish in-game behavior; identify runtime-sensitive changes for EU5
testing. These proposed buildings, production methods, and development
mechanics belong to Phase 2; Phase 1 remains the simple RGO-placement release.

## Phase 1 RGO design

### Changes from Fruits Expanded

| Synthesis category                | Fruits Expanded RGOs represented                                                                          | Design intent                                                                                             |
| --------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Africa orchards (`africa_orchard`) | Safou, baobab, marula, African star apple, and similar indigenous African tree crops | Represent indigenous African orchard and agroforestry systems without treating them as part of the Asia tropical orchard category. |
| Eurasia temperate orchards (`eurasia_temperate_orchard`) | Apples, Western Pears, Eastern Pears, Persimmons, Walnuts, Chestnuts                    | Combine temperate Eurasian orchard and managed nut-tree crops into one economic category.                  |
| Eurasia stone-fruit orchards (`eurasia_stonefruit_orchard`) | Plums, Peaches, Cherries                                                           | Combine related Eurasian stone-fruit orchard crops.                                                       |
| Mediterranean fruit orchards      | Figs, Pomegranates, Almonds, Pistachios                                                                   | Represent distinctive Mediterranean and semi-arid fruit and managed nut-tree cultivation together.        |
| Citrus orchards                   | Lemons, both Orange types, Mandarins                                                                      | Consolidate related citrus crops.                                                                         |
| Asia tropical orchards (`asia_tropical_orchard`) | Jackfruit, breadfruit, durian, rambutan, mangosteen, lychees, and similar indigenous Asian tree crops | Represent diverse Asian tropical orchards and agroforestry without individual goods for each species.      |
| America tropical orchards (`america_tropical_orchard`) | Avocado, guava, sapote, cherimoya, and similar indigenous American tree crops                  | Represent diverse tropical orchards and agroforestry of the Americas without individual goods for each species. |
| America temperate orchards (`america_temperate_orchard`) | Pawpaws, American persimmons, native plums, native crabapples, chestnuts, hickories, and similar indigenous North American fruit and nut crops | Replace generic `fruit` with a broad abstraction of Indigenous temperate fruit, nut-tree, forest-garden, and managed-grove production in appropriate North American locations. |
| Date palms                        | Date-palm agriculture                                                                                     | Represent the distinctive date-palm economy.                                                              |
| Coconuts                          | Coconut agriculture                                                                                       | Represent a distinctive tropical staple and coconut-palm economy.                                         |
| Mango                             | Mango                                                                                                     | Keep mango as a distinct crop in historically supported regions; do not subsume it into Asia tropical orchards. |
| Tamarind (`tamarind`)             | Tamarind                                                                                                  | Keep tamarind as a distinct high-value crop whose African origin, early Old World diffusion, and later expansion can be modeled explicitly. |
| Grapes                            | Grapes                                                                                                    | Replace directly extracted wine RGOs with grape cultivation; wine is manufactured from grapes through the new winery production chain. |
| Bananas                           | Bananas                                                                                                  | Keep banana as a distinct Old World tropical crop; model its spread to the Americas through the Columbian Exchange. |
| Pineapples                        | Pineapples                                                                                               | Keep pre-contact New World cultivation distinct; model its spread to the Old World through the Columbian Exchange. |

The earlier Phase 1 taxonomy kept mango, tamarind, and banana distinct for the
Old World and pineapple, cocoa, and chili distinct for the New World. The
updated proposal keeps distinctive crops as candidates where justified, but
reopens tamarind's standalone status for review. Africa orchards remain
distinct from Asia tropical orchards. Persimmons and lychees remain within
their respective broad orchard categories. Nuts are not a separate RGO;
walnuts, chestnuts, and similar managed tree crops are abstracted within the
appropriate orchard categories. This permits `eurasia_temperate_orchard`
assignments in locations whose vanilla `fruit` RGO is better understood as
significant nut cultivation than as primarily fleshy-fruit production.

The Eurasia temperate orchard artwork will be regenerated to include visible
walnuts and chestnuts alongside temperate fruits. The revised artwork should
communicate this broader orchard abstraction without implying a separate nut
good. Mediterranean orchard artwork should likewise include almonds and
pistachios alongside figs and pomegranates.

### Differences from vanilla EU5

Synthesis divides vanilla `fruit` into geographically and climatically
meaningful agricultural categories:

- Eurasia temperate orchards for continental or temperate apples, pears,
  walnuts, chestnuts, and similar managed tree crops.
- Eurasia stone-fruit orchards for regionally appropriate plums, peaches,
  and cherries.
- Mediterranean fruit orchards for figs, pomegranates, almonds, and
  pistachios.
- Citrus orchards for lemons, oranges, mandarins, and similar citrus.
- Africa orchards for indigenous African orchard and agroforestry systems.
- Asia tropical orchards for suitable tropical Asian regions.
- America tropical orchards for suitable tropical regions of the Americas.
- America temperate orchards for appropriate Indigenous North American
  fruit, nut-tree, forest-garden, and managed-grove production.
- Date palms and coconuts as distinctive agricultural systems.
- Cassava, taro, and sweet potato are separate tuber goods whose location
  assignments remain pending historical review.
- Mango as a standalone Old World crop in historically supported regions.
- Tamarind as a standalone high-value crop with its origin and diffusion
  modeled explicitly.
- Grapes as a distinct agricultural RGO replacing vanilla's directly
  extracted wine assignments; wineries manufacture wine from grapes.
- Bananas as an Old World crop, with Columbian Exchange introduction to the
  Americas.
- Pineapples as a New World crop, with subsequent Columbian Exchange
  introduction to the Old World.

The specific locations and their final RGO assignments require a separate
geographic review; these categories do not by themselves authorize a
location-by-location change.

## Food-output balancing direction

The grouped Eurasian orchard RGOs should provide more food than the
standalone prestige-fruit RGOs and the broad `africa_orchard` and
`america_tropical_orchard` categories. This is a starting-date abstraction of
differences in agricultural intensity, orchard management, and supporting
production systems rather than a claim that the represented African or
American societies lacked agriculture.

`asia_tropical_orchard` is the exception among the broad regional orchard
categories: its food output should be comparable to the grouped Eurasian
orchards. It represents highly productive tropical cultivation and
agroforestry supporting a wide variety of fruit crops.

Later events or decisions associated with the Columbian Exchange should allow
appropriate African and American orchard systems to improve their food
productivity as crop exchange and more intensive agricultural management
develop. The exact starting outputs, improved outputs, progression mechanics,
and balance values remain intentionally undecided.

## Crop diffusion and specialization — Phase 2 direction

The earlier design proposed player-facing RGO-switching options and scripted
AI events for historically plausible crop diffusion, including Old World
orchards entering suitable New World locations, Columbian Exchange crop
transfers, and colonial plantation crops such as pineapple or mango. This
remains relevant as historical context for Phase 2, but the updated
[agricultural-development proposal](#agricultural-development-and-diversification)
supersedes it as the system design: crop access, secondary cultivation, and
commercial establishment may precede primary-RGO conversion. Player and AI
behavior should follow the same eligibility principles and avoid overwriting
historically important RGOs without meaningful conditions. Exact triggers,
effects, pacing, and AI weighting require validation against installed vanilla
definitions before Phase 2 implementation.

### America tropical orchard placeholder policy

For some New World locations, especially in Cuba, surviving evidence does not
support assigning a specific pre-colonial orchard or cash crop with confidence.
This uncertainty should not be described as proof that Indigenous communities
had no agriculture. Where a location later became strongly oriented toward
fruit or cash-crop production under colonial rule,
`america_tropical_orchard` may serve as a broad starting abstraction for
mixed cultivation, agroforestry, agricultural potential, or incomplete
location-specific evidence.

These assignments also act as design signals for the crop-diffusion system:
they identify locations where the player or scripted AI may later replace the
broad orchard RGO with a historically and climatically appropriate plantation
monoculture or other specialized cash crop. The initial placeholder does not
authorize an automatic conversion; later specialization must still satisfy
the switching system's contact, timing, ownership, climate, market, and cost
conditions.

## Playset and compatibility baseline

This version uses vanilla EU5's map and location set as its baseline; More
Locations is intentionally not a dependency. The planned upstream requirements
and load order are:

1. Community Mod Framework (required by Just Goods)
2. Historical RGOs - Global
3. Just Goods
4. RGO Expansion

The initial design targeted Just Goods 1.1 and EU5 1.4.5. The current build was
checked against installed EU5 1.4.10, Historical RGOs - Global 1.4, and Just
Goods 1.1.0 sources. Just Goods requires Community Mod Framework, making CMF a
transitive dependency of RGO Expansion. RGO Expansion uses
startup overrides rather than replacing location templates and should load
after Just Goods. Fresh-campaign behavior, including the post-lobby Qalyub
override, was confirmed in the in-game playtest.
RGO Expansion takes Fruits Expanded's place, and Fruits Expanded should not be
required or included in this playset.

## Production-chain decision: grapes and wine

Vanilla EU5 has `wine` as a directly extracted RGO, while Fruits Expanded
adds grapes as a separate agricultural good. RGO Expansion uses:

`Grape RGO → Vineyard Village or Vintner → Wine Good`

The installed Historical RGOs - Global 1.4 map has 191 Wine assignments.
Just Goods 1.1.0 replaces seven of those at game start with other goods; Just
Fruits converts the remaining 184 effective Wine RGOs to `grapes`, preserving
those explicit Just Goods assignments. The build verifies the conversion
list against the installed Global map and Just Goods startup RGO setters.
Wine remains a distinct vanilla raw-material good. Version 0.2.1 adds two
new buildings instead of changing the Brewery or vanilla Winery:

- `vineyard_village` is a rural-settlement clone of the vanilla Market Village
  structure with one production method.
- `vintner` is an urban guild building with one production method.

Both methods consume 0.75 grapes, 0.157 lumber, and 0.092 tools to produce
1 wine per level. The 0.75 grape input reserves 25% of the matching unmodified
Grape RGO output for food-market availability. The unmodified RGO baseline is
1 good per level at full employment; both building methods use `output = 1`,
before building employment and output modifiers.

The rural production method reuses the vanilla Market Village icon and the
urban method reuses the vanilla Brewery icon via `icon_type = building_type`.
Vintner uses Brewery's `factory_small` graphical tag. The mod references these
installed assets without copying vanilla artwork into the package.

After startup RGO conflicts are finalized, the mod adds Vineyard Village
levels to rural locations and Vintner levels to other settlement ranks. Each
location receives the same number of building levels as its current `rgo_level`
for the converted Wine RGO. This is a level-for-level starting replacement,
not a guarantee of identical realized output if staffing or modifiers differ.

The implementation is based on installed EU5 1.4.10 Market Village, Winery,
Wine, settlement-rank, and building-level effect definitions, and preserves
the existing Wine-to-Grapes location compatibility with Historical RGOs -
Global and Just Goods. Fresh-campaign testing is still required.

## Production methods: monastic fruit cultivation

Phase 2 should include new production methods that let monasteries
specialize in fruit cultivation and receive appropriate fruit-production
bonuses. This represents the recurring historical role of monasteries in
orchard cultivation without requiring every monastic site to receive a fruit
RGO.

The exact production methods, eligible monastery buildings, outputs, and
bonuses remain to be designed and balanced. Inspect the installed vanilla
monastery, orchard, and production-method definitions before implementation,
and keep the feature compatible with the final fruit-good taxonomy. This
feature is not part of the Phase 1 RGO-placement release.

## Implementation principles

1. Favor broad, economically meaningful agricultural categories over
   botanical specificity.
2. Preserve historically meaningful Old World versus New World crop
   distinctions.
3. Represent pre-1337 cultivation accurately and account for later crop
   introductions through appropriate geographic or chronological mechanics.
4. Prefer food-producing RGOs where historically appropriate.
5. Avoid introducing additional commodities when existing broader goods
   adequately represent their agricultural economies.
6. Treat location mapping and any consolidation beyond the Phase 1 taxonomy
   as separately reviewable decisions.
7. Maintain compatibility with EU5 1.4.*, Just Goods 1.1, Historical RGOs -
   Global, and Just Goods' transitive Community Mod Framework dependency.
   The release package is validated against installed EU5 1.4.10. Keep the
   vanilla map as the base; More Locations is out of scope for this version.

## Desired outcome

The goal is greater historical and economic differentiation with fewer
unnecessary commodity types—not simply increasing the total number of RGOs.
The intended system distinguishes Eurasia temperate and stone-fruit orchards,
Mediterranean fruit cultivation, Middle Eastern and Saharan date palms, Asia
tropical orchards and Old World tubers, America tropical and temperate
orchards and New World tubers, and Pacific coconut-based agricultural
economies.
