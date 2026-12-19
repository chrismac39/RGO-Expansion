# Tuber RGO implementation baseline

The game-content layer registers cassava, sweet potato, and taro as farming
raw materials. All three use Potato's market price and population-demand
baseline. Cassava and Taro set food output to 5 to match Legumes; Sweet Potato
retains Potato's food output of 8. The goods are added to the special
population-demand pool, and each has the standard extraction, trade, output,
demand, inflation, minting, and establishment modifier definitions used by the
fruit and orchard goods.

The Potato location-potential baseline is adapted rather than copied
unchanged: remove only its tropical-climate exclusion while retaining its
other land, vegetation, and climate constraints. Tropical cultivation is a
core region for all three tubers. Cassava and Taro use climate-demand factors
of 2 in tropical/subtropical climates and 0.5 in continental/oceanic climates;
Sweet Potato has no climate-demand block and remains neutral across climates.
These are demand preferences, not production eligibility rules.

The crop-origin tags follow the project's design: cassava and sweet potato
are marked as New World goods; taro is marked as an Old World, Asian-origin
good. Vanilla `fruit` and `potato` remain unchanged.

This implementation intentionally does not assign any locations. Its
Potato-derived location potential is a provisional production rule, adapted to
allow tropical climates; it does not approve any location-by-location
assignment. The existing location review remains provisional and incomplete.
Age-specific demand curves and discovery-event triggers are deferred until
their historical and balance decisions are reviewed. No starting tuber RGO is
established anywhere on the map.
