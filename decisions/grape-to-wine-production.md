# Grape-to-wine production decision

Status: implemented for mod version 0.2.1; the maintainer reports successful
fresh-campaign testing on 2026-12-21.

RGO Expansion converts 184 effective vanilla Wine RGO assignments to Grapes.
Instead of changing the Brewery or replacing vanilla's Winery, version 0.2.1
adds two separately buildable buildings:

- `vineyard_village` is a rural-settlement clone of the vanilla Market Village
  structure. It retains the village population, employment, cap, construction,
  and local modifiers, but has only one production method:
  `vineyard_village_wine`.
- `vintner` is a new urban guild building, based on the vanilla Winery's
  settlement availability, employment scale, and guild structure. It has only
  one production method: `vintner_grape_wine`.

Both methods consume 0.75 Grapes, 0.157 Lumber, and 0.092 Tools, producing 1
vanilla Wine per building level. The 0.75 Grapes input reserves 25% of the
matching unmodified Grapes RGO output for food-market availability. Output `1`
matches the vanilla RGO baseline of one good per level before employment and
output modifiers. The installed game's RGO tooltip reports per-level output as
total output divided by maximum RGO workers; the
[EU5 RGO reference](https://eu5.paradoxwikis.com/Resource_gathering_operation#RGO_production)
documents the unmodified one-good baseline.

The rural method reuses the vanilla Market Village building icon, and the
urban method reuses the vanilla Brewery building icon through
`icon_type = building_type`. The Vintner also uses Brewery's vanilla
`factory_small` graphical tag. These are references to installed assets; no
vanilla artwork is copied into the mod.

At game start, after RGO startup conflicts are finalized, each of the 184
converted Wine locations receives building levels equal to its current
`rgo_level`. Rural settlements receive Vineyard Village; town, city, and
megalopolis locations receive Vintner. This preserves level-for-level
starting capacity, while realized output can still differ with employment,
market access, or modifiers.

The implementation is based on the installed EU5 1.4.10 definitions:

- `game/in_game/common/building_types/rural_buildings.txt`
  (`market_village`)
- `game/in_game/common/building_types/production_wine.txt` (`winery`)
- `game/in_game/common/goods/00_raw_materials.txt` (`wine`)
- `game/in_game/common/production_methods/village_production_methods.txt`
- `game/in_game/events/economy/industrialization_events.txt`
  (`change_building_level_in_location`)
- `game/in_game/events/DHE/flavor_SWE.txt` (`rgo_level` as an effect value)

No vanilla game files are copied or modified. The new building definitions
and production method are maintained as standalone RGO Expansion files.
Static package validation does not prove runtime behavior; verify the
settlement selection, seeded levels, and Wine output in a fresh campaign
before publishing.
