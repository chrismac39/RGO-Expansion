# Fruit and Tuber Goods Economic-Value Review

This review compares food value, default market price, transport cost, demand,
market-availability gates, and wealth-impact thresholds in the installed EU5
vanilla definitions, installed Just Goods Cheese definition, and current RGO
Expansion goods.

“Base price” below means `default_market_price` in the goods definition. The
actual market price may vary. “Not specified” means the field is absent from
that good's definition. The installed vanilla goods readme documents a
`transport_cost` default of 1, shown as `1 (default)` below. “None” marks fruit
and orchard rows where the wealth threshold is intentionally omitted.

| Good | Food value | Base price | Transport cost | Wealth threshold |
|---|---:|---:|---:|---:|
| Vanilla Fruit | 4 | 1 | 2 | Not specified |
| Vanilla Wheat | 8 | 1 | 1 (default) | Not specified |
| Vanilla Legumes | 5 | 1 | 2 | Not specified |
| Vanilla Tobacco | Not specified | 3 | 1 (default) | Not specified |
| Vanilla Cocoa | Not specified | 4 | 1 (default) | 0.75 |
| Vanilla Chili | Not specified | 5 | 0.5 | 1.1 |
| Vanilla Beeswax | 2.5 | 2 | 1 (default) | Not specified |
| Just Goods Cheese | 4 | 2.5 | 1 | 0.75 |
| Just Goods Cinnamon | Not specified | 5 | 0.5 | 1.1 |
| Afrotropic | 4 | 1 | 1 | None |
| Nearctic | 4 | 1 | 1 | None |
| Neotropic | 4 | 3 | 1 | 0.75 |
| Paleotropic | 4 | 3 | 1 | 0.75 |
| Banana | 4 | 3 | 1 | 0.75 |
| Citrus | 4 | 4 | 1 | 0.75 |
| Coconut | 4 | 2 | 1 | None |
| Dates | 4 | 3 | 1 | 0.75 |
| Drupes | 4 | 1 | 1 | None |
| Palearctic | 4 | 1 | 1 | None |
| Grapes | 4 | 2 | 1 | None |
| Mango | 4 | 4 | 1 | 0.75 |
| Xeric | 4 | 3 | 1 | 0.75 |
| Pineapple | 4 | 4 | 1 | 0.75 |
| Tamarind | 4 | 3 | 1 | 0.75 |


## Findings

- All 15 RGO Expansion fruit and orchard goods match Cheese on food value.
  Each has an explicit crop-specific base price; none remains at Cheese's
  base price of 2.5.
- The nine goods priced at 3 or higher have wealth-impact threshold 0.75.
  The six goods priced below 3 omit the wealth-impact threshold entirely.
- All 15 RGO Expansion fruit and orchard goods use transport cost 1, matching
  the Just Goods Cheese baseline. Vanilla Fruit remains at transport cost 2.
- Afrotropic, Nearctic, Palearctic, and Drupes use a base price of 1, matching
  vanilla Fruit.
- Coconut and Grapes use a base price of 2.
- Neotropic, Paleotropic, Banana, Dates, Xeric, and Tamarind use a base price
  of 3.
- Citrus, Mango, and Pineapple use a base price of 4 to match vanilla
  Cocoa. These three, like the other fruits, have food value 4; all use
  wealth-impact threshold 0.75.
- Vanilla Wheat has food value 8 and base price 1; its transport cost uses the
  documented default of 1 and it specifies no wealth-impact threshold. Vanilla
  Legumes has food value 5, base price 1, and transport cost 2; its definition
  does not specify a wealth-impact threshold.
- Vanilla Tobacco has a base price of 3; its definition does not specify food
  value or wealth-impact threshold, and its transport cost uses the default 1.
- Vanilla Cocoa has a base price of 4 and wealth-impact threshold of 0.75;
  its definition does not specify food value and its transport cost defaults
  to 1.
- Vanilla Chili has a base price of 5, transport cost of 0.5, and
  wealth-impact threshold of 1.1; its definition does not specify food value.
- Just Goods Cinnamon has a base price of 5, transport cost of 0.5, and
  wealth-impact threshold of 1.1. Its definition does not specify food value.
- Vanilla Beeswax has a food value of 2.5 and a base price of 2. Its transport
  cost defaults to 1 and it specifies no wealth-impact threshold.
- Beeswax is defined as one raw-material good; the vanilla goods definitions
  do not define a separate Honey good. “Honey” appears in some building
  production-method names, but those methods consume Beeswax as an input and
  produce goods such as beer or wine. The name does not indicate a second
  Honey output.

## Tuber baseline comparison

“Sturdy Grains” is the vanilla `millet` good. “All demand” reports the good's
`demand_add = { all = ... }`. A transport value marked `1 (default)` is
omitted in the definition and uses the documented vanilla default.

| Good | Food value | Base price | Transport cost | All demand | Upper demand multiplier | Wealth threshold | Market gate |
|---|---:|---:|---:|---:|---:|---:|---|
| Vanilla Wheat | 8 | 1 | 1 (default) | 0.001 | 2.5 | Not specified | Not specified |
| Vanilla Sturdy Grains (`millet`) | 5 | 1 | 1 (default) | 0.002 | 2 | Not specified | Yes |
| Vanilla Legumes | 5 | 1 | 2 | 0.001 | 2 | Not specified | Yes |
| Vanilla Potato | 8 | 1 | 1 (default) | 0.001 | 2 | Not specified | Not specified |
| Cassava | 5 | 1 | 1 (default) | 0.001 | 2 | Not specified | Yes |
| Sweet Potato | 8 | 1 | 1 (default) | 0.001 | 2 | Not specified | Yes |
| Taro | 5 | 1 | 1 (default) | 0.001 | 2 | Not specified | Yes |

Wheat also adds demand for peasants (0.002), laborers (0.0015), and soldiers
(0.0015), and has Europe and climate demand modifiers. Sturdy Grains suppresses
tribesmen demand and has a South Asia demand modifier of 1.2; Legumes
suppresses tribesmen demand. Cassava and Taro use food value 5 to match
Legumes; Sweet Potato retains Potato's food value 8. All three tubers retain
Potato's price and base population demand, and add a market-availability gate
that vanilla Potato does not specify. None of these seven goods defines a
wealth-impact threshold.

The generated tuber location potential keeps Potato's land, vegetation, and
arid/cold-arid/arctic constraints, but deliberately removes its tropical
climate exclusion because tropical cultivation is central to these crops.
This production eligibility is separate from the demand factors below.

## Geographic demand modifiers

Vanilla Wheat defines `continent_demand_modifier = { europe = 2 }` and
`climate_demand_modifier = { subtropical = 0.5 tropical = 0.5 }`. These are
good-level demand factors keyed by continent and climate, separate from base
pop demand and `location_potential`: Wheat demand is scaled up for Europe and
down for subtropical and tropical climates. The installed goods readme does
not specify how the two geographic scopes stack when both apply, so verify
their combined effect in game before adopting a similar rule.

RGO Expansion fruit goods currently retain Vanilla Fruit's climate demand
modifiers (`arctic = 0`, `cold_arid = 0.5`, `tropical = 1.2`,
`mediterranean = 1.4`). The Potato definition has no continent- or
climate-demand block. Cassava and Taro now use climate factors of 2 in
tropical/subtropical climates and 0.5 in continental/oceanic climates. Sweet
Potato has no climate-demand block, leaving its demand neutral across climates.
No continent modifiers are added. These crop-specific values are a deliberate
inverse of Wheat's hot-climate reductions; they do not change production
potential.

## Sources

- Installed EU5 vanilla: `game/in_game/common/goods/03_food.txt`
  (Wheat, Rice, Sturdy Grains/`millet`, Legumes, Potato, Fruit, and Beeswax
  definitions).
- Installed EU5 vanilla: `game/in_game/common/goods/readme.txt` (documented
  goods defaults, including `transport_cost = 1`).
- Installed EU5 vanilla localization:
  `game/main_menu/localization/english/goods_l_english.yml` (`millet` name).
- Installed EU5 vanilla: `game/in_game/common/goods/01_plantation_goods.txt`
  (Tobacco definition).
- Installed EU5 vanilla: `game/in_game/common/goods/00_raw_materials.txt`
  (Cocoa and Chili definitions).
- Installed Just Goods, Workshop item `3785316314`:
  `in_game/common/goods/just_cheese_produced_goods.txt`.
- Installed Just Goods, Workshop item `3785316314`:
  `in_game/common/goods/just_spices_produced_goods.txt` (Cinnamon definition).
- Current RGO Expansion output:
  `dist/rgo_expansion/in_game/common/goods/just_fruits_goods.txt`; source
  inventory: `config/phase-one-rgo-goods.json` (tuber rows use the Potato
  baseline).
- Installed EU5 vanilla:
  `game/in_game/common/building_types/production_beer.txt` and
  `production_wine.txt` (building production methods and outputs).
