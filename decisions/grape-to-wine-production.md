# Grape-to-wine production decision

Status: implemented in mod version 0.2.0; in-game balance still requires
playtesting.

RGO Expansion converts 184 effective vanilla Wine RGO assignments to Grapes.
Rather than adding a second winery building, 0.2.0 adds the
`grapes_brewery_maintenance` unique production method to the existing vanilla
Brewery. The method consumes 1.154 Grapes, 0.157 Lumber, and 0.092 Tools and
produces 1 vanilla Wine per building level.

The recipe follows the installed EU5 1.4.10 Winery's `fruit_winery_maintenance`
method, replacing its Fruit input with Grapes and retaining the Wine output
and supporting inputs. The Brewery's existing beer methods are preserved by
using an `INJECT:brewery` database-entry patch rather than replacing the
vanilla building definition.

Reference definitions were inspected in the installed game:

- `game/in_game/common/building_types/production_beer.txt` (`brewery`)
- `game/in_game/common/building_types/production_wine.txt`
  (`fruit_winery_maintenance`)
- `game/in_game/common/goods/00_raw_materials.txt` (`wine`)

The injection form for adding `unique_production_methods` was also checked
against the installed Just Goods building injections. No vanilla game files
are copied or modified by this decision. Static package validation does not
prove runtime behavior; verify the new method in a fresh campaign before
publishing.
