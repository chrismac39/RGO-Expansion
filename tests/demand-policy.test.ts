import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  parseCheeseBaseline,
  parseGoodsConfig,
  parseLocationRawMaterials,
  parseLocationRgoSetters,
  renderAgeDemand,
  renderGoods,
  renderLancasterEventOverride,
  renderLegacyFruitDemandPatch,
  renderLegacyFruitEventDemandPatch,
  renderModifierIcons,
  renderModifierTypeDefinitions,
  renderNileDeltaModifierDefinition,
  renderNileDeltaModifierEffects,
  renderOnActions,
  renderPopDemand,
  renderGoodsSpecialDemands,
  renderGoodDiscoveryEvents,
  renderGoodDiscoveryOnActions,
  includeTuberHandoffPreview,
  resolveMadagascarFruitGoods,
  resolveGoodDiscoveryAreas,
  resolveEffectiveRgoLocations,
  resolvePostLobbyRgoOverrides,
} from "../scripts/build-mod.js";

const rootDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

const ageIds = [
  "age_1_traditions",
  "age_2_renaissance",
  "age_3_discovery",
  "age_4_reformation",
  "age_5_absolutism",
  "age_6_revolutions",
];

const vanillaFruit = `fruit = {
\tmethod = farming
\tcategory = raw_material
\tcolor = goods_fruit
\tfood = 4
\tdefault_market_price = 1
\ttransport_cost = 2
\tdemand_add = {
\t\tall = 0.002
\t}
\tdemand_multiply = {
\t\tupper = 2
\t\ttribesmen = 0
\t}
\tclimate_demand_modifier = {
\t\ttropical = 1.2
\t}
}
`.trimEnd();

const vanillaPotato = `potato = {
\tmethod = farming
\tcategory = raw_material
\tcolor = goods_potato
\tfood = 8
\tdefault_market_price = 1
\tlocation_potential = {
\t\tNOT = {
\t\t\tvegetation = desert
\t\t}
\t\tarea = {
\t\t\tis_area_sea = no
\t\t}
\t\tNOR = {
\t\t\tclimate = tropical
\t\t\tclimate = arid
\t\t\tclimate = cold_arid
\t\t\tclimate = arctic
\t\t}
\t}
\tdemand_add = {
\t\tall = 0.001
\t}
\tdemand_multiply = {
\t\tupper = 2
\t}
\torigin_in_new_world = yes
\tcustom_tags = { new_world_goods }
}`;

const cheeseGoodBlock = `cheese = {
\tcategory = produced
\tfood = 4
\tdefault_market_price = 2.5
\ttransport_cost = 1
\tdemand_add = {
\t\tpeasants = 0.001
\t\tsoldiers = 0.002
\t\tlaborers = 0.0015
\t\tburghers = 0.025
\t\tclergy = 0.045
\t\tnobles = 0.045
\t}
\twealth_impact_threshold = {
\t\tall = 0.75
\t}
}`;

const cheesePopDemandBlock = `TRY_INJECT:pop_demand = {
\tcheese = 1
}`;

async function loadGoods() {
  const config = JSON.parse(
    await readFile(
      path.join(rootDirectory, "config", "phase-one-rgo-goods.json"),
      "utf8",
    ),
  ) as unknown;
  return parseGoodsConfig(config);
}

const cheeseBaseline = parseCheeseBaseline(
  cheeseGoodBlock,
  cheesePopDemandBlock,
);

test("fruits use approved per-good prices with Cheese's other baseline values", async () => {
  const goods = await loadGoods();
  const fruits = goods.filter((good) => good.baseline === "cheese");
  const rendered = renderGoods(
    goods,
    vanillaFruit,
    cheeseBaseline,
    vanillaPotato,
  );
  const popDemand = renderPopDemand(goods, cheeseBaseline);
  const priceOverrides = new Map([
    ["africa_orchard", 1],
    ["america_temperate_orchard", 1],
    ["eurasia_stonefruit_orchard", 1],
    ["eurasia_temperate_orchard", 1],
    ["coconut", 2],
    ["grapes", 2],
    ["america_tropical_orchard", 3],
    ["asia_tropical_orchard", 3],
    ["banana", 3],
    ["datepalm", 3],
    ["mediterranean_orchard", 3],
    ["tamarind", 3],
    ["citrus_orchard", 4],
    ["mango", 4],
    ["pineapple", 4],
  ]);
  assert.equal(fruits.length, 15);
  assert.equal(priceOverrides.size, fruits.length);
  assert.ok(fruits.every((good) => good.transportCost === 1));
  assert.equal(
    [...rendered.matchAll(/no_demand_if_no_market_availability = yes/g)].length,
    goods.length,
  );
  assert.equal(
    [...rendered.matchAll(/default_market_price = 2\.5/g)].length,
    0,
  );
  for (const good of goods) {
    const block = rendered.match(
      new RegExp(`^${good.id} = \\{([\\s\\S]*?)^\\}`, "m"),
    )?.[1];
    assert.ok(block, `Expected generated definition for ${good.id}`);
    if (good.baseline === "potato") {
      continue;
    }
    const expectedPrice =
      priceOverrides.get(good.id) ?? cheeseBaseline.defaultMarketPrice;
    assert.match(
      block,
      new RegExp(`^\\tdefault_market_price = ${expectedPrice}$`, "m"),
    );
    const wealthThreshold =
      /^\twealth_impact_threshold = \{/m.test(block);
    assert.equal(
      wealthThreshold,
      expectedPrice >= 3,
      `Unexpected wealth threshold for ${good.id}`,
    );
    if (expectedPrice >= 3) {
      assert.match(block, /wealth_impact_threshold = \{\n\t\tall = 0\.75/);
    }
    assert.match(block, /^\ttransport_cost = 1$/m);
  }
  assert.equal(
    [...rendered.matchAll(/transport_cost = 1/g)].length,
    fruits.length,
  );
  assert.equal([...rendered.matchAll(/transport_cost = 2/g)].length, 0);
  assert.equal(
    [...rendered.matchAll(/wealth_impact_threshold = \{\n\t\tall = 0\.75/g)]
      .length,
    9,
  );
  assert.equal(
    [...rendered.matchAll(/demand_multiply = \{/g)].length,
    goods.filter((good) => good.baseline === "potato").length,
  );
  assert.match(rendered, /INJECT:fruit = \{\n\tdemand_add = \{\n\t\tall = 0/);
  assert.ok(rendered.includes("category = raw_material"));
  assert.ok(rendered.includes("method = farming"));
  assert.ok(rendered.includes("food = 4"));
  assert.ok(
    rendered.includes(
      "demand_add = {\n\t\tpeasants = 0.001\n\t\tsoldiers = 0.002\n\t\tlaborers = 0.0015\n\t\tburghers = 0.025\n\t\tclergy = 0.045\n\t\tnobles = 0.045\n\t}",
    ),
  );
  const generatedTags = [
    ...rendered.matchAll(/custom_tags = \{ ([^}]+) \}/g),
  ].map((match) => match[1].split(" "));
  assert.deepEqual(
    generatedTags,
    goods.map((good) => good.customTags),
  );
  for (const good of goods) {
    assert.ok(popDemand.includes(`\t${good.id} = 1`));
  }
  assert.match(popDemand, /^INJECT:pop_demand = \{\n\tfruit = 0\n\}/);
  assert.ok(rendered.includes("climate_demand_modifier = {"));
});

test("tuber goods use crop-specific food with potato price and demand baselines", async () => {
  const tubers = (await loadGoods()).filter(
    (good) => good.baseline === "potato",
  );
  const rendered = renderGoods(
    tubers,
    vanillaFruit,
    cheeseBaseline,
    vanillaPotato,
  );

  assert.deepEqual(
    tubers.map((good) => good.id),
    ["cassava", "sweetpotato", "taro"],
  );
  const expectedFood = new Map([
    ["cassava", 5],
    ["sweetpotato", 8],
    ["taro", 5],
  ]);
  for (const good of tubers) {
    const block = rendered.match(
      new RegExp(`^${good.id} = \\{([\\s\\S]*?)^\\}`, "m"),
    )?.[1];
    assert.ok(block, `Expected generated definition for ${good.id}`);
    assert.equal(good.food ?? 8, expectedFood.get(good.id));
    assert.match(
      block,
      new RegExp(`^\\tfood = ${expectedFood.get(good.id)}$`, "m"),
    );
    assert.match(block, /^\tdefault_market_price = 1$/m);
    assert.match(block, /\tdemand_add = \{\n\t\tall = 0\.001/);
    assert.match(block, /\tdemand_multiply = \{\n\t\tupper = 2/);
    assert.match(block, /no_demand_if_no_market_availability = yes/);
    assert.doesNotMatch(block, /^\ttransport_cost = /m);
    const locationPotential =
      block.match(/\tlocation_potential = \{([\s\S]*?)\n\t\}/)?.[1] ?? "";
    assert.ok(locationPotential);
    assert.doesNotMatch(locationPotential, /^\s*climate = tropical$/m);
    for (const climate of ["arid", "cold_arid", "arctic"]) {
      assert.match(locationPotential, new RegExp(`climate = ${climate}`));
    }
    if (good.id === "sweetpotato") {
      assert.doesNotMatch(block, /climate_demand_modifier/);
    } else {
      assert.match(
        block,
        /climate_demand_modifier = \{\n\t\ttropical = 2\n\t\tsubtropical = 2\n\t\tcontinental = 0\.5\n\t\toceanic = 0\.5\n\t\}/,
      );
    }
  }
  assert.match(
    rendered,
    /cassava = \{[\s\S]*?origin_in_new_world = yes[\s\S]*?custom_tags = \{ american_origin_goods new_world_goods \}/,
  );
  assert.match(
    rendered,
    /sweetpotato = \{[\s\S]*?origin_in_new_world = yes[\s\S]*?custom_tags = \{ american_origin_goods new_world_goods \}/,
  );
  const taro = rendered.match(/^taro = \{([\s\S]*?)^\}/m)?.[1] ?? "";
  assert.match(taro, /custom_tags = \{ asian_origin_goods old_world_goods \}/);
  assert.doesNotMatch(taro, /origin_in_new_world/u);
});

test("the optional tuber preview appends only the supplied handoffs", () => {
  const fruitAssignments = [
    { locationId: "fruit_location", good: "citrus_orchard" },
  ];
  const tuberHandoffs = [
    { locationId: "cassava_location", good: "cassava" },
    { locationId: "taro_location", good: "taro" },
  ];

  assert.deepEqual(
    includeTuberHandoffPreview(fruitAssignments, tuberHandoffs, false),
    fruitAssignments,
  );
  assert.deepEqual(
    includeTuberHandoffPreview(fruitAssignments, tuberHandoffs, true),
    [...fruitAssignments, ...tuberHandoffs],
  );
});

test("custom goods register their dynamic modifier definitions and icons", async () => {
  const goods = await loadGoods();
  const modifierTypes = renderModifierTypeDefinitions(goods);
  const modifierIcons = renderModifierIcons(goods);
  assert.equal([...modifierTypes.matchAll(/^[a-z0-9_]+=\{/gm)].length, 180);
  assert.equal([...modifierIcons.matchAll(/^[a-z0-9_]+ = \{/gm)].length, 180);
  assert.match(
    modifierTypes,
    /global_banana_pop_demand=\{\n\tpercent=yes\n\tgame_data=\{\n\t\tcategory=country/,
  );
  assert.match(
    modifierIcons,
    /global_banana_pop_demand = \{\n\tpositive = "gfx\/interface\/icons\/modifier_types\/global_banana_pop_demand\.dds"/,
  );
});

test("legacy vanilla fruit demand is zeroed without removing the good", () => {
  assert.equal(
    renderLegacyFruitDemandPatch(),
    "INJECT:fruit = {\n\tdemand_add = {\n\t\tall = 0\n\t}\n}\n",
  );
});

test("vanilla event special demands no longer request generic Fruit", () => {
  const patch = renderLegacyFruitEventDemandPatch();
  const demandIds = [
    ...patch.matchAll(/^INJECT:([a-z0-9_]+) = \{$/gm),
  ].map((match) => match[1]);

  assert.deepEqual(demandIds, [
    "eng_lancasters_findings",
    "frost_fair",
    "the_experienced_english_housekeeper",
    "chk_demand_of_new_traders",
  ]);
  assert.equal([...patch.matchAll(/^\tfruit = 0$/gm)].length, 4);
  assert.match(
    patch,
    /INJECT:eng_lancasters_findings = \{\n\tfruit = 0\n\tcitrus_orchard = 10\n\}/,
  );
  assert.match(
    patch,
    /INJECT:frost_fair = \{\n\tfruit = 0\n\teurasia_temperate_orchard = 3\n\}/,
  );
  assert.match(
    patch,
    /INJECT:the_experienced_english_housekeeper = \{\n\tfruit = 0\n\teurasia_temperate_orchard = 2\n\tamerica_temperate_orchard = 2\n\tamerica_tropical_orchard = 2\n\}/,
  );
  assert.match(
    patch,
    /INJECT:chk_demand_of_new_traders = \{\n\tfruit = 0\n\tamerica_temperate_orchard = 2\.5\n\}/,
  );
});

test("fruit and tuber special demands match the Just Goods demand-block layout", async () => {
  const goods = await loadGoods();
  const rendered = renderGoodsSpecialDemands(goods);

  assert.equal(
    [...rendered.matchAll(/^just_(?:fruits|tubers)_[a-z0-9_]+_found = \{$/gm)].length,
    goods.length,
  );
  for (const good of goods) {
    const projectPrefix =
      good.baseline === "potato" ? "just_tubers" : "just_fruits";
    assert.ok(
      rendered.includes(
        `${projectPrefix}_${good.id}_found = {\n\t${good.id} = 5\n\n\thidden = no\n\tcategory = special_demands\n}`,
      ),
      `Expected a visible special-demand block for ${good.id}`,
    );
  }
});

test("fruit and tuber discovery areas follow assigned locations in installed-style map definitions", () => {
  const definitions = `test_region = {
\tnorthern_area = {
\t\tnorthern_province = { citrus_location citrus_neighbor }
\t}
\tcentral_plateau = {
\t\tcentral_province = { banana_location }
\t}
\tsouthern_area = {
\t\tsouthern_province = { taro_location }
\t}
}`;
  const areas = resolveGoodDiscoveryAreas(
    [
      { locationId: "citrus_location", good: "citrus_orchard" },
      { locationId: "banana_location", good: "banana" },
      { locationId: "taro_location", good: "taro" },
    ],
    definitions,
    new Set([
      "citrus_location",
      "citrus_neighbor",
      "banana_location",
      "taro_location",
    ]),
    new Set(["citrus_orchard", "banana", "taro"]),
  );

  assert.deepEqual(
    [...areas],
    [
      ["citrus_orchard", ["northern_area"]],
      ["banana", ["central_plateau"]],
      ["taro", ["southern_area"]],
    ],
  );
});

test("fruit and tuber discovery events apply each one-time demand from its assigned area", async () => {
  const goods = await loadGoods();
  const areas = new Map(
    goods.map((good) => [good.id, [`${good.id}_area`]]),
  );
  const events = renderGoodDiscoveryEvents(goods, areas);
  const onActions = renderGoodDiscoveryOnActions(goods);

  assert.equal(
    [...events.matchAll(/^just_fruits_discovery\.\d+ = \{$/gm)].length,
    goods.length,
  );
  assert.equal([...events.matchAll(/fire_only_once = yes/g)].length, goods.length);
  assert.equal([...onActions.matchAll(/= just_fruits_discovery\.\d+/g)].length, goods.length);
  for (const [index, good] of goods.entries()) {
    const eventId = `just_fruits_discovery.${101 + index}`;
    const demandPrefix =
      good.baseline === "potato" ? "just_tubers" : "just_fruits";
    assert.ok(events.includes(`${eventId} = {`));
    assert.ok(events.includes(`has_discovered_area = area:${good.id}_area`));
    assert.ok(
      events.includes(`type = demand:${demandPrefix}_${good.id}_found`),
    );
    assert.ok(events.includes("months = 36"));
    assert.ok(onActions.includes(`10 = ${eventId}`));
  }
  assert.match(onActions, /chance_to_happen = 50/);
});

test("Madagascar event goods are resolved from every assigned fruit RGO", () => {
  const locations = [
    "andranosoa",
    "ambovontany",
    "manabondro",
    "antalaha",
    "fenoarivo_east",
    "manahoro",
    "ihosy",
    "kavitaha",
    "rodrigues",
    "antsohihy",
    "beanka",
    "soalara",
    "mahabo",
  ];
  const assignments = [
    { locationId: "andranosoa", good: "africa_orchard" },
    { locationId: "manabondro", good: "coconut" },
    { locationId: "antalaha", good: "coconut" },
    { locationId: "fenoarivo_east", good: "tamarind" },
    { locationId: "manahoro", good: "mango" },
    { locationId: "ihosy", good: "africa_orchard" },
    { locationId: "kavitaha", good: "africa_orchard" },
    { locationId: "rodrigues", good: "coconut" },
    { locationId: "antsohihy", good: "tamarind" },
    { locationId: "beanka", good: "banana" },
    { locationId: "soalara", good: "citrus_orchard" },
    { locationId: "mahabo", good: "africa_orchard" },
  ];
  const definitions = `madagascar_region = {
\teast_madagascar_area = {
\t\tantandroy_province = { andranosoa ambovontany }
\t\tantemoro_province = { manabondro }
\t\tnorth_betsimisaraka_province = { antalaha fenoarivo_east }
\t\tsouth_betsimisaraka_province = { manahoro }
\t}
\tmalagasy_highlands_area = {
\t\tibara_province = { ihosy }
\t\tmerina_province = { kavitaha }
\t}
\tnorth_madagascar_area = {
\t\tiboina_province = { antsohihy }
\t}
\twest_madagascar_area = {
\t\tmailaka_province = { beanka }
\t\tmaroserana_province = { soalara }
\t\tmenabe_province = { mahabo }
\t}
\tmascarene_islands_area = {
\t\tmascarene_islands_province = { rodrigues }
\t}
}`;
  assert.deepEqual(
    resolveMadagascarFruitGoods(
      assignments,
      definitions,
      new Set(locations),
      new Set([
        "africa_orchard",
        "coconut",
        "tamarind",
        "mango",
        "banana",
        "citrus_orchard",
      ]),
    ),
    [
      "africa_orchard",
      "banana",
      "citrus_orchard",
      "coconut",
      "mango",
      "tamarind",
    ],
  );
});

test("Lancaster option B checks every current Madagascar fruit good", () => {
  const vanillaEventFile = `namespace = flavor_eng

flavor_eng.155 = {
\toption = {
\t\tname = flavor_eng.155.b
\t\ttrigger = {
\t\t\tregion:madagascar_region = {
\t\t\t\tany_location_in_region = {
\t\t\t\t\tis_discovered_by = root
\t\t\t\t\tmarket = {
\t\t\t\t\t\tis_produced_in_market = goods:fruit
\t\t\t\t\t}
\t\t\t\t}
\t\t\t}
\t\t}
\t\tadd_prestige = prestige_mild_bonus
\t}
}`;
  const goods = [
    "africa_orchard",
    "banana",
    "citrus_orchard",
    "coconut",
    "mango",
    "tamarind",
  ];
  const override = renderLancasterEventOverride(vanillaEventFile, goods);
  assert.match(override, /namespace = flavor_eng/);
  assert.match(override, /OR = \{/);
  for (const good of goods) {
    assert.ok(override.includes(`is_produced_in_market = goods:${good}`));
  }
  assert.ok(!override.includes("is_produced_in_market = goods:fruit"));
  assert.match(override, /add_prestige = prestige_mild_bonus/);
});

test("effective Wine parsing includes multiline templates and Just Goods overrides", () => {
  const mapRawMaterials = parseLocationRawMaterials(`macon = {
\tclimate = oceanic
\traw_material = wine
}
surviving = { raw_material = wine }
`);
  const startupOverrides = parseLocationRgoSetters(`location:macon = {
\tchange_raw_material = goods:grapes
}
location:new_wine = {
\tchange_raw_material = goods:wine
}
`);

  assert.deepEqual(mapRawMaterials.get("macon"), "wine");
  assert.deepEqual(
    resolveEffectiveRgoLocations(mapRawMaterials, startupOverrides, "wine"),
    ["new_wine", "surviving"],
  );
});

test("Nile Delta startup modifiers replace Fruit with Citrus and Xeric bonuses", () => {
  const definition = renderNileDeltaModifierDefinition();
  const effects = renderNileDeltaModifierEffects();
  const onActions = renderOnActions([
    { locationId: "sample", good: "grapes" },
  ], [], []);
  const locations = [
    ...effects.matchAll(/^\tlocation:([a-z0-9_]+) = \{/gm),
  ].map((match) => match[1]);

  assert.deepEqual(locations, ["kharibta", "tarrana", "ushmum_tannah"]);
  assert.match(definition, /category = location/);
  assert.match(definition, /local_citrus_orchard_output_modifier = 0\.25/);
  assert.match(
    definition,
    /local_mediterranean_orchard_output_modifier = 0\.25/,
  );
  assert.equal(
    [...effects.matchAll(/remove_location_modifier = nile_delta_fruit_base/g)]
      .length,
    3,
  );
  assert.equal(
    [...effects.matchAll(/add_location_modifier = just_fruits_nile_delta_orchard_bonus/g)]
      .length,
    3,
  );
  assert.match(
    onActions,
    /just_fruits_replace_nile_delta_fruit_modifiers = yes/,
  );
});

test("Just Goods RGO conflicts are finalized after startup callbacks", () => {
  const assignments = [
    { locationId: "qalyub", good: "citrus_orchard" },
    { locationId: "sabu", good: "banana" },
    { locationId: "unchanged", good: "grapes" },
    { locationId: "no_upstream_setter", good: "mango" },
  ];
  const justGoodsAssignments = new Map([
    ["qalyub", "limestone"],
    ["sabu", "fish"],
    ["unchanged", "grapes"],
  ]);
  const postLobbyOverrides = resolvePostLobbyRgoOverrides(
    assignments,
    justGoodsAssignments,
  );

  assert.deepEqual(postLobbyOverrides, [
    { locationId: "qalyub", good: "citrus_orchard" },
    { locationId: "sabu", good: "banana" },
  ]);

  const onActions = renderOnActions(assignments, postLobbyOverrides, []);

  assert.match(
    onActions,
    /on_game_started_after_lobby = \{\s+on_actions = \{\s+just_fruits_finalize_startup_rgo_overrides/s,
  );
  assert.match(
    onActions,
    /just_fruits_finalize_startup_rgo_overrides = \{\s+effect = \{\s+location:qalyub = \{\s+change_raw_material = goods:citrus_orchard\s+\}\s+location:sabu = \{\s+change_raw_material = goods:banana/s,
  );
});

test("starting winery levels follow converted Wine RGO levels and location rank", () => {
  const onActions = renderOnActions([], [], ["cochem"]);

  assert.match(
    onActions,
    /on_game_started_after_lobby = \{\s+on_actions = \{\s+just_fruits_seed_starting_wine_buildings\s+\}\s+\}/s,
  );
  assert.match(
    onActions,
    /just_fruits_seed_starting_wine_buildings = \{\s+effect = \{\s+location:cochem = \{\s+if = \{\s+limit = \{\s+rgo_level > 0/s,
  );
  assert.match(onActions, /location_rank = location_rank:rural_settlement/);
  assert.match(onActions, /building = building_type:vineyard_village/);
  assert.match(onActions, /building = building_type:vintner/);
  assert.equal([...onActions.matchAll(/value = rgo_level/g)].length, 2);
});

test("wine production leaves a quarter of matching baseline Grapes output", async () => {
  const methods = [
    {
      file: "in_game/common/production_methods/zzzzzz_just_fruits_vineyard_village.txt",
      id: "vineyard_village_wine",
      icon: "market_village",
    },
    {
      file: "in_game/common/building_types/zzzzzz_just_fruits_wineries.txt",
      id: "vintner_grape_wine",
      icon: "brewery",
    },
  ];

  for (const method of methods) {
    const source = await readFile(
      path.join(rootDirectory, method.file),
      "utf8",
    );
    const block = source.match(
      new RegExp(`${method.id} = \\{([\\s\\S]*?)\\n\\s*\\}`),
    )?.[1];
    assert.ok(block, `Missing production method ${method.id}`);
    assert.match(block, /icon_type = building_type/);
    assert.match(block, new RegExp(`icon = ${method.icon}\\b`));

    const grapesInput = Number(block.match(/\bgrapes = ([\d.]+)/)?.[1]);
    const wineOutput = Number(block.match(/\boutput = ([\d.]+)/)?.[1]);
    assert.equal(1 - grapesInput, 0.25);
    assert.equal(wineOutput, 1);
  }
});

test("Cheese baseline parser reads the installed-style fields and special demand", () => {
  assert.deepEqual(cheeseBaseline, {
    food: 4,
    defaultMarketPrice: 2.5,
    transportCost: 1,
    demandAdd: {
      peasants: 0.001,
      soldiers: 0.002,
      laborers: 0.0015,
      burghers: 0.025,
      clergy: 0.045,
      nobles: 0.045,
    },
    wealthImpactThreshold: { all: 0.75 },
    popDemandWeight: 1,
  });
});

test("age-demand patches preserve the approved six-age curves", async () => {
  const goods = await loadGoods();
  const rendered = renderAgeDemand(goods);
  const ageBlocks = [
    ...rendered.matchAll(
      /TRY_INJECT:(age_[a-z0-9_]+) = \{\n\tgoods_demand = \{\n([\s\S]*?)\n\t\}\n\}/g,
    ),
  ];

  assert.deepEqual(
    ageBlocks.map((block) => block[1]),
    ageIds,
  );
  const cashCropCurve = [0.5, 1, 1.5, 2, 2, 2];
  for (const id of ["citrus_orchard", "mango", "pineapple"]) {
    assert.deepEqual(
      goods.find((good) => good.id === id)?.ageModifiers,
      cashCropCurve,
    );
  }
  for (const [ageIndex, [, , demandLines]] of ageBlocks.entries()) {
    for (const good of goods) {
      if (good.ageModifiers === null) {
        assert.ok(!demandLines.includes(`global_${good.id}_pop_demand`));
      } else {
        assert.ok(
          demandLines.includes(
            `global_${good.id}_pop_demand = ${good.ageModifiers[ageIndex]}`,
          ),
        );
      }
    }
  }
});

test("goods config rejects incomplete or malformed age curves", () => {
  assert.throws(
    () =>
      parseGoodsConfig({
        version: 1,
        goods: [
          {
            id: "sample",
            customTags: ["american_origin_goods", "new_world_goods"],
            rgb: [1, 2, 3],
            demand: {
              marketAvailability: true,
              ageModifiers: [0, 0, 0, 0, 0],
            },
          },
        ],
      }),
    /ageModifiers must be null or contain six finite values/,
  );
});

test("goods config rejects negative food overrides", () => {
  assert.throws(
    () =>
      parseGoodsConfig({
        version: 1,
        goods: [
          {
            id: "sample",
            baseline: "potato",
            food: -1,
            customTags: ["american_origin_goods"],
            rgb: [1, 2, 3],
            demand: { marketAvailability: true, ageModifiers: null },
          },
        ],
      }),
    /food must be a non-negative finite number/,
  );
});

test("goods config rejects negative climate-demand factors", () => {
  assert.throws(
    () =>
      parseGoodsConfig({
        version: 1,
        goods: [
          {
            id: "sample",
            baseline: "potato",
            climateDemandModifiers: { tropical: -0.5 },
            customTags: ["american_origin_goods"],
            rgb: [1, 2, 3],
            demand: { marketAvailability: true, ageModifiers: null },
          },
        ],
      }),
    /climateDemandModifiers must use supported climates and non-negative finite factors/,
  );
});
