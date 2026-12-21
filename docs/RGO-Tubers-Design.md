# Tuber RGO design

## Status and scope

The RGO Expansion tuber roster covers crops whose edible yield is primarily
harvested from underground storage organs: cassava, taro, and sweet potato.
Their raw-material goods, shared demand/modifier support, initial climate-
demand and tropical-production rules, and 80 reviewed Phase 1 starting
assignments are implemented. Each tuber also has a discovery-demand event.
Broader crop diffusion and final economic balancing remain unapproved.

The target timeframe is 1337–1836. Native cultivation at the 1337 start and
later crop diffusion must be researched separately; modern cultivation alone
does not establish a starting RGO. The goods use Potato's price and population
demand baseline. Cassava and Taro have food value 5 to match Legumes and
stronger demand in tropical/subtropical climates; Sweet Potato retains
Potato's food value 8 and has neutral demand across climates. All three remain
eligible for tropical production despite using Potato as their baseline.
The economic baseline does not itself approve additional location assignments.

## Initial crop roster

| Good | Design intent |
| --- | --- |
| Cassava | Represent cassava/manioc as a distinct crop with its New World origin and later Old World diffusion modeled explicitly. |
| Taro | Represent taro and related cultivation as a distinct Old World crop system. |
| Sweet Potato | Keep sweet potato distinct from vanilla potato so its New World origin, warm-climate food role, and post-contact spread can be modeled. |

These are separate goods because they support different geographic and
historical patterns, not because every botanical variety warrants its own RGO.
The current game output sets Cassava and Taro to food value 5 and Sweet Potato
to 8 as initial balance values; whether these values and the exact boundaries
of related crops are final remains open for review.

## Location decisions

The current [tuber location review](../decisions/tuber-location-review.md)
lists every effective-start `legumes` location in the user's 24 selected
regions after vanilla, Historical RGOs - Global, Just Goods startup setters,
and existing RGO Expansion assignments are applied. It contains 216
candidates across 20 regions, including 45 in Brazil, four in Bengal, and 17
each in Indochina and South China. Caribbean, Southern Africa, Zimbabwe, and
Micronesia have no effective Legumes locations in this stack. The candidate
list is exhaustive for that filter, not an assignment decision.

The user has completed the Andes, Colombia, Chaco, Brazil, Central America,
Mesoamerica, Guinea, Central Africa, Sahel, Kongo, Great Lakes, Swahili Coast,
Indonesia, Polynesia, Melanesia, Australia, and New Zealand reviews: 98
locations retain Legumes, eight receive Sweet Potato, 38 Cassava, and 34 Taro.
The 80 tuber placements are implemented as Phase 1 starting-map assignments.
The previous provisional Cassava and Taro leads and the ten-location preview
remain separate; do not treat them as confirmed replacements or infer a crop
assignment from a region or climate alone. The 38 newly added Bengal,
Indochina, and South China candidates remain unreviewed and unchanged.

For each location, distinguish pre-1337 cultivation from later diffusion,
require location-specific evidence where available, and keep uncertain
regional evidence visible. Vanilla potato remains a separate crop and should
not be treated as an automatic substitute for sweet potato.

## Crop diffusion and RGO switching

RGO Expansion should provide specific player-facing options for switching
eligible locations to cassava, taro, or sweet potato RGOs after those crops
become available. Conversion should require appropriate historical contact,
climate, timing, ownership, market access, and costs rather than functioning
as unrestricted RGO replacement.

Scripted AI events should provide a parallel path for historically plausible
crop diffusion, including movement between the Old and New Worlds and the
development of colonial plantation monocultures where appropriate. This
system should use the same eligibility principles, pacing, and AI behavior as
the fruit and orchard systems in RGO Expansion.

Player options and AI events should not overwrite historically important RGOs
without meaningful conditions. Exact triggers, effects, pacing, and AI
weighting must be verified against installed vanilla definitions before
implementation.
