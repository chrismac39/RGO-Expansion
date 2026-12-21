# Phase 1 release decisions

Phase 1 implements the approved fruit and orchard assignments and 80 reviewed
tuber placements. The RGO-placement overlay now emits 1,041 starting RGO
assignments.
The in-game playtest exposed a Qalyub startup-order collision: Just Goods'
Limestone setter ran after RGO Expansion's Citrus assignment. The generated
package now reapplies every fruit and orchard assignment that conflicts with an
installed Just Goods startup setter through the post-lobby hook. A fresh
campaign confirmed the fruit correction: Qalyub shows Limestone on the
country-selection screen, then switches to Citrus after the campaign starts.
The new tuber placements still need a fresh-campaign playtest. Buildings,
production methods, wineries, and broader economic balancing remain out of
scope.

## Approved locations

The reviewed source of assignments is the [refreshed EU5 1.4.10 inventory](./fruit-location-review-1.4.10.md),
built from EU5 1.4.10, Historical RGOs - Global 1.4, and Just Goods 1.1.0.
The inventory has 769 effective vanilla-fruit locations and 760 populated
proposals. RGO Expansion's fruit and orchard assignment set contains 961
assignments: 759 reviewed assignments, 18 additional location overrides, and
184 effective Wine-to-Grapes conversions. The tuber inventory contains 216
candidates: 80 reviewed placements are implemented (38 Cassava, 34 Taro, and
eight Sweet Potato), 98 locations retain Legumes, and 38 blank proposals remain
unassigned. The ten early provisional handoffs remain outside this approved set:

- The nine rows without a fruit proposal and Fifinda's provisional taro
  proposal remain unassigned; they are not among the 80 reviewed tuber
  placements.
- All other populated proposals in the fruit inventory are implemented by
  RGO Expansion's fruit and orchard system.
- Maiana Atoll remains coconut under the approved fruit and orchard review.
  Its provisional taro proposal is not an approved location assignment.
- Eighteen locations outside the effective vanilla-fruit inventory receive
  explicit user-selected RGOs, replacing their effective input resources from
  the installed vanilla, Historical RGOs - Global, and Just Goods source
  stack:

  | Location | EU5 ID | Assigned RGO | Effective input RGO |
  |---|---|---|---|
  | Cefalu | `cefalu` | Citrus Orchard | `lumber` |
  | Cosenza | `cosenza` | Citrus Orchard | `lumber` |
  | Scalea | `scalea` | Citrus Orchard | `lumber` |
  | Reggiocal | `reggiocal` | Citrus Orchard | `cotton` |
  | Syracuse | `syracuse` | Citrus Orchard | `sugar` |
  | Salerno | `salerno` | Citrus Orchard | `medicaments` |
  | Savona | `savona` | Citrus Orchard | `olives` |
  | Vintimiglia | `ventimiglia` | Citrus Orchard | `olives` |
  | Nabeul | `nabeul` | Citrus Orchard | `cotton` |
  | Qalyub | `qalyub` | Citrus Orchard | `limestone` |
  | Taif | `taif` | Xeric (`mediterranean_orchard`) | `wheat` |
  | Sabu | `sabu` | Banana | `fish` |
  | Sabt Bani Bishr | `sabt_bani_bishr` | Citrus Orchard | `stone` |
  | Jalalabad | `jalalabad` | Citrus Orchard | `wheat` |
  | Asadabad Kunar | `asadabad_kunar` | Citrus Orchard | `livestock` |
  | Khost | `khost` | Citrus Orchard | `livestock` |
  | Arua | `arua` | Pineapple | `lumber` |
  | Guayaquil | `guayaquil` | Pineapple | `clay` |

  Just Goods 1.1.0 has no startup setter for the 17 locations other than
  Qalyub. Qalyub's effective input is `limestone` from a Just Goods startup
  setter; the Global map template's `beeswax` assignment is superseded. The
  country-selection screen shows Limestone before the post-lobby finalizer
  switches Qalyub to Citrus after the campaign starts.
- Thirteen proposals inside the generated fruit inventory are replaced by
  explicit user decisions in the maintained configuration: Corfu changes
  from Grapes to Citrus, Kharibta from Date Palm to Citrus, El Alamein from
  Citrus to vanilla `livestock`, Habiyah and Al-Hawra to Date Palm, Al-Ula
  and Zadian to Xeric (`mediterranean_orchard`), Al-Mundassah to vanilla
  `wheat`, Kerman to vanilla `saffron`, Gaiman from Pineapple to vanilla
  `maize`, Ariste from Neotropic to Pineapple, Coctu from Coconut to
  Neotropic, and Iscuande from Coconut to Pineapple. The Livestock request
  refers to El Alamein in Lower Egypt; Al-Bayda in Cyrenaica remains Citrus.
- The Global map template contains 191 Wine assignments. Just Goods 1.1.0
  changes seven of those at game start, so the overlay converts the remaining
  184 effective Wine RGOs to Grapes and preserves those Just Goods
  assignments: `arcos_de_la_frontera` to aromatics, `carinena` and `cortona`
  to sulfur, `morella` to limestone, `mullheim` to antimony, `mykonos` to
  obsidian, and `salacon` to aromatics. The build compares the configured
  conversion locations against the installed Global map and Just Goods
  startup setters.
- The three Nile Delta locations carrying vanilla's `nile_delta_fruit_base`
  modifier (Kharibta, Tarrana, and Ushmum-Tannah) have that modifier removed
  at game start. Each receives an RGO Expansion modifier granting +25% local
  Citrus output and +25% local Xeric (`mediterranean_orchard`) output.

The handoff list, map-review overrides, assignment counts, and tuber inventory
source are recorded in
[`phase-one-rgo-decisions.json`](../config/phase-one-rgo-decisions.json).
The ten locations set aside during early tuber planning remain at their
effective vanilla or upstream RGO; none is part of the reviewed Phase 1
assignment set. RGO Expansion is a single mod; there is no separate tuber
dependency or load-order requirement.
The optional `build:mod:tuber-preview` package is a local visual-review build
only; its provisional handoffs are not approved release assignments.

## Goods and playtest economics

The release assigns these 15 fruit and orchard goods:

`africa_orchard`, `america_temperate_orchard`, `america_tropical_orchard`,
`asia_tropical_orchard`, `banana`, `citrus_orchard`, `coconut`, `datepalm`,
`eurasia_stonefruit_orchard`, `eurasia_temperate_orchard`, `grapes`, `mango`,
`mediterranean_orchard`, `pineapple`, and `tamarind`.

The same mod also defines three tuber goods: `cassava`, `taro`, and
`sweetpotato`. Their raw-material, demand, modifier, icon, and localization
support is included, with the 80 reviewed locations assigned in Phase 1.

## English display names

The grouped goods use concise biogeographic or ecological labels; descriptions
identify their representative crops. These labels do not change internal good
IDs or RGO assignments.

| Good ID | English display name |
|---|---|
| `africa_orchard` | Afrotropic |
| `america_temperate_orchard` | Nearctic |
| `america_tropical_orchard` | Neotropic |
| `asia_tropical_orchard` | Paleotropic |
| `eurasia_stonefruit_orchard` | Drupes |
| `eurasia_temperate_orchard` | Palearctic |
| `mediterranean_orchard` | Xeric |
| `citrus_orchard` | Citrus |
| `banana` | Banana |
| `coconut` | Coconut |
| `datepalm` | Dates |
| `grapes` | Grapes |
| `mango` | Mango |
| `pineapple` | Pineapple |
| `tamarind` | Tamarind |

Tracked source files under `main_menu/localization/` provide the English strings
for every supported locale under its matching `l_<locale>:` header. The build
discovers locale IDs from the installed vanilla
`main_menu/localization/<locale>/goods_l_<locale>.yml` files and verifies that
the tracked files contain the expected keys and identical English fallback
text. These are compatibility fallbacks, not translations.

Each good uses its custom icon and larger illustration. The build also
packages every game-ready DDS asset under `main_menu/gfx`, including the
custom modifier artwork; PNG source images remain in the repository for
editing. The economic baseline adapts the installed Just Goods Cheese
definition while retaining the fruit goods' farming method, raw-material
category, and per-good colors:

- The 15 fruit and orchard goods use Cheese's food, demand, and market-price
  baselines, with fruit-specific prices described below. The three tuber goods
  use vanilla Potato's market price (1) and population-demand baseline.
  Cassava and Taro have food output 5 to match Legumes; Sweet Potato retains
  Potato's food output of 8. All three are farming raw materials and require
  market availability before generating pop demand. Cassava and Taro have
  climate-demand factors of 2 in tropical/subtropical and 0.5 in
  continental/oceanic climates; Sweet Potato has no climate-demand modifier.
  Their Potato-based location potential is adapted to allow tropical climates.
- Food 4 and transport cost 1 for all 15 fruit and orchard goods, matching
  the Cheese transport baseline. All goods have explicit crop-specific
  default market prices: 1 for African Orchard, American
  Temperate Orchard, Eurasian Temperate Orchard, and Eurasian Stone-Fruit
  Orchard; 2 for Coconut and Grapes; 3 for American and Asian Tropical
  Orchards, Banana, Date Palm, Mediterranean Orchard, and Tamarind; and 4 for
  Citrus Orchard, Mango, and Pineapple (matching vanilla Cocoa's base price).
- Cheese's pop-group `demand_add` values: peasants 0.001, soldiers 0.002,
  laborers 0.0015, burghers 0.025, clergy 0.045, and nobles 0.045.
- Wealth-impact threshold `all = 0.75` applies to goods with a base price of
  3 or higher. Goods priced below 3 have no `wealth_impact_threshold` block.
- Each new fruit is added to the special `pop_demand` list with weight 1.
- Vanilla `fruit` is retained for existing vanilla references, but its direct
  population demand and special `pop_demand` weight are set to zero. All four
  vanilla event special demands stop requesting generic `fruit` and substitute
  the agreed RGO Expansion fruit and orchard goods at the vanilla Fruit weight:
  - Lancaster's findings: Citrus Orchard 10.
  - Frost Fair: Eurasia Temperate Orchard 3.
  - The Experienced English Housekeeper: Eurasia Temperate Orchard, America
    Temperate Orchard, and America Tropical Orchard 2 each. This demand
    applies to Blackburn and any eligible colonial subject capital market, so
    the anglosphere-focused basket is available in both.
  - Cahokia's new traders: America Temperate Orchard 2.5.
- The event-demand file defines a visible special-demand basket of 5 for each
  of the 15 fruit goods (`just_fruits_<good>_found`) and three tubers
  (`just_tubers_<good>_found`), following Just Goods' special-demand block
  structure. A yearly country pulse can trigger one discovery event per good
  and country after the country discovers an area containing it; the event
  adds its 5-point demand to the capital market for 36 months.
- Lancaster's option B still requires a discovered Madagascar location whose
  market produces a fruit good. The build reads the installed EU5
  `in_game/events/DHE/flavor_ENG.txt` and `in_game/map_data/definitions.txt`,
  derives the distinct RGO Expansion goods assigned in `madagascar_region`, and
  generates `in_game/events/0000_just_fruits_lancaster.txt` in the local package.
  This early-loaded event definition preserves vanilla `flavor_eng.155` and
  changes only its market-production check from vanilla `fruit` to an OR of
  those fruit and orchard goods (currently African Orchard, Banana, Citrus Orchard,
  Coconut, Mango, and Tamarind). The build fails if the installed event no
  longer has the expected single check or a Madagascar location lacks an
  approved assignment. EU5 event files do not support database-entry `INJECT`
  for modifying an event, so the generated file uses the documented
  first-loaded duplicate-event technique; EU5 may log the duplicate event ID
  as a benign warning. The project maintainer reports that PDX Tinto granted
  permission to modify vanilla files and images for modding purposes, quoting:
  “yes you can modify the vanilla files and images for modding purposes”.
  The maintainer confirms this permission covers distributing this mod,
  including the generated vanilla-derived event block, on Steam Workshop.
  The original Discord message was deleted; this release record preserves the
  maintainer's quote and confirmation. The build creates this event in the
  local package from the installed EU5 source.

The vanilla fruit climate-demand modifiers remain. All 15 goods also require
market availability before generating pop demand. The Cheese category
(`produced`) is intentionally not copied because these goods must remain
RGO-eligible raw materials.

RGO Expansion also defines the goods' standard modifier types and icons, following
the installed Just Goods definitions. This registers dynamic demand modifiers
used by the age-specific demand curves.

Origin tags use four historical-origin groups: `american_origin_goods`,
`african_origin_goods`, `asian_origin_goods`, and `eurasian_origin_goods`.
Multi-region crop groups carry multiple regional tags. Applicable
`old_world_goods` or `new_world_goods` tags are retained for compatibility
with existing game and mod triggers.

Approved age-demand modifiers are added through `TRY_INJECT` patches to the
six vanilla age definitions:

- American Tropical Orchard, Asian Tropical Orchard, Banana, Date Palm,
  Eurasian Stone-Fruit Orchard, Eurasian Temperate Orchard, Mediterranean
  Orchard, and Tamarind use the vanilla tobacco curve:
  `-0.75, -0.75, -0.25, +0.5, +1.0, +1.5`.
- Citrus Orchard, Mango, and Pineapple use the same high cash-crop curve:
  `+0.5, +1.0, +1.5, +2.0, +2.0, +2.0`.
- African Orchard, American Temperate Orchard, Coconut, and Grapes have no
  age modifier.

Age modifiers are global for each good, as in vanilla tobacco. They also
affect source-region demand whenever the good is available there; the market
gate prevents demand only in markets without access. These are approved
playtest assumptions, not a balance decision.

## Playtest setup

Build the single mod with `npm run build:mod`; the validated output is
written to `dist/rgo_expansion`. Copy that folder into the EU5 local mod directory
and enable it after Historical RGOs - Global and Just Goods (including Just
Goods' dependencies). Its start callback applies 1,041 assignments: 759
reviewed fruit locations, 18 additional map-review locations, 184
Wine-to-Grapes conversions, and 80 reviewed tuber placements. It also replaces
the three Nile Delta Fruit modifiers with Citrus and Xeric bonuses. Start a
fresh campaign to exercise the callbacks; the country-selection screen may show
upstream Limestone at Qalyub, which should switch to Citrus after the campaign
starts. Existing saves will not receive the initial assignments. Verify the
tuber placements in a fresh campaign before publishing.

RGO Expansion contains both fruit and tuber goods. Only reviewed tuber
placements are emitted; blank proposals and provisional handoffs are not
assignments. No Workshop publishing is performed by build or validation.

## Workshop preparation status

The 0.1.0 Workshop page and change notes describe the assembled Phase 1
package. The package has passed build, validation, the full test suite, and
typecheck. No upload has been made. Before publishing, verify the tuber
assignments in a fresh campaign, retain the written Paradox permission for the
generated Lancaster event with the release records, and confirm the stable
Workshop item and publishing channel.
