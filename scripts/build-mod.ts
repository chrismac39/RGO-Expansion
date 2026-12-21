import assert from "node:assert/strict";
import {
  mkdir,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  parseFruitReviewDecisions,
  parseTuberReviewDecisions,
} from "./rgo-research/inventory.js";

const rootDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const localConfigPath = ".local/rgo-research.json";
const outputDirectory = path.join(rootDirectory, "dist", "rgo_expansion");
const utf8Bom = "\uFEFF";
const vanillaDerivedEventPath =
  "in_game/events/0000_just_fruits_lancaster.txt";
const wineryBuildingsPath =
  "in_game/common/building_types/zzzzzz_just_fruits_wineries.txt";
const vineyardVillageProductionMethodPath =
  "in_game/common/production_methods/zzzzzz_just_fruits_vineyard_village.txt";

interface LocalConfig {
  gamePath: string;
  justGoodsGoodsDirectory: string;
  historicalRgosGlobalLocationTemplates: string;
}

interface PhaseOneGood {
  id: string;
  baseline: "cheese" | "potato";
  food?: number;
  defaultMarketPrice?: number;
  transportCost?: number;
  climateDemandModifiers?: Partial<Record<ClimateDemandClimate, number>>;
  rgb: [number, number, number];
  customTags: string[];
  marketAvailability: true;
  ageModifiers: AgeDemandCurve | null;
}

type ClimateDemandClimate =
  | "continental"
  | "oceanic"
  | "subtropical"
  | "tropical";

interface CheeseBaseline {
  food: number;
  defaultMarketPrice: number;
  transportCost: number;
  demandAdd: Record<string, number>;
  wealthImpactThreshold: Record<string, number>;
  popDemandWeight: number;
}

interface RgoAssignment {
  locationId: string;
  good: string;
}

type AgeDemandCurve = [number, number, number, number, number, number];

const ageIds = [
  "age_1_traditions",
  "age_2_renaissance",
  "age_3_discovery",
  "age_4_reformation",
  "age_5_absolutism",
  "age_6_revolutions",
] as const;

interface PhaseOneDecisions {
  tuberSourceInventory: string;
  sourceInventory: string;
  approvedProposalCount: number;
  assignmentCount: number;
  approvedTuberAssignmentCount: number;
  tuberHandoffs: Array<{ locationId: string; good: string }>;
  reviewedOverrides: Array<{
    locationId: string;
    expectedProposal: string;
    good: string;
    reason: string;
  }>;
  locationOverrides: Array<{
    locationId: string;
    good: string;
    reason: string;
  }>;
  wineToGrapes: {
    sourceGood: string;
    targetGood: string;
    locations: string[];
  };
  maianaAtoll: {
    locationId: string;
    justFruitsGood: string;
    supersededTuberProposal: string;
  };
}

interface BuildInput {
  goods: PhaseOneGood[];
  localizationFiles: Map<string, string>;
  cheeseBaseline: CheeseBaseline;
  assignments: RgoAssignment[];
  postLobbyRgoOverrides: RgoAssignment[];
  wineToGrapesLocations: string[];
  discoveryAreas: Map<string, string[]>;
  vanillaFruitBlock: string;
  vanillaPotatoBlock: string;
  lancasterEventOverride: string;
  wineryBuildings: string;
  vineyardVillageProductionMethod: string;
  artworkFiles: Map<string, Buffer>;
  metadata: string;
}

export function includeTuberHandoffPreview(
  assignments: RgoAssignment[],
  tuberHandoffs: RgoAssignment[],
  includePreview: boolean,
): RgoAssignment[] {
  return includePreview ? [...assignments, ...tuberHandoffs] : assignments;
}

function isRgbTuple(value: unknown): value is [number, number, number] {
  return (
    Array.isArray(value) &&
    value.length === 3 &&
    value.every(
      (component) =>
        typeof component === "number" &&
        Number.isInteger(component) &&
        component >= 0 &&
        component <= 255,
    )
  );
}

function isAgeDemandCurve(value: unknown): value is AgeDemandCurve {
  return (
    Array.isArray(value) &&
    value.length === ageIds.length &&
    value.every(
      (modifier) =>
        typeof modifier === "number" && Number.isFinite(modifier),
    )
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function requireRecord(value: unknown, description: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error(`${description} must be a JSON object`);
  }
  return value;
}

function requireString(
  record: Record<string, unknown>,
  key: string,
  description: string,
): string {
  const value = record[key];
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${description} ${key} must be a non-empty string`);
  }
  return value;
}

async function readJson(filePath: string): Promise<unknown> {
  return JSON.parse(await readFile(filePath, "utf8")) as unknown;
}

async function readLocalConfig(): Promise<LocalConfig> {
  const parsed = requireRecord(
    await readJson(path.join(rootDirectory, localConfigPath)),
    localConfigPath,
  );
  return {
    gamePath: requireString(parsed, "gamePath", localConfigPath),
    justGoodsGoodsDirectory: requireString(
      parsed,
      "justGoodsGoodsDirectory",
      localConfigPath,
    ),
    historicalRgosGlobalLocationTemplates: requireString(
      parsed,
      "historicalRgosGlobalLocationTemplates",
      localConfigPath,
    ),
  };
}

async function discoverSupportedLanguages(gamePath: string): Promise<string[]> {
  const localizationRoot = path.join(
    gamePath,
    "main_menu",
    "localization",
  );
  const languages: string[] = [];
  for (const entry of await readdir(localizationRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      continue;
    }
    const files = await readdir(path.join(localizationRoot, entry.name));
    if (files.includes(`goods_l_${entry.name}.yml`)) {
      languages.push(entry.name);
    }
  }
  if (!languages.includes("english")) {
    throw new Error(
      `Vanilla goods localizations under ${localizationRoot} are missing goods_l_english.yml`,
    );
  }
  return languages.sort();
}

function parseTopLevelIds(contents: string): Set<string> {
  const ids = new Set<string>();
  const normalized = contents.replace(/^\uFEFF/, "");
  for (const match of normalized.matchAll(/^([A-Za-z0-9_]+)\s*=\s*\{/gm)) {
    ids.add(match[1]);
  }
  return ids;
}

function extractBalancedBlock(contents: string, openBraceIndex: number): string {
  let depth = 0;
  let inComment = false;
  let inString = false;
  let escaped = false;
  for (let index = openBraceIndex; index < contents.length; index += 1) {
    const character = contents[index];
    if (inComment) {
      if (character === "\n") {
        inComment = false;
      }
      continue;
    }
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (character === "\\") {
        escaped = true;
      } else if (character === "\"") {
        inString = false;
      }
      continue;
    }
    if (character === "#") {
      inComment = true;
    } else if (character === "\"") {
      inString = true;
    } else if (character === "{") {
      depth += 1;
    } else if (character === "}") {
      depth -= 1;
      if (depth === 0) {
        return contents.slice(openBraceIndex + 1, index);
      }
    }
  }
  throw new Error("Unterminated game-data block");
}

export function parseLocationRawMaterials(
  contents: string,
): Map<string, string> {
  const normalized = contents.replace(/^\uFEFF/, "");
  const rawMaterials = new Map<string, string>();
  for (const match of normalized.matchAll(/^([A-Za-z0-9_]+)\s*=\s*\{/gm)) {
    const matchIndex = match.index;
    if (matchIndex === undefined) {
      throw new Error("Could not locate a top-level map entry");
    }
    const openBraceIndex = matchIndex + match[0].lastIndexOf("{");
    const block = extractBalancedBlock(normalized, openBraceIndex).replace(
      /#[^\r\n]*/g,
      "",
    );
    const rawMaterial = /\braw_material\s*=\s*([A-Za-z0-9_]+)/i.exec(block);
    if (!rawMaterial) {
      continue;
    }
    const locationId = match[1].toLowerCase();
    if (rawMaterials.has(locationId)) {
      throw new Error(`Duplicate map template for ${locationId}`);
    }
    rawMaterials.set(locationId, rawMaterial[1].toLowerCase());
  }
  return rawMaterials;
}

export function parseLocationRgoSetters(contents: string): Map<string, string> {
  const normalized = contents.replace(/^\uFEFF/, "").replace(/#[^\r\n]*/g, "");
  const setters = new Map<string, string>();
  for (const match of normalized.matchAll(
    /\blocation:([A-Za-z0-9_]+)\s*=\s*\{/g,
  )) {
    const matchIndex = match.index;
    if (matchIndex === undefined) {
      throw new Error("Could not locate a scripted location scope");
    }
    const openBraceIndex = matchIndex + match[0].lastIndexOf("{");
    const block = extractBalancedBlock(normalized, openBraceIndex);
    const locationId = match[1].toLowerCase();
    for (const change of block.matchAll(
      /\bchange_raw_material\s*=\s*goods:([A-Za-z0-9_]+)/gi,
    )) {
      const good = change[1].toLowerCase();
      const previousGood = setters.get(locationId);
      if (previousGood !== undefined && previousGood !== good) {
        throw new Error(
          `Conflicting Just Goods startup RGO setters for ${locationId}: ${previousGood} and ${good}`,
        );
      }
      setters.set(locationId, good);
    }
  }
  return setters;
}

export async function readJustGoodsStartupRgoAssignments(
  justGoodsCommonDirectory: string,
): Promise<Map<string, string>> {
  const assignments = new Map<string, string>();
  const sourceFiles: string[] = [];
  const scriptedEffectsDirectory = path.join(
    justGoodsCommonDirectory,
    "scripted_effects",
  );
  const scriptedEffectEntries = await readdir(scriptedEffectsDirectory, {
    withFileTypes: true,
  });
  sourceFiles.push(
    ...scriptedEffectEntries
      .filter(
        (entry) =>
          entry.isFile() && /_rgo_effects\.txt$/i.test(entry.name),
      )
      .map((entry) => path.join(scriptedEffectsDirectory, entry.name)),
  );
  const onActionDirectory = path.join(justGoodsCommonDirectory, "on_action");
  const onActionEntries = await readdir(onActionDirectory, {
    withFileTypes: true,
  });
  for (const entry of onActionEntries.filter(
    (candidate) =>
      candidate.isFile() && path.extname(candidate.name) === ".txt",
  )) {
    const filePath = path.join(onActionDirectory, entry.name);
    const contents = await readFile(filePath, "utf8");
    if (
      /\bon_game_start\s*=/i.test(contents) &&
      /\bchange_raw_material\s*=/i.test(contents)
    ) {
      sourceFiles.push(filePath);
    }
  }
  if (sourceFiles.length === 0) {
    throw new Error("Installed Just Goods source has no startup RGO setters");
  }
  for (const filePath of sourceFiles) {
    const contents = await readFile(filePath, "utf8");
    for (const [locationId, good] of parseLocationRgoSetters(contents)) {
      const previousGood = assignments.get(locationId);
      if (previousGood !== undefined && previousGood !== good) {
        throw new Error(
          `Conflicting Just Goods startup RGO setters for ${locationId}: ${previousGood} and ${good}`,
        );
      }
      assignments.set(locationId, good);
    }
  }
  return assignments;
}

export function resolveEffectiveRgoLocations(
  mapRawMaterials: ReadonlyMap<string, string>,
  startupOverrides: ReadonlyMap<string, string>,
  good: string,
): string[] {
  const effectiveRawMaterials = new Map(mapRawMaterials);
  for (const [locationId, assignedGood] of startupOverrides) {
    effectiveRawMaterials.set(locationId, assignedGood);
  }
  return [...effectiveRawMaterials]
    .filter(([, assignedGood]) => assignedGood === good)
    .map(([locationId]) => locationId)
    .sort();
}

export function resolvePostLobbyRgoOverrides(
  assignments: readonly RgoAssignment[],
  justGoodsStartupAssignments: ReadonlyMap<string, string>,
): RgoAssignment[] {
  return assignments
    .filter((assignment) => {
      const justGoodsGood = justGoodsStartupAssignments.get(
        assignment.locationId,
      );
      return justGoodsGood !== undefined && justGoodsGood !== assignment.good;
    })
    .map(({ locationId, good }) => ({ locationId, good }))
    .sort((first, second) =>
      first.locationId.localeCompare(second.locationId),
    );
}

async function readTopLevelIdsFromDirectory(
  directory: string,
): Promise<Set<string>> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && path.extname(entry.name) === ".txt")
    .map((entry) => path.join(directory, entry.name));
  const idSets = await Promise.all(
    files.map(async (filePath) =>
      parseTopLevelIds(await readFile(filePath, "utf8")),
    ),
  );
  return new Set(idSets.flatMap((ids) => [...ids]));
}

async function readGameReadyArtwork(): Promise<Map<string, Buffer>> {
  const graphicsRoot = path.join(rootDirectory, "main_menu", "gfx");
  const assets = new Map<string, Buffer>();
  async function visit(directory: string): Promise<void> {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      const filePath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        await visit(filePath);
      } else if (entry.isFile() && path.extname(entry.name) === ".dds") {
        const relativePath = path
          .relative(rootDirectory, filePath)
          .split(path.sep)
          .join("/");
        assets.set(relativePath, await readFile(filePath));
      }
    }
  }
  await visit(graphicsRoot);
  return assets;
}

function extractTopLevelBlock(contents: string, id: string): string {
  const escapedId = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(
    `^[ \\t]*${escapedId}[ \\t]*=[ \\t]*\\{`,
    "m",
  ).exec(contents);
  if (!match || match.index === undefined) {
    throw new Error(`Could not find the ${id} definition`);
  }
  const openingBrace = contents.indexOf("{", match.index);
  let depth = 0;
  let inString = false;
  let escaped = false;
  let inComment = false;

  for (let index = openingBrace; index < contents.length; index += 1) {
    const character = contents[index];
    if (inComment) {
      if (character === "\n") {
        inComment = false;
      }
      continue;
    }
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (character === "\\") {
        escaped = true;
      } else if (character === '"') {
        inString = false;
      }
      continue;
    }
    if (character === "#") {
      inComment = true;
    } else if (character === '"') {
      inString = true;
    } else if (character === "{") {
      depth += 1;
    } else if (character === "}") {
      depth -= 1;
      if (depth === 0) {
        return contents.slice(match.index, index + 1);
      }
    }
  }
  throw new Error(`The ${id} definition has unbalanced braces`);
}

export function resolveMadagascarFruitGoods(
  assignments: Array<{ locationId: string; good: string }>,
  mapDefinitions: string,
  knownLocationIds: ReadonlySet<string>,
  fruitGoodIds: ReadonlySet<string>,
): string[] {
  const regionBlock = extractTopLevelBlock(
    mapDefinitions.replace(/^\uFEFF/, ""),
    "madagascar_region",
  );
  const regionTokens = new Set(
    regionBlock.replace(/#.*$/gm, "").match(/[a-z0-9_]+/g) ?? [],
  );
  const regionLocationIds = new Set(
    [...knownLocationIds].filter((locationId) => regionTokens.has(locationId)),
  );
  if (regionLocationIds.size === 0) {
    throw new Error("Vanilla Madagascar region has no recognized locations");
  }

  const fruitGoods = [
    ...new Set(
      assignments
        .filter(
          ({ locationId, good }) =>
            regionLocationIds.has(locationId) && fruitGoodIds.has(good),
        )
        .map(({ good }) => good),
    ),
  ].sort();
  if (fruitGoods.length === 0) {
    throw new Error("No Just Fruits goods are assigned in Madagascar");
  }
  return fruitGoods;
}

export function resolveGoodDiscoveryAreas(
  assignments: Array<{ locationId: string; good: string }>,
  mapDefinitions: string,
  knownLocationIds: ReadonlySet<string>,
  goodIds: ReadonlySet<string>,
): Map<string, string[]> {
  const normalized = mapDefinitions
    .replace(/^\uFEFF/, "")
    .replace(/#[^\r\n]*/g, "");
  const areasByLocation = new Map<string, Set<string>>();
  const blockDefinitions: Array<{
    id: string;
    openingBrace: number;
    depth: number;
    isArea: boolean;
  }> = [];
  const blockStack: typeof blockDefinitions = [];
  let depth = 0;
  let cursor = 0;

  for (const match of normalized.matchAll(/([A-Za-z0-9_]+)\s*=\s*\{/g)) {
    if (match.index === undefined) {
      throw new Error("Could not locate a map block definition");
    }
    while (cursor < match.index) {
      if (normalized[cursor] === "{") {
        depth++;
      } else if (normalized[cursor] === "}") {
        depth--;
      }
      cursor++;
    }
    const openingBrace = normalized.indexOf("{", match.index);
    const block = {
      id: match[1].toLowerCase(),
      openingBrace,
      depth,
      isArea: match[1].toLowerCase().endsWith("_area"),
    };
    while (
      blockStack.length > 0 &&
      blockStack[blockStack.length - 1].depth >= block.depth
    ) {
      blockStack.pop();
    }
    const parent = blockStack[blockStack.length - 1];
    if (
      block.id.endsWith("_province") &&
      parent?.depth === block.depth - 1
    ) {
      parent.isArea = true;
    }
    blockDefinitions.push(block);
    blockStack.push(block);
    depth++;
    cursor = openingBrace + 1;
  }

  for (const { id: areaId, openingBrace, isArea } of blockDefinitions) {
    if (!isArea) {
      continue;
    }
    const areaBlock = extractBalancedBlock(normalized, openingBrace);
    for (const token of areaBlock.match(/[A-Za-z0-9_]+/g) ?? []) {
      const locationId = token.toLowerCase();
      if (!knownLocationIds.has(locationId)) {
        continue;
      }
      const areas = areasByLocation.get(locationId) ?? new Set<string>();
      areas.add(areaId);
      areasByLocation.set(locationId, areas);
    }
  }

  const areasByGood = new Map<string, Set<string>>(
    [...goodIds].map((good) => [good, new Set<string>()]),
  );
  for (const { locationId, good } of assignments) {
    if (!goodIds.has(good)) {
      continue;
    }
    const areas = areasByLocation.get(locationId);
    if (!areas || areas.size === 0) {
      throw new Error(
        `RGO assignment ${locationId}=${good} has no installed map area`,
      );
    }
    for (const area of areas) {
      const areasForGood = areasByGood.get(good);
      if (!areasForGood) {
        throw new Error(`Could not find discovery area set for ${good}`);
      }
      areasForGood.add(area);
    }
  }

  return new Map(
    [...areasByGood].map(([good, areas]) => {
      if (areas.size === 0) {
        throw new Error(`RGO good ${good} has no assigned discovery areas`);
      }
      return [good, [...areas].sort()];
    }),
  );
}

export function renderLancasterEventOverride(
  vanillaEventFile: string,
  madagascarFruitGoods: string[],
): string {
  const normalized = vanillaEventFile
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n");
  if (!/^[ \t]*namespace[ \t]*=[ \t]*flavor_eng[ \t]*$/m.test(normalized)) {
    throw new Error("Installed flavor_ENG.txt has no flavor_eng namespace");
  }
  if (
    madagascarFruitGoods.length === 0 ||
    madagascarFruitGoods.some((good) => !/^[a-z0-9_]+$/.test(good)) ||
    new Set(madagascarFruitGoods).size !== madagascarFruitGoods.length
  ) {
    throw new Error("Madagascar fruit goods must be unique valid good IDs");
  }

  const event = extractTopLevelBlock(normalized, "flavor_eng.155");
  const fruitChecks = [
    ...event.matchAll(
      /^([ \t]*)is_produced_in_market = goods:fruit[ \t]*$/gm,
    ),
  ];
  if (fruitChecks.length !== 1) {
    throw new Error(
      "Installed flavor_eng.155 no longer has exactly one Madagascar Fruit market check",
    );
  }

  const [fruitCheck] = fruitChecks;
  const indentation = fruitCheck[1];
  const replacement = [
    `${indentation}OR = {`,
    ...madagascarFruitGoods.map(
      (good) => `${indentation}\tis_produced_in_market = goods:${good}`,
    ),
    `${indentation}}`,
  ].join("\n");
  const patchedEvent =
    event.slice(0, fruitCheck.index) +
    replacement +
    event.slice(fruitCheck.index + fruitCheck[0].length);
  return `namespace = flavor_eng\n\n${patchedEvent}\n`;
}

function parseNumericAssignments(
  contents: string,
  description: string,
): Record<string, number> {
  const assignments: Record<string, number> = {};
  for (const match of contents.matchAll(
    /^[ \t]*([A-Za-z0-9_]+)[ \t]*=[ \t]*(-?(?:\d+(?:\.\d*)?|\.\d+))[ \t]*$/gm,
  )) {
    const key = match[1];
    if (key in assignments) {
      throw new Error(`${description} contains duplicate ${key} values`);
    }
    assignments[key] = Number(match[2]);
  }
  if (Object.keys(assignments).length === 0) {
    throw new Error(`${description} contains no numeric assignments`);
  }
  return assignments;
}

function requireNumericAssignment(
  contents: string,
  key: string,
  description: string,
): number {
  const values = parseNumericAssignments(contents, description);
  const value = values[key];
  if (value === undefined) {
    throw new Error(`${description} is missing ${key}`);
  }
  return value;
}

export function parseCheeseBaseline(
  cheeseGoodBlock: string,
  cheesePopDemandBlock: string,
): CheeseBaseline {
  const demandAddBlock = extractTopLevelBlock(cheeseGoodBlock, "demand_add");
  const wealthThresholdBlock = extractTopLevelBlock(
    cheeseGoodBlock,
    "wealth_impact_threshold",
  );
  const popDemand = parseNumericAssignments(
    cheesePopDemandBlock,
    "Just Goods Cheese pop_demand",
  );
  const popDemandWeight = popDemand.cheese;
  if (popDemandWeight === undefined) {
    throw new Error("Just Goods Cheese pop_demand is missing cheese");
  }
  return {
    food: requireNumericAssignment(cheeseGoodBlock, "food", "Just Goods Cheese"),
    defaultMarketPrice: requireNumericAssignment(
      cheeseGoodBlock,
      "default_market_price",
      "Just Goods Cheese",
    ),
    transportCost: requireNumericAssignment(
      cheeseGoodBlock,
      "transport_cost",
      "Just Goods Cheese",
    ),
    demandAdd: parseNumericAssignments(
      demandAddBlock,
      "Just Goods Cheese demand_add",
    ),
    wealthImpactThreshold: parseNumericAssignments(
      wealthThresholdBlock,
      "Just Goods Cheese wealth_impact_threshold",
    ),
    popDemandWeight,
  };
}

function replaceTopLevelScalar(
  contents: string,
  key: string,
  value: number,
): string {
  const pattern = new RegExp(
    `^([ \\t]*)${key}[ \\t]*=[ \\t]*[^\\r\\n]+$`,
    "gm",
  );
  const matches = [...contents.matchAll(pattern)];
  if (matches.length !== 1) {
    throw new Error(
      `Expected one top-level ${key} value in the source good definition`,
    );
  }
  return contents.replace(pattern, (_line, indentation: string) =>
    `${indentation}${key} = ${value}`,
  );
}

function replaceTopLevelBlock(
  contents: string,
  key: string,
  replacement: string,
): string {
  const pattern = new RegExp(`^[ \\t]*${key}[ \\t]*=[ \\t]*\\{`, "m");
  const match = pattern.exec(contents);
  if (!match || match.index === undefined) {
    throw new Error(
      `Expected a top-level ${key} block in the source good definition`,
    );
  }
  const block = extractTopLevelBlock(contents, key);
  return (
    contents.slice(0, match.index) +
    replacement +
    contents.slice(match.index + block.length)
  );
}

function transformVanillaFruitBlock(
  vanillaFruitBlock: string,
  good: PhaseOneGood,
  baseline: CheeseBaseline,
): string {
  if (
    /^[ \t]*no_demand_if_no_market_availability[ \t]*=/m.test(
      vanillaFruitBlock,
    )
  ) {
    throw new Error(
      "The vanilla fruit definition unexpectedly has a market-availability gate",
    );
  }
  let colorReplacements = 0;
  let transformed = vanillaFruitBlock
    .replace(/^fruit(?=[ \t]*=)/m, good.id)
    .replace(
      /^([ \t]*color[ \t]*=[ \t]*)goods_fruit([ \t]*)$/gm,
      (_line, prefix: string, suffix: string) => {
        colorReplacements += 1;
        return `${prefix}goods_${good.id}${suffix}`;
      },
    );
  if (!transformed.startsWith(`${good.id} = {`) || colorReplacements !== 1) {
    throw new Error(
      `Could not safely specialize the vanilla fruit definition for ${good.id}`,
    );
  }
  const defaultMarketPrice =
    good.defaultMarketPrice ?? baseline.defaultMarketPrice;
  transformed = replaceTopLevelScalar(transformed, "food", baseline.food);
  transformed = replaceTopLevelScalar(
    transformed,
    "default_market_price",
    defaultMarketPrice,
  );
  transformed = replaceTopLevelScalar(
    transformed,
    "transport_cost",
    good.transportCost ?? baseline.transportCost,
  );
  const demandAdd = `\tdemand_add = {\n${Object.entries(baseline.demandAdd)
    .map(([popType, value]) => `\t\t${popType} = ${value}`)
    .join("\n")}\n\t}`;
  transformed = replaceTopLevelBlock(transformed, "demand_add", demandAdd);
  transformed = replaceTopLevelBlock(transformed, "demand_multiply", "");

  const wealthThreshold = `wealth_impact_threshold = {\n${Object.entries(
    baseline.wealthImpactThreshold,
  )
    .map(([popType, value]) => `\t\t${popType} = ${value}`)
    .join("\n")}\n\t}`;
  const additions = [
    ...(defaultMarketPrice >= 3 ? [wealthThreshold] : []),
    "no_demand_if_no_market_availability = yes",
    `custom_tags = { ${good.customTags.join(" ")} }`,
  ].join("\n\t");
  if (!transformed.endsWith("\n}")) {
    throw new Error(`The ${good.id} definition has no final closing brace`);
  }
  return `${transformed.slice(0, -2)}\n\t${additions}\n}`;
}

function transformVanillaPotatoBlock(
  vanillaPotatoBlock: string,
  good: PhaseOneGood,
): string {
  if (
    /^[ \t]*no_demand_if_no_market_availability[ \t]*=/m.test(
      vanillaPotatoBlock,
    )
  ) {
    throw new Error(
      "The vanilla potato definition unexpectedly has a market-availability gate",
    );
  }
  let transformed = vanillaPotatoBlock.replace(/^potato(?=[ \t]*=)/m, good.id);
  let colorReplacements = 0;
  transformed = transformed.replace(
    /^([ \t]*color[ \t]*=[ \t]*)goods_potato([ \t]*)$/gm,
    (_line, prefix: string, suffix: string) => {
      colorReplacements += 1;
      return `${prefix}goods_${good.id}${suffix}`;
    },
  );
  if (
    !transformed.startsWith(`${good.id} = {`) ||
    colorReplacements !== 1
  ) {
    throw new Error(
      `Could not safely specialize the vanilla potato definition for ${good.id}`,
    );
  }
  if (good.food !== undefined) {
    transformed = replaceTopLevelScalar(transformed, "food", good.food);
  }
  transformed = replaceTopLevelBlock(
    transformed,
    "custom_tags",
    `custom_tags = { ${good.customTags.join(" ")} }`,
  );

  const locationPotential = extractTopLevelBlock(
    transformed,
    "location_potential",
  );
  let tropicalExclusionsRemoved = 0;
  const locationPotentialWithoutTropicalExclusion =
    locationPotential.replace(
      /^[ \t]*climate[ \t]*=[ \t]*tropical[ \t]*\r?\n?/gm,
      () => {
        tropicalExclusionsRemoved += 1;
        return "";
      },
    );
  if (tropicalExclusionsRemoved !== 1) {
    throw new Error(
      `Expected one tropical location exclusion in the vanilla potato definition for ${good.id}`,
    );
  }
  transformed = replaceTopLevelBlock(
    transformed,
    "location_potential",
    locationPotentialWithoutTropicalExclusion,
  );

  const originPattern = /^[ \t]*origin_in_new_world[ \t]*=[ \t]*yes[ \t]*\r?\n?/gm;
  const originMatches = [...transformed.matchAll(originPattern)];
  const isNewWorldGood = good.customTags.includes("new_world_goods");
  if (originMatches.length !== 1) {
    throw new Error(
      `Vanilla potato origin flag does not match the expected baseline for ${good.id}`,
    );
  }
  if (!isNewWorldGood) {
    transformed = transformed.replace(originPattern, "");
  }
  const definition = transformed.trimEnd();
  const definitionWithoutClosingBrace = definition.slice(0, -1).trimEnd();
  const climateDemandModifier = good.climateDemandModifiers
    ? `\n\tclimate_demand_modifier = {\n${Object.entries(
        good.climateDemandModifiers,
      )
        .map(([climate, factor]) => `\t\t${climate} = ${factor}`)
        .join("\n")}\n\t}`
    : "";
  return `${definitionWithoutClosingBrace}${climateDemandModifier}\n\tno_demand_if_no_market_availability = yes\n}\n`;
}

export function parseGoodsConfig(value: unknown): PhaseOneGood[] {
  const record = requireRecord(value, "config/phase-one-rgo-goods.json");
  if (record.version !== 1 || !Array.isArray(record.goods)) {
    throw new Error("Phase 1 goods config has an unsupported format");
  }
  return record.goods.map((value, index): PhaseOneGood => {
    const good = requireRecord(value, `Phase 1 good ${index + 1}`);
    const id = requireString(good, "id", `Phase 1 good ${index + 1}`);
    if (
      !/^[a-z0-9_]+$/.test(id) ||
      !isRgbTuple(good.rgb)
    ) {
      throw new Error(`Phase 1 good ${id} has an invalid ID or RGB color`);
    }
    const baseline = good.baseline ?? "cheese";
    if (baseline !== "cheese" && baseline !== "potato") {
      throw new Error(`Phase 1 good ${id} has an unsupported baseline`);
    }
    if (
      !Array.isArray(good.customTags) ||
      good.customTags.length === 0 ||
      !good.customTags.every(
        (tag) => typeof tag === "string" && /^[a-z0-9_]+$/.test(tag),
      ) ||
      new Set(good.customTags).size !== good.customTags.length
    ) {
      throw new Error(
        `Phase 1 good ${id} must have unique, valid custom origin tags`,
      );
    }
    const demand = requireRecord(good.demand, `Phase 1 good ${id} demand`);
    if (demand.marketAvailability !== true) {
      throw new Error(
        `Phase 1 good ${id} must require market availability for pop demand`,
      );
    }
    const ageModifiers = demand.ageModifiers;
    if (ageModifiers !== null && !isAgeDemandCurve(ageModifiers)) {
      throw new Error(
        `Phase 1 good ${id} ageModifiers must be null or contain six finite values`,
      );
    }
    const defaultMarketPrice = good.defaultMarketPrice;
    if (
      defaultMarketPrice !== undefined &&
      (typeof defaultMarketPrice !== "number" ||
        !Number.isFinite(defaultMarketPrice) ||
        defaultMarketPrice <= 0)
    ) {
      throw new Error(
        `Phase 1 good ${id} defaultMarketPrice must be a positive finite number`,
      );
    }
    const food = good.food;
    if (
      food !== undefined &&
      (typeof food !== "number" || !Number.isFinite(food) || food < 0)
    ) {
      throw new Error(
        `Phase 1 good ${id} food must be a non-negative finite number`,
      );
    }
    const transportCost = good.transportCost;
    if (
      transportCost !== undefined &&
      (typeof transportCost !== "number" ||
        !Number.isFinite(transportCost) ||
        transportCost <= 0)
    ) {
      throw new Error(
        `Phase 1 good ${id} transportCost must be a positive finite number`,
      );
    }
    let climateDemandModifiers:
      | PhaseOneGood["climateDemandModifiers"]
      | undefined;
    if (good.climateDemandModifiers !== undefined) {
      if (baseline !== "potato") {
        throw new Error(
          `Phase 1 good ${id} climateDemandModifiers require the potato baseline`,
        );
      }
      const modifiers = requireRecord(
        good.climateDemandModifiers,
        `Phase 1 good ${id} climateDemandModifiers`,
      );
      const entries = Object.entries(modifiers);
      if (entries.length === 0) {
        throw new Error(
          `Phase 1 good ${id} climateDemandModifiers must not be empty`,
        );
      }
      const parsedModifiers: Partial<
        Record<ClimateDemandClimate, number>
      > = {};
      for (const [climate, factor] of entries) {
        if (
          (climate !== "continental" &&
            climate !== "oceanic" &&
            climate !== "subtropical" &&
            climate !== "tropical") ||
          typeof factor !== "number" ||
          !Number.isFinite(factor) ||
          factor < 0
        ) {
          throw new Error(
            `Phase 1 good ${id} climateDemandModifiers must use supported climates and non-negative finite factors`,
          );
        }
        parsedModifiers[climate] = factor;
      }
      climateDemandModifiers = parsedModifiers;
    }
    return {
      id,
      baseline,
      food,
      defaultMarketPrice,
      transportCost,
      climateDemandModifiers,
      rgb: good.rgb,
      customTags: good.customTags,
      marketAvailability: demand.marketAvailability,
      ageModifiers,
    };
  });
}

function parseDecisionConfig(value: unknown): PhaseOneDecisions {
  const record = requireRecord(value, "config/phase-one-rgo-decisions.json");
  if (
    record.version !== 3 ||
    typeof record.approvedProposalCount !== "number" ||
    typeof record.assignmentCount !== "number" ||
    typeof record.approvedTuberAssignmentCount !== "number" ||
    !Array.isArray(record.tuberHandoffs) ||
    !Array.isArray(record.reviewedOverrides) ||
    !Array.isArray(record.locationOverrides)
  ) {
    throw new Error("Phase 1 decision config has an unsupported format");
  }
  const handoffs = record.tuberHandoffs.map((value, index) => {
    const handoff = requireRecord(value, `Tuber handoff ${index + 1}`);
    return {
      locationId: requireString(handoff, "locationId", "Tuber handoff"),
      good: requireString(handoff, "good", "Tuber handoff"),
    };
  });
  const reviewedOverrides = record.reviewedOverrides.map((value, index) => {
    const override = requireRecord(
      value,
      `Reviewed location override ${index + 1}`,
    );
    return {
      locationId: requireString(
        override,
        "locationId",
        "Reviewed location override",
      ),
      expectedProposal: requireString(
        override,
        "expectedProposal",
        "Reviewed location override",
      ),
      good: requireString(override, "good", "Reviewed location override"),
      reason: requireString(
        override,
        "reason",
        "Reviewed location override",
      ),
    };
  });
  const locationOverrides = record.locationOverrides.map((value, index) => {
    const override = requireRecord(
      value,
      `Map-review location override ${index + 1}`,
    );
    return {
      locationId: requireString(
        override,
        "locationId",
        "Map-review location override",
      ),
      good: requireString(override, "good", "Map-review location override"),
      reason: requireString(
        override,
        "reason",
        "Map-review location override",
      ),
    };
  });
  const wineToGrapes = requireRecord(
    record.wineToGrapes,
    "Wine-to-Grapes decision",
  );
  if (!Array.isArray(wineToGrapes.locations)) {
    throw new Error("Wine-to-Grapes decision has no locations array");
  }
  const wineLocations = wineToGrapes.locations.map((locationId, index) => {
    if (typeof locationId !== "string" || locationId.length === 0) {
      throw new Error(
        `Wine-to-Grapes location ${index + 1} must be a non-empty string`,
      );
    }
    return locationId;
  });
  if (new Set(wineLocations).size !== wineLocations.length) {
    throw new Error("Wine-to-Grapes decision contains duplicate locations");
  }
  const maiana = requireRecord(record.maianaAtoll, "Maiana Atoll decision");
  return {
    tuberSourceInventory: requireString(
      record,
      "tuberSourceInventory",
      "Phase 1 decision config",
    ),
    sourceInventory: requireString(
      record,
      "sourceInventory",
      "Phase 1 decision config",
    ),
    approvedProposalCount: record.approvedProposalCount,
    assignmentCount: record.assignmentCount,
    approvedTuberAssignmentCount: record.approvedTuberAssignmentCount,
    tuberHandoffs: handoffs,
    reviewedOverrides,
    locationOverrides,
    wineToGrapes: {
      sourceGood: requireString(
        wineToGrapes,
        "sourceGood",
        "Wine-to-Grapes decision",
      ),
      targetGood: requireString(
        wineToGrapes,
        "targetGood",
        "Wine-to-Grapes decision",
      ),
      locations: wineLocations,
    },
    maianaAtoll: {
      locationId: requireString(maiana, "locationId", "Maiana Atoll decision"),
      justFruitsGood: requireString(
        maiana,
        "justFruitsGood",
        "Maiana Atoll decision",
      ),
      supersededTuberProposal: requireString(
        maiana,
        "supersededTuberProposal",
        "Maiana Atoll decision",
      ),
    },
  };
}

function assertSameIds(
  expected: Iterable<string>,
  actual: Iterable<string>,
  description: string,
): void {
  const expectedSet = new Set(expected);
  const actualSet = new Set(actual);
  const missing = [...expectedSet].filter((id) => !actualSet.has(id));
  const unexpected = [...actualSet].filter((id) => !expectedSet.has(id));
  if (missing.length || unexpected.length) {
    throw new Error(
      `${description} differs; missing: ${missing.join(", ") || "none"}; unexpected: ${unexpected.join(", ") || "none"}`,
    );
  }
}

async function loadBuildInput(
  includeTuberPreview = false,
): Promise<BuildInput> {
  const localConfig = await readLocalConfig();
  const gamePath = path.resolve(rootDirectory, localConfig.gamePath);
  const localizationLanguages = await discoverSupportedLanguages(gamePath);
  const justGoodsGoodsDirectory = path.resolve(
    rootDirectory,
    localConfig.justGoodsGoodsDirectory,
  );
  const globalLocationTemplatesPath = path.resolve(
    rootDirectory,
    localConfig.historicalRgosGlobalLocationTemplates,
  );
  const decisions = parseDecisionConfig(
    await readJson(
      path.join(rootDirectory, "config", "phase-one-rgo-decisions.json"),
    ),
  );
  const goods = parseGoodsConfig(
    await readJson(
      path.join(rootDirectory, "config", "phase-one-rgo-goods.json"),
    ),
  );
  if (new Set(goods.map((good) => good.id)).size !== goods.length) {
    throw new Error("Phase 1 goods config contains duplicate IDs");
  }
  const localizationFiles = await loadLocalizationFiles(
    localizationLanguages,
    goods,
  );

  const researchConfig = requireRecord(
    await readJson(
      path.join(rootDirectory, "config", "rgo-research-crops.json"),
    ),
    "config/rgo-research-crops.json",
  );
  if (!Array.isArray(researchConfig.plannedRgos)) {
    throw new Error("RGO research config has no plannedRgos array");
  }
  const plannedRgoIds = researchConfig.plannedRgos.map((entry, index) => {
    const plannedRgo = requireRecord(entry, `Planned RGO ${index + 1}`);
    return requireString(plannedRgo, "id", `Planned RGO ${index + 1}`);
  });
  assertSameIds(
    goods.map((good) => good.id),
    plannedRgoIds,
    "Phase 1 goods and research catalog",
  );

  const inventory = await readFile(
    path.join(rootDirectory, decisions.sourceInventory),
    "utf8",
  );
  const reviewDecisions = parseFruitReviewDecisions(inventory);
  const tuberInventory = await readFile(
    path.join(rootDirectory, decisions.tuberSourceInventory),
    "utf8",
  );
  const tuberReviewDecisions = parseTuberReviewDecisions(tuberInventory);
  const tuberAssignments = tuberReviewDecisions.flatMap((decision) => {
    if (!decision.proposedRgo || decision.proposedRgo === "legumes") {
      return [];
    }
    if (
      !goods.some(
        (good) =>
          good.id === decision.proposedRgo && good.baseline === "potato",
      )
    ) {
      throw new Error(
        `Tuber review proposal for ${decision.locationId} is not a configured tuber good: ${decision.proposedRgo}`,
      );
    }
    return [{ locationId: decision.locationId, good: decision.proposedRgo }];
  });
  if (tuberAssignments.length !== decisions.approvedTuberAssignmentCount) {
    throw new Error(
      `Approved tuber assignment count is ${tuberAssignments.length}; expected ${decisions.approvedTuberAssignmentCount}`,
    );
  }
  const handoffIds = decisions.tuberHandoffs.map(
    (handoff) => handoff.locationId,
  );
  if (new Set(handoffIds).size !== handoffIds.length) {
    throw new Error("Phase 1 decision config contains duplicate tuber handoffs");
  }
  const actualHandoffIds = reviewDecisions
    .filter(
      (row) => row.proposedRgo === null || row.proposedRgo === "taro",
    )
    .map((row) => row.locationId);
  assertSameIds(
    handoffIds,
    actualHandoffIds,
    "Approved tuber handoffs and unimplemented proposals",
  );
  const approvedProposalCount = reviewDecisions.filter(
    (row) => row.proposedRgo !== null,
  ).length;
  if (approvedProposalCount !== decisions.approvedProposalCount) {
    throw new Error(
      `Approved proposal count is ${approvedProposalCount}; expected ${decisions.approvedProposalCount}`,
    );
  }

  const assignments = reviewDecisions.flatMap((row) => {
    if (handoffIds.includes(row.locationId)) {
      return [];
    }
    if (!row.proposedRgo) {
      throw new Error(`No approved RGO exists for ${row.locationId}`);
    }
    return [{ locationId: row.locationId, good: row.proposedRgo }];
  });
  const reviewedOverrideIds = decisions.reviewedOverrides.map(
    (override) => override.locationId,
  );
  if (new Set(reviewedOverrideIds).size !== reviewedOverrideIds.length) {
    throw new Error("Phase 1 decision config contains duplicate reviewed overrides");
  }
  for (const override of decisions.reviewedOverrides) {
    const reviewDecision = reviewDecisions.find(
      (row) => row.locationId === override.locationId,
    );
    const assignmentIndex = assignments.findIndex(
      (assignment) => assignment.locationId === override.locationId,
    );
    if (
      !reviewDecision ||
      reviewDecision.proposedRgo !== override.expectedProposal ||
      assignmentIndex < 0
    ) {
      throw new Error(
        `Reviewed override for ${override.locationId} no longer matches proposal ${override.expectedProposal}`,
      );
    }
    assignments[assignmentIndex] = {
      locationId: override.locationId,
      good: override.good,
    };
  }
  const reviewLocationIds = new Set(
    reviewDecisions.map((row) => row.locationId),
  );
  const overrideIds = decisions.locationOverrides.map(
    (override) => override.locationId,
  );
  if (new Set(overrideIds).size !== overrideIds.length) {
    throw new Error("Phase 1 decision config contains duplicate location overrides");
  }
  for (const override of decisions.locationOverrides) {
    if (reviewLocationIds.has(override.locationId)) {
      throw new Error(
        `Map-review override ${override.locationId} duplicates a reviewed fruit location`,
      );
    }
    assignments.push({
      locationId: override.locationId,
      good: override.good,
    });
  }
  assignments.push(
    ...decisions.wineToGrapes.locations.map((locationId) => ({
      locationId,
      good: decisions.wineToGrapes.targetGood,
    })),
  );
  assignments.push(...tuberAssignments);
  const assignmentsWithTuberPreview = includeTuberHandoffPreview(
    assignments,
    decisions.tuberHandoffs,
    includeTuberPreview,
  );
  if (
    new Set(
      assignmentsWithTuberPreview.map((assignment) => assignment.locationId),
    ).size !== assignmentsWithTuberPreview.length
  ) {
    throw new Error("Phase 1 RGO decision sources contain duplicate locations");
  }
  const expectedAssignmentCount =
    decisions.assignmentCount +
    decisions.approvedTuberAssignmentCount +
    (includeTuberPreview ? decisions.tuberHandoffs.length : 0);
  if (assignmentsWithTuberPreview.length !== expectedAssignmentCount) {
    throw new Error(
      `Starting assignment count is ${assignmentsWithTuberPreview.length}; expected ${expectedAssignmentCount}`,
    );
  }

  const maianaDecision = reviewDecisions.find(
    (row) => row.locationId === decisions.maianaAtoll.locationId,
  );
  if (maianaDecision?.proposedRgo !== decisions.maianaAtoll.justFruitsGood) {
    throw new Error("Maiana Atoll must retain the approved coconut assignment");
  }
  if (
    decisions.maianaAtoll.justFruitsGood !== "coconut" ||
    decisions.maianaAtoll.supersededTuberProposal !== "taro"
  ) {
    throw new Error(
      "Maiana Atoll's approved coconut-over-taro integration decision changed",
    );
  }

  const vanillaLocationTemplates = await readFile(
    path.join(gamePath, "in_game", "map_data", "location_templates.txt"),
    "utf8",
  );
  const globalLocationTemplates = await readFile(
    globalLocationTemplatesPath,
    "utf8",
  );
  const vanillaLocationIds = parseTopLevelIds(vanillaLocationTemplates);
  const globalLocationIds = parseTopLevelIds(globalLocationTemplates);
  assertSameIds(
    vanillaLocationIds,
    globalLocationIds,
    "Vanilla and Historical RGOs - Global location templates",
  );
  const vanillaMapDefinitions = await readFile(
    path.join(gamePath, "in_game", "map_data", "definitions.txt"),
    "utf8",
  );
  const fruitGoodIds = new Set(
    goods
      .filter((good) => good.baseline === "cheese")
      .map((good) => good.id),
  );
  const madagascarFruitGoods = resolveMadagascarFruitGoods(
    assignmentsWithTuberPreview,
    vanillaMapDefinitions,
    vanillaLocationIds,
    fruitGoodIds,
  );
  const discoveryGoodIds = new Set(goods.map((good) => good.id));
  const discoveryAreas = resolveGoodDiscoveryAreas(
    assignmentsWithTuberPreview,
    vanillaMapDefinitions,
    vanillaLocationIds,
    discoveryGoodIds,
  );
  const vanillaLancasterEventFile = await readFile(
    path.join(gamePath, "in_game", "events", "DHE", "flavor_ENG.txt"),
    "utf8",
  );
  const lancasterEventOverride = renderLancasterEventOverride(
    vanillaLancasterEventFile,
    madagascarFruitGoods,
  );
  const globalRawMaterials = parseLocationRawMaterials(
    globalLocationTemplates,
  );
  const justGoodsRgoAssignments = await readJustGoodsStartupRgoAssignments(
    path.dirname(justGoodsGoodsDirectory),
  );
  const effectiveWineLocations = resolveEffectiveRgoLocations(
    globalRawMaterials,
    justGoodsRgoAssignments,
    decisions.wineToGrapes.sourceGood,
  );
  const postLobbyRgoOverrides = resolvePostLobbyRgoOverrides(
    assignmentsWithTuberPreview,
    justGoodsRgoAssignments,
  );
  assertSameIds(
    decisions.wineToGrapes.locations,
    effectiveWineLocations,
    "Approved Wine-to-Grapes locations and effective installed Wine RGOs",
  );
  for (const assignment of assignmentsWithTuberPreview) {
    if (
      !vanillaLocationIds.has(assignment.locationId) ||
      !globalLocationIds.has(assignment.locationId)
    ) {
      throw new Error(
        `Approved location ${assignment.locationId} is absent from the installed map stack`,
      );
    }
  }

  const vanillaGoodIds = await readTopLevelIdsFromDirectory(
    path.join(gamePath, "in_game", "common", "goods"),
  );
  const justGoodsGoodIds =
    await readTopLevelIdsFromDirectory(justGoodsGoodsDirectory);
  const knownGoodIds = new Set([...vanillaGoodIds, ...justGoodsGoodIds]);
  for (const good of goods) {
    if (knownGoodIds.has(good.id)) {
      throw new Error(
        `New Phase 1 good ${good.id} collides with an installed good`,
      );
    }
  }
  for (const assignment of assignments) {
    if (
      !knownGoodIds.has(assignment.good) &&
      !goods.some((good) => good.id === assignment.good)
    ) {
      throw new Error(
        `Approved RGO ${assignment.good} for ${assignment.locationId} has no installed or Phase 1 definition`,
      );
    }
  }
  for (const good of goods) {
    if (
      good.baseline === "cheese" &&
      !assignments.some((assignment) => assignment.good === good.id)
    ) {
      throw new Error(`Planned good ${good.id} has no approved assignments`);
    }
  }

  const vanillaFood = await readFile(
    path.join(gamePath, "in_game", "common", "goods", "03_food.txt"),
    "utf8",
  );
  const vanillaFruitBlock = extractTopLevelBlock(
    vanillaFood.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n"),
    "fruit",
  );
  const vanillaPotatoBlock = extractTopLevelBlock(
    vanillaFood.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n"),
    "potato",
  );
  const cheeseGoodFile = await readFile(
    path.join(justGoodsGoodsDirectory, "just_cheese_produced_goods.txt"),
    "utf8",
  );
  const cheesePopDemandFile = await readFile(
    path.join(
      path.dirname(justGoodsGoodsDirectory),
      "goods_demand",
      "just_cheese_pop_demands.txt",
    ),
    "utf8",
  );
  const cheeseBaseline = parseCheeseBaseline(
    extractTopLevelBlock(
      cheeseGoodFile.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n"),
      "cheese",
    ),
    extractTopLevelBlock(
      cheesePopDemandFile.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n"),
      "TRY_INJECT:pop_demand",
    ),
  );
  const artworkFiles = await readGameReadyArtwork();
  for (const good of goods) {
    const iconPath = `main_menu/gfx/interface/icons/trade_goods/icon_goods_${good.id}.dds`;
    const illustrationPath = `main_menu/gfx/interface/icons/trade_goods/illustrations/icon_goods_${good.id}.dds`;
    if (!artworkFiles.has(iconPath) || !artworkFiles.has(illustrationPath)) {
      throw new Error(
        `Phase 1 good ${good.id} is missing its custom icon or illustration DDS`,
      );
    }
  }
  const wineryBuildings = (
    await readFile(
      path.join(rootDirectory, ...wineryBuildingsPath.split("/")),
      "utf8",
    )
  )
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n");
  const vineyardVillageProductionMethod = (
    await readFile(
      path.join(
        rootDirectory,
        ...vineyardVillageProductionMethodPath.split("/"),
      ),
      "utf8",
    )
  )
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n");
  const metadata = await readFile(
    path.join(rootDirectory, ".metadata", "metadata.json"),
    "utf8",
  );
  const parsedMetadata = requireRecord(
    JSON.parse(metadata) as unknown,
    ".metadata/metadata.json",
  );
  if (
    parsedMetadata.id !== "rgo_expansion" ||
    parsedMetadata.game_id !== "eu5" ||
    parsedMetadata.supported_game_version !== "1.4.*"
  ) {
    throw new Error("Mod metadata does not target EU5 1.4.* as expected");
  }

  return {
    goods,
    localizationFiles,
    cheeseBaseline,
    assignments: assignmentsWithTuberPreview,
    postLobbyRgoOverrides,
    wineToGrapesLocations: decisions.wineToGrapes.locations,
    discoveryAreas,
    vanillaFruitBlock,
    vanillaPotatoBlock,
    lancasterEventOverride,
    wineryBuildings,
    vineyardVillageProductionMethod,
    artworkFiles,
    metadata,
  };
}

export function renderGoods(
  goods: PhaseOneGood[],
  vanillaFruitBlock: string,
  baseline: CheeseBaseline,
  vanillaPotatoBlock = "",
): string {
  const fruitGoods = goods
    .map((good) => {
      if (good.baseline === "potato") {
        if (!vanillaPotatoBlock) {
          throw new Error(`Missing vanilla potato template for ${good.id}`);
        }
        return transformVanillaPotatoBlock(vanillaPotatoBlock, good);
      }
      return transformVanillaFruitBlock(vanillaFruitBlock, good, baseline);
    })
    .join("\n\n");
  return `${fruitGoods}\n\n${renderLegacyFruitDemandPatch()}`;
}

export function renderLegacyFruitDemandPatch(): string {
  return `INJECT:fruit = {
\tdemand_add = {
\t\tall = 0
\t}
}
`;
}

export function renderLegacyFruitEventDemandPatch(): string {
  return [
    `INJECT:eng_lancasters_findings = {
\tfruit = 0
\tcitrus_orchard = 10
}`,
    `INJECT:frost_fair = {
\tfruit = 0
\teurasia_temperate_orchard = 3
}`,
    `INJECT:the_experienced_english_housekeeper = {
\tfruit = 0
\teurasia_temperate_orchard = 2
\tamerica_temperate_orchard = 2
\tamerica_tropical_orchard = 2
}`,
    `INJECT:chk_demand_of_new_traders = {
\tfruit = 0
\tamerica_temperate_orchard = 2.5
}`,
  ].join("\n\n").concat("\n");
}

export function renderGoodsSpecialDemands(goods: PhaseOneGood[]): string {
  return `${goods
    .map(
      (good) => `${good.baseline === "potato" ? "just_tubers" : "just_fruits"}_${good.id}_found = {
\t${good.id} = 5

\thidden = no
\tcategory = special_demands
}`,
    )
    .join("\n\n")}\n`;
}

export function renderGoodDiscoveryOnActions(
  goods: PhaseOneGood[],
): string {
  const eventIds = goods
    .map((_, index) => `\t\t10 = just_fruits_discovery.${101 + index}`)
    .join("\n");
  return `yearly_country_pulse = {
\trandom_events = {
${eventIds}
\t\tchance_to_happen = 50
\t}
}
`;
}

export function renderGoodDiscoveryEvents(
  goods: PhaseOneGood[],
  discoveryAreas: ReadonlyMap<string, string[]>,
): string {
  if (goods.length === 0) {
    throw new Error("Discovery events require at least one good");
  }
  const events = goods.map((good, index) => {
    const areas = discoveryAreas.get(good.id);
    if (
      !areas ||
      areas.length === 0 ||
      areas.some((area) => !/^[a-z0-9_]+$/.test(area))
    ) {
      throw new Error(`RGO good ${good.id} has invalid discovery areas`);
    }
    const eventId = `just_fruits_discovery.${101 + index}`;
    const demandPrefix =
      good.baseline === "potato" ? "just_tubers" : "just_fruits";
    const discoveredAreas = areas
      .map((area) => `\t\t\thas_discovered_area = area:${area}`)
      .join("\n");
    return `${eventId} = {
\ttype = country_event
\ttitle = ${eventId}.title
\tdesc = ${eventId}.desc
\toutcome = neutral
\tfire_only_once = yes
\timage = "gfx/interface/icons/trade_goods/illustrations/icon_goods_${good.id}.dds"

\ttrigger = {
\t\thidden_trigger = {
\t\t\tat_war = no
\t\t}
\t\tOR = {
${discoveredAreas}
\t\t}
\t}

\toption = {
\t\tname = ${eventId}.a
\t\tcapital = {
\t\t\tmarket = {
\t\t\t\tadd_temporary_demand = {
\t\t\t\t\ttype = demand:${demandPrefix}_${good.id}_found
\t\t\t\t\tmonths = 36
\t\t\t\t}
\t\t\t}
\t\t}
\t\tai_will_select = { value = 100 }
\t}
}`;
  });
  return `namespace = just_fruits_discovery\n\n${events.join("\n\n")}\n`;
}

export function renderPopDemand(
  goods: PhaseOneGood[],
  baseline: CheeseBaseline,
): string {
  const demandLines = goods
    .map((good) => `\t${good.id} = ${baseline.popDemandWeight}`)
    .join("\n");
  return `INJECT:pop_demand = {
\tfruit = 0
}

TRY_INJECT:pop_demand = {
${demandLines}
}
`;
}

export function renderAgeDemand(goods: PhaseOneGood[]): string {
  const ageDemandGoods = goods.filter((good) => good.ageModifiers !== null);
  const ageBlocks = ageIds.map((ageId, ageIndex) => {
    const demandLines = ageDemandGoods.map((good) => {
      const modifiers = good.ageModifiers;
      if (modifiers === null) {
        throw new Error(`Missing age modifiers for ${good.id}`);
      }
      return `\t\tglobal_${good.id}_pop_demand = ${modifiers[ageIndex]}`;
    });
    return `TRY_INJECT:${ageId} = {\n\tgoods_demand = {\n${demandLines.join("\n")}\n\t}\n}`;
  });
  return `${ageBlocks.join("\n\n")}\n`;
}

function renderColors(goods: PhaseOneGood[]): string {
  return `colors = {\n${goods
    .map(
      (good) =>
        `\tgoods_${good.id} = rgb { ${good.rgb.join(" ")} }`,
    )
    .join("\n")}\n}\n`;
}

interface ModifierTypeSpec {
  id: string;
  valueType: "boolean" | "percent";
  category: "country" | "location";
  icon: string;
  name: string;
  description: string;
}

function modifierTypeSpecs(goods: PhaseOneGood[]): ModifierTypeSpec[] {
  return goods.flatMap((good): ModifierTypeSpec[] => {
    const id = good.id;
    const goodName = `[ShowGoodsName('${id}')]`;
    const goodPlaceholder = `$${id}$`;
    return [
      {
        id: `can_extract_${id}`,
        valueType: "boolean",
        category: "country",
        icon: `${id}_positive.dds`,
        name: `Can Extract ${goodPlaceholder}`,
        description: `This allows the extraction of ${goodName} by allowing an [rgo|e] in a [location|e].`,
      },
      {
        id: `ban_exports_of_${id}`,
        valueType: "boolean",
        category: "country",
        icon: `${id}_negative.dds`,
        name: `Ban Exports of ${goodPlaceholder}`,
        description: `This blocks the [export|e] of ${goodName} from all [markets|e] that a [country|e] owns.`,
      },
      {
        id: `ban_imports_of_${id}`,
        valueType: "boolean",
        category: "country",
        icon: `${id}_negative.dds`,
        name: `Ban Imports of ${goodPlaceholder}`,
        description: `This blocks the [import|e] of ${goodName} to all [markets|e] that a [country|e] owns.`,
      },
      {
        id: `local_${id}_output_modifier`,
        valueType: "percent",
        category: "location",
        icon: `${id}_positive.dds`,
        name: `Local ${goodPlaceholder} Output`,
        description: `This modifies the [output|e] of ${goodName} in this [location|e].`,
      },
      {
        id: `global_${id}_output_modifier`,
        valueType: "percent",
        category: "country",
        icon: `${id}_positive.dds`,
        name: `${goodPlaceholder} Output`,
        description: `This modifies the [output|e] of ${goodName} in the entire [country|e].`,
      },
      {
        id: `global_${id}_pop_demand`,
        valueType: "percent",
        category: "country",
        icon: `global_${id}_pop_demand.dds`,
        name: `National ${goodPlaceholder} Demand`,
        description: `This modifies the [pop_needs|e] of the ${goodName} [raw_material|e].`,
      },
      {
        id: `${id}_impacts_inflation`,
        valueType: "percent",
        category: "country",
        icon: `${id}_impacts_inflation.dds`,
        name: `${goodPlaceholder} Impacts Inflation`,
        description: `This determines how the production of ${goodName} impacts [inflation|e] in the [country|e].`,
      },
      {
        id: `${id}_used_for_minting`,
        valueType: "boolean",
        category: "country",
        icon: `${id}_impacts_inflation.dds`,
        name: `${goodPlaceholder} Used for Minting`,
        description: `This determines if ${goodName} is used for coins in the [country|e].`,
      },
      {
        id: `local_${id}_establishment_speed`,
        valueType: "percent",
        category: "location",
        icon: `${id}_positive.dds`,
        name: `Local ${goodPlaceholder} Establishment Speed`,
        description: `How quickly newly constructed [buildings|e] producing ${goodName} in this [location|e] reach their full [production_efficiency|e].`,
      },
      {
        id: `global_${id}_establishment_speed`,
        valueType: "percent",
        category: "country",
        icon: `${id}_positive.dds`,
        name: `${goodPlaceholder} Establishment Speed`,
        description: `How quickly newly constructed [buildings|e] producing ${goodName} in the entire [country|e] reach their full [production_efficiency|e].`,
      },
    ];
  });
}

export function renderModifierTypeDefinitions(goods: PhaseOneGood[]): string {
  return `${modifierTypeSpecs(goods)
    .map(
      (spec) =>
        `${spec.id}={\n\t${spec.valueType}=yes\n\tgame_data={\n\t\tcategory=${spec.category}\n\t}\n}`,
    )
    .join("\n\n")}\n`;
}

export function renderModifierIcons(goods: PhaseOneGood[]): string {
  return `${modifierTypeSpecs(goods)
    .map(
      (spec) =>
        `${spec.id} = {\n\tpositive = "gfx/interface/icons/modifier_types/${spec.icon}"\n}`,
    )
    .join("\n")}\n`;
}

function renderModifierLocalizationEntries(goods: PhaseOneGood[]): string[] {
  return modifierTypeSpecs(goods).flatMap((spec) => [
    ` MODIFIER_TYPE_NAME_${spec.id}: "${spec.name}"`,
    ` MODIFIER_TYPE_DESC_${spec.id}: "${spec.description}"`,
  ]);
}

function renderGoodDiscoveryLocalizationEntries(
  goods: PhaseOneGood[],
  goodsNames: ReadonlyMap<string, string>,
): string[] {
  return goods.flatMap((good, index) => {
    const goodsName = goodsNames.get(good.id);
    if (goodsName === undefined) {
      throw new Error(`Missing localization name for RGO good ${good.id}`);
    }
    const eventId = `just_fruits_discovery.${101 + index}`;
    return [
      ` ${eventId}.title: "${goodsName} in Demand"`,
      ` ${eventId}.desc: "Reports of ${goodsName} are reaching merchants in the capital, stirring new demand."`,
      ` ${eventId}.a: "Encourage the new trade."`,
    ];
  });
}

function renderScriptedEffects(
  assignments: BuildInput["assignments"],
): string {
  const assignedGoods = [...new Set(assignments.map((assignment) => assignment.good))].sort();
  return `${assignedGoods
    .map((good) => {
      const locationLines = assignments
        .filter((assignment) => assignment.good === good)
        .map(
          (assignment) =>
            `\tlocation:${assignment.locationId} = {\n\t\tchange_raw_material = goods:${good}\n\t}`,
        );
      if (locationLines.length === 0) {
        throw new Error(`Assigned good ${good} has no location assignments`);
      }
      return `just_fruits_assign_${good} = {\n${locationLines.join("\n")}\n}`;
    })
    .join("\n\n")}\n`;
}

export function renderNileDeltaModifierDefinition(): string {
  return `just_fruits_nile_delta_orchard_bonus = {
\tgame_data = {
\t\tcategory = location
\t}
\tlocal_citrus_orchard_output_modifier = 0.25
\tlocal_mediterranean_orchard_output_modifier = 0.25
}
`;
}

export function renderNileDeltaModifierEffects(): string {
  return `just_fruits_replace_nile_delta_fruit_modifiers = {
\tlocation:kharibta = {
\t\tremove_location_modifier = nile_delta_fruit_base
\t\tadd_location_modifier = just_fruits_nile_delta_orchard_bonus
\t}
\tlocation:tarrana = {
\t\tremove_location_modifier = nile_delta_fruit_base
\t\tadd_location_modifier = just_fruits_nile_delta_orchard_bonus
\t}
\tlocation:ushmum_tannah = {
\t\tremove_location_modifier = nile_delta_fruit_base
\t\tadd_location_modifier = just_fruits_nile_delta_orchard_bonus
\t}
}
`;
}

export function renderOnActions(
  assignments: BuildInput["assignments"],
  postLobbyRgoOverrides: BuildInput["postLobbyRgoOverrides"],
  wineToGrapesLocations: BuildInput["wineToGrapesLocations"],
): string {
  const effectCalls = [
    ...[...new Set(assignments.map((assignment) => assignment.good))]
      .sort()
      .map((good) => `\t\tjust_fruits_assign_${good} = yes`),
    "\t\tjust_fruits_replace_nile_delta_fruit_modifiers = yes",
  ].join("\n");
  const postLobbyActions = [
    ...(postLobbyRgoOverrides.length > 0
      ? ["just_fruits_finalize_startup_rgo_overrides"]
      : []),
    ...(wineToGrapesLocations.length > 0
      ? ["just_fruits_seed_starting_wine_buildings"]
      : []),
  ];
  const postLobbyRgoFinalizer = postLobbyActions.length > 0
    ? [
        "on_game_started_after_lobby = {",
        "\ton_actions = {",
        ...postLobbyActions.map((action) => `\t\t${action}`),
        "\t}",
        "}",
        "",
        ...(postLobbyRgoOverrides.length > 0
          ? [
              "just_fruits_finalize_startup_rgo_overrides = {",
              "\teffect = {",
              ...postLobbyRgoOverrides.map(
                ({ locationId, good }) =>
                  `\t\tlocation:${locationId} = {\n\t\t\tchange_raw_material = goods:${good}\n\t\t}`,
              ),
              "\t}",
              "}",
              "",
            ]
          : []),
        ...(wineToGrapesLocations.length > 0
          ? [
              "just_fruits_seed_starting_wine_buildings = {",
              "\teffect = {",
              ...wineToGrapesLocations.map(
                (locationId) =>
                  `\t\tlocation:${locationId} = {\n\t\t\tif = {\n\t\t\t\tlimit = {\n\t\t\t\t\trgo_level > 0\n\t\t\t\t}\n\t\t\t\tif = {\n\t\t\t\t\tlimit = {\n\t\t\t\t\t\tlocation_rank = location_rank:rural_settlement\n\t\t\t\t\t}\n\t\t\t\t\tchange_building_level_in_location = {\n\t\t\t\t\t\tbuilding = building_type:vineyard_village\n\t\t\t\t\t\tvalue = rgo_level\n\t\t\t\t\t}\n\t\t\t\t}\n\t\t\t\telse = {\n\t\t\t\t\tchange_building_level_in_location = {\n\t\t\t\t\t\tbuilding = building_type:vintner\n\t\t\t\t\t\tvalue = rgo_level\n\t\t\t\t\t}\n\t\t\t\t}\n\t\t\t}\n\t\t}`,
              ),
              "\t}",
              "}",
            ]
          : []),
      ]
    : [];
  return [
    "on_game_start = {",
    "\ton_actions = {",
    "\t\tjust_fruits_apply_starting_rgos",
    "\t}",
    "}",
    "",
    ...postLobbyRgoFinalizer,
    "",
    "just_fruits_apply_starting_rgos = {",
    "\teffect = {",
    effectCalls,
    "\t}",
    "}",
    "",
  ].join("\n");
}

function generatedTextFiles(input: BuildInput): Map<string, string> {
  return new Map([
    [wineryBuildingsPath, input.wineryBuildings],
    [
      vineyardVillageProductionMethodPath,
      input.vineyardVillageProductionMethod,
    ],
    [
      "in_game/common/goods/just_fruits_goods.txt",
      renderGoods(
        input.goods,
        input.vanillaFruitBlock,
        input.cheeseBaseline,
        input.vanillaPotatoBlock,
      ),
    ],
    [
      "in_game/common/goods_demand/just_fruits_pop_demands.txt",
      renderPopDemand(input.goods, input.cheeseBaseline),
    ],
    [
      "in_game/common/goods_demand/just_fruits_event_demands.txt",
      `${renderLegacyFruitEventDemandPatch()}\n${renderGoodsSpecialDemands(input.goods)}`,
    ],
    [
      "in_game/common/on_action/just_fruits_discovery_on_actions.txt",
      renderGoodDiscoveryOnActions(input.goods),
    ],
    [
      "in_game/events/just_fruits_discovery_events.txt",
      renderGoodDiscoveryEvents(input.goods, input.discoveryAreas),
    ],
    [
      "in_game/events/0000_just_fruits_lancaster.txt",
      input.lancasterEventOverride,
    ],
    [
      "main_menu/common/modifier_type_definitions/just_fruits_modifier_types.txt",
      renderModifierTypeDefinitions(input.goods),
    ],
    [
      "main_menu/common/modifier_icons/just_fruits_modifier_icons.txt",
      renderModifierIcons(input.goods),
    ],
    [
      "main_menu/common/static_modifiers/just_fruits_location_modifiers.txt",
      renderNileDeltaModifierDefinition(),
    ],
    [
      "in_game/common/age/just_fruits_goods_demand.txt",
      renderAgeDemand(input.goods),
    ],
    [
      "in_game/common/on_action/just_fruits_on_actions.txt",
      renderOnActions(
        input.assignments,
        input.postLobbyRgoOverrides,
        input.wineToGrapesLocations,
      ),
    ],
    [
      "in_game/common/scripted_effects/just_fruits_rgo_effects.txt",
      renderScriptedEffects(input.assignments),
    ],
    [
      "in_game/common/scripted_effects/just_fruits_location_modifier_effects.txt",
      renderNileDeltaModifierEffects(),
    ],
    ...input.localizationFiles,
    [
      "main_menu/common/named_colors/just_fruits_colors.txt",
      renderColors(input.goods),
    ],
  ]);
}

async function loadLocalizationFiles(
  languages: string[],
  goods: PhaseOneGood[],
): Promise<Map<string, string>> {
  const localizationFiles = new Map<string, string>();
  const localizationBodies = new Map<string, string>();
  const expectedIds = [
    ...goods.flatMap((good) => [good.id, `${good.id}_desc`]),
    "vineyard_village",
    "vineyard_village_desc",
    "vineyard_village_wine",
    "vintner",
    "vintner_desc",
    "vintner_grape_wine",
  ];

  for (const language of languages) {
    const relativePath =
      `main_menu/localization/${language}/just_fruits_l_${language}.yml`;
    const contents = await readFile(
      path.join(rootDirectory, ...relativePath.split("/")),
      "utf8",
    );
    validateGameFileEncoding(relativePath, contents);
    const normalized = contents.replace(/^\uFEFF/, "");
    const header = `l_${language}:\n`;
    if (!normalized.startsWith(header)) {
      throw new Error(`${relativePath} has no matching l_${language} header`);
    }

    const body = normalized.slice(header.length);
    if (!body.endsWith("\n")) {
      throw new Error(`${relativePath} must end with a newline`);
    }
    const lines = body.slice(0, -1).split("\n");
    const ids = lines.map((line) => {
      const match = /^ ([a-z0-9_]+): ".*"$/.exec(line);
      if (!match) {
        throw new Error(`${relativePath} contains an invalid localization entry`);
      }
      return match[1];
    });
    if (new Set(ids).size !== ids.length) {
      throw new Error(`${relativePath} contains duplicate localization keys`);
    }
    assertSameIds(expectedIds, ids, `Localization entries in ${relativePath}`);
    const goodsNames = new Map(
      goods.map((good) => {
        const line = lines.find((entry) =>
          entry.startsWith(` ${good.id}: "`),
        );
        const match = line && /^ [a-z0-9_]+: "(.*)"$/.exec(line);
        if (!match) {
          throw new Error(`${relativePath} is missing the name for ${good.id}`);
        }
        return [good.id, match[1]];
      }),
    );
    localizationFiles.set(relativePath, normalized);
    const generatedLocalizationPath =
      `main_menu/localization/${language}/just_fruits_generated_l_${language}.yml`;
    const generatedLocalization = [
      `l_${language}:`,
      ...renderGoodDiscoveryLocalizationEntries(goods, goodsNames),
      ...renderModifierLocalizationEntries(goods),
      "",
    ].join("\n");
    localizationFiles.set(generatedLocalizationPath, generatedLocalization);
    localizationBodies.set(language, body);
  }

  const englishBody = localizationBodies.get("english");
  if (englishBody === undefined) {
    throw new Error("Tracked localizations are missing the English source file");
  }
  for (const [language, body] of localizationBodies) {
    if (body !== englishBody) {
      throw new Error(
        `Tracked ${language} localization must contain the same English entries`,
      );
    }
  }

  const sourceFiles = await listFiles(
    path.join(rootDirectory, "main_menu", "localization"),
  );
  const normalizedSourceFiles = sourceFiles.map((file) =>
    file.split(path.sep).join("/"),
  );
  const expectedBaseFiles = languages.map(
    (language) => `${language}/just_fruits_l_${language}.yml`,
  );
  const expectedGeneratedFiles = languages.map(
    (language) => `${language}/just_fruits_generated_l_${language}.yml`,
  );
  assertSameIds(
    expectedBaseFiles,
    normalizedSourceFiles.filter((file) => expectedBaseFiles.includes(file)),
    "Tracked base localization files",
  );
  const unexpectedFiles = normalizedSourceFiles.filter(
    (file) =>
      !expectedBaseFiles.includes(file) &&
      !expectedGeneratedFiles.includes(file),
  );
  if (unexpectedFiles.length > 0) {
    throw new Error(
      `Unexpected tracked localization files: ${unexpectedFiles.sort().join(", ")}`,
    );
  }
  return localizationFiles;
}

async function listFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const relativePath = entry.name;
      const absolutePath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        return (await listFiles(absolutePath)).map((file) =>
          path.join(relativePath, file),
        );
      }
      if (entry.isFile()) {
        return [relativePath];
      }
      throw new Error(`Unexpected non-file in generated output: ${absolutePath}`);
    }),
  );
  return nested.flat();
}

function validateGameFileEncoding(relativePath: string, contents: string): void {
  if (!contents.startsWith(utf8Bom)) {
    throw new Error(`${relativePath} is missing the required UTF-8 BOM`);
  }
  if (contents.includes("\r")) {
    throw new Error(`${relativePath} must use LF line endings`);
  }
  if (relativePath.endsWith(".yml")) {
    if (/^\t|^  /m.test(contents.slice(utf8Bom.length))) {
      throw new Error(`${relativePath} must use one-space YAML indentation`);
    }
  } else if (!contents.includes("\t")) {
    throw new Error(`${relativePath} must use tab-indented game syntax`);
  }
}

async function validateOutput(input: BuildInput): Promise<void> {
  const expectedFiles = new Map<string, Buffer>();
  expectedFiles.set(
    ".metadata/metadata.json",
    Buffer.from(input.metadata, "utf8"),
  );
  for (const [relativePath, contents] of generatedTextFiles(input)) {
    const outputContents = `${utf8Bom}${contents}`;
    validateGameFileEncoding(relativePath, outputContents);
    expectedFiles.set(relativePath, Buffer.from(outputContents, "utf8"));
  }
  for (const [relativePath, contents] of input.artworkFiles) {
    expectedFiles.set(relativePath, contents);
  }

  const outputFiles = await listFiles(outputDirectory);
  assertSameIds(
    expectedFiles.keys(),
    outputFiles.map((file) => file.split(path.sep).join("/")),
    "Assembled mod output files",
  );
  for (const [relativePath, expected] of expectedFiles) {
    const actual = await readFile(
      path.join(outputDirectory, ...relativePath.split("/")),
    );
    assert.deepEqual(actual, expected, `Generated file differs: ${relativePath}`);
    if (relativePath !== vanillaDerivedEventPath) {
      const source = await readFile(
        path.join(rootDirectory, ...relativePath.split("/")),
      );
      assert.deepEqual(
        source,
        expected,
        `Tracked mod source differs: ${relativePath}`,
      );
    }
  }

  const effects = await readFile(
    path.join(
      outputDirectory,
      "in_game",
      "common",
      "scripted_effects",
      "just_fruits_rgo_effects.txt",
    ),
    "utf8",
  );
  const assignmentMatches = [
    ...effects.matchAll(
      /^\tlocation:([a-z0-9_]+) = \{\n\t\tchange_raw_material = goods:([a-z0-9_]+)\n\t\}/gm,
    ),
  ];
  assert.equal(assignmentMatches.length, input.assignments.length);
  assert.deepEqual(
    assignmentMatches
      .map((match) => `${match[1]}=${match[2]}`)
      .sort(),
    input.assignments
      .map((assignment) => `${assignment.locationId}=${assignment.good}`)
      .sort(),
  );
  assert.equal(
    new Set(assignmentMatches.map((match) => match[1])).size,
    input.assignments.length,
    "Generated RGO assignments contain duplicate locations",
  );
}

async function buildOutput(input: BuildInput): Promise<void> {
  const generatedFiles = generatedTextFiles(input);
  for (const [relativePath, contents] of generatedFiles) {
    if (relativePath === vanillaDerivedEventPath) {
      continue;
    }
    const sourcePath = path.join(
      rootDirectory,
      ...relativePath.split("/"),
    );
    await mkdir(path.dirname(sourcePath), { recursive: true });
    const sourceContents = `${utf8Bom}${contents}`;
    validateGameFileEncoding(relativePath, sourceContents);
    await writeFile(sourcePath, sourceContents, "utf8");
  }

  await rm(outputDirectory, { recursive: true, force: true });
  await mkdir(outputDirectory, { recursive: true });
  for (const [relativePath, contents] of generatedFiles) {
    const filePath = path.join(
      outputDirectory,
      ...relativePath.split("/"),
    );
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, `${utf8Bom}${contents}`, "utf8");
  }
  for (const [relativePath, contents] of input.artworkFiles) {
    const filePath = path.join(
      outputDirectory,
      ...relativePath.split("/"),
    );
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, contents);
  }
  const metadataPath = path.join(outputDirectory, ".metadata", "metadata.json");
  await mkdir(path.dirname(metadataPath), { recursive: true });
  await writeFile(metadataPath, input.metadata, "utf8");
  await validateOutput(input);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const allowedArgs = new Set(["--check", "--preview-tuber-handoffs"]);
  if (
    args.some((arg) => !allowedArgs.has(arg)) ||
    new Set(args).size !== args.length
  ) {
    throw new Error(
      "Usage: npm run build:mod [-- --check] [--preview-tuber-handoffs]",
    );
  }
  const validateOnly = args.includes("--check");
  const includeTuberPreview = args.includes("--preview-tuber-handoffs");
  const input = await loadBuildInput(includeTuberPreview);
  if (validateOnly) {
    await validateOutput(input);
    console.log(
      includeTuberPreview
        ? "Validated dist/rgo_expansion with provisional tuber handoffs against installed sources."
        : "Validated dist/rgo_expansion against the approved inventory and installed sources.",
    );
    return;
  }
  await buildOutput(input);
  console.log(
    `Built and validated dist/rgo_expansion with ${input.assignments.length} starting RGO assignments${includeTuberPreview ? " (including 10 provisional tuber handoffs)" : ""} and ${input.artworkFiles.size} DDS artwork files.`,
  );
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
