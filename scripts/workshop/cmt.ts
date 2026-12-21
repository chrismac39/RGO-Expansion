import { execFile } from "node:child_process";
import {
  access,
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const maxWorkshopImageBytes = 1_000_000;

export interface CmtWorkspaceOptions {
  rootDirectory: string;
  profileId: string;
  artifactDirectory: string;
  workshopDirectory: string;
  toolkitDirectory: string;
  workshopItemId: number;
  version: string;
  syncGallery?: boolean;
}

export interface CmtWorkspaceResult {
  workspaceDirectory: string;
  workshopItemId: number;
  reusedWorkshopItemId: boolean;
}

function assertInsideDirectory(
  parentDirectory: string,
  targetDirectory: string,
): void {
  const relativePath = path.relative(parentDirectory, targetDirectory);
  if (
    relativePath === "" ||
    relativePath === ".." ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error(`Refusing to write outside ${parentDirectory}`);
  }
}

function replaceTomlValue(
  contents: string,
  key: string,
  value: string,
): string {
  const expression = new RegExp(`^(\\s*${key}\\s*=\\s*)[^#\\r\\n]*(.*)$`, "gm");
  let matches = 0;
  const replaced = contents.replace(expression, (_line, prefix, suffix) => {
    matches += 1;
    return `${prefix}${value}${suffix}`;
  });
  if (matches !== 1) {
    throw new Error(
      `CMT tools/config.toml must contain exactly one ${key} setting`,
    );
  }
  return replaced;
}

function readTomlInteger(contents: string, key: string): number {
  const matches = [
    ...contents.matchAll(
      new RegExp(`^\\s*${key}\\s*=\\s*(\\d+)\\s*(?:#.*)?$`, "gm"),
    ),
  ];
  if (matches.length !== 1) {
    throw new Error(
      `CMT tools/config.toml must contain exactly one numeric ${key} setting`,
    );
  }
  const value = Number(matches[0][1]);
  if (!Number.isSafeInteger(value)) {
    throw new Error(`CMT ${key} must be a safe integer`);
  }
  return value;
}

async function findPrimaryThumbnail(workshopDirectory: string): Promise<string> {
  const entries = await readdir(workshopDirectory, { withFileTypes: true });
  const thumbnails = entries.filter(
    (entry) =>
      entry.isFile() && /^thumbnail\.(?:png|jpe?g|gif)$/i.test(entry.name),
  );
  if (thumbnails.length !== 1) {
    throw new Error(
      `Expected exactly one Workshop thumbnail named thumbnail.png, thumbnail.jpg, thumbnail.jpeg, or thumbnail.gif in ${workshopDirectory}; found ${thumbnails.length}`,
    );
  }
  return path.join(workshopDirectory, thumbnails[0].name);
}

function sanitizeCmtReleaseFolderName(uploadScript: string): string {
  const safeNameMarker = String.raw`clean_name = re.sub(r'[<>:"/\\|?*\x00-\x1f]'`;
  if (uploadScript.includes(safeNameMarker)) {
    return uploadScript;
  }
  const expression =
    /^([ \t]*)clean_name = clean_name\.lower\(\)\.replace\(" ", "-"\)$/gm;
  const matches = [...uploadScript.matchAll(expression)];
  if (matches.length !== 1) {
    throw new Error(
      "CMT tools/upload.py has no unique release-folder name normalization to make Windows-safe",
    );
  }
  const safeNameLine = String.raw`clean_name = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "-", clean_name.lower().replace(" ", "-")).strip(" .")`;
  return uploadScript.replace(
    expression,
    (_line, indentation: string) => `${indentation}${safeNameLine}`,
  );
}

async function applyThumbnailFormatSupport(
  uploadScript: string,
): Promise<string> {
  const patchDirectory = await mkdtemp(
    path.join(tmpdir(), "rgo-cmt-thumbnail-patch-"),
  );
  const toolsDirectory = path.join(patchDirectory, "tools");
  try {
    await mkdir(toolsDirectory, { recursive: true });
    await writeFile(path.join(toolsDirectory, "upload.py"), uploadScript, "utf8");
    const sourceDirectory = path.dirname(fileURLToPath(import.meta.url));
    const patchPath = path.resolve(
      sourceDirectory,
      "../../integration/patches/cmt-thumbnail-formats.patch",
    );
    await execFileAsync(
      "git",
      ["apply", "--whitespace=nowarn", patchPath],
      { cwd: patchDirectory },
    );
    const patchedUploadScript = await readFile(
      path.join(toolsDirectory, "upload.py"),
      "utf8",
    );
    if (!patchedUploadScript.includes('find_thumbnail("thumbnail")')) {
      throw new Error(
        "The maintained CMT thumbnail patch did not add supported image formats",
      );
    }
    return patchedUploadScript;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(
      "Could not apply the maintained CMT thumbnail format patch. It targets " +
        `toolkit-release commit 73080c47f6d7667bf899af276ffd0e3674f53a64. ${detail}`,
    );
  } finally {
    await rm(patchDirectory, { recursive: true, force: true });
  }
}

async function optionalFileContents(filePath: string): Promise<string | null> {
  try {
    return await readFile(filePath, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

async function hasGallerySupport(
  uploadScript: string,
  toolsDirectory: string,
  steamworksDirectory: string,
): Promise<boolean> {
  const [galleryScript, galleryModule, enums] = await Promise.all([
    optionalFileContents(path.join(toolsDirectory, "workshop_gallery.py")),
    optionalFileContents(path.join(steamworksDirectory, "gallery.py")),
    optionalFileContents(path.join(steamworksDirectory, "enums.py")),
  ]);
  const nativeGallerySupport =
    uploadScript.includes('"--sync-gallery"') &&
    uploadScript.includes("from workshop_gallery import") &&
    galleryScript?.includes("class SteamUGCGalleryApi") === true;
  const steamworksGallerySupport =
    uploadScript.includes('"--sync-gallery"') &&
    galleryModule?.includes("class SteamWorkshopGallery") === true &&
    enums?.includes("class EItemPreviewType") === true;
  return nativeGallerySupport || steamworksGallerySupport;
}

async function applyGallerySupport(
  uploadScript: string,
  steamworksDirectory: string,
): Promise<{
  uploadScript: string;
  steamworksDirectory: string;
  patchDirectory: string;
}> {
  const patchDirectory = await mkdtemp(
    path.join(tmpdir(), "rgo-cmt-gallery-patch-"),
  );
  const patchToolsDirectory = path.join(patchDirectory, "tools");
  const patchSteamworksDirectory = path.join(
    patchToolsDirectory,
    "steamworks",
  );
  try {
    await mkdir(patchSteamworksDirectory, { recursive: true });
    await writeFile(
      path.join(patchToolsDirectory, "upload.py"),
      uploadScript,
      "utf8",
    );
    await cp(steamworksDirectory, patchSteamworksDirectory, {
      recursive: true,
    });

    const sourceDirectory = path.dirname(fileURLToPath(import.meta.url));
    const patchPath = path.resolve(
      sourceDirectory,
      "../../integration/patches/cmt-gallery-sync.patch",
    );
    await execFileAsync(
      "git",
      ["apply", "--whitespace=nowarn", patchPath],
      { cwd: patchDirectory },
    );

    const patchedUploadScript = await readFile(
      path.join(patchToolsDirectory, "upload.py"),
      "utf8",
    );
    const [patchedGalleryModule, patchedEnums] = await Promise.all([
      optionalFileContents(path.join(patchSteamworksDirectory, "gallery.py")),
      optionalFileContents(path.join(patchSteamworksDirectory, "enums.py")),
    ]);
    const missingSupport = [
      !patchedUploadScript.includes('"--sync-gallery"') && "uploader flag",
      !patchedGalleryModule?.includes("class SteamWorkshopGallery") &&
        "gallery module",
      !patchedEnums?.includes("class EItemPreviewType") && "preview enum",
    ].filter((support): support is string => Boolean(support));
    if (missingSupport.length > 0) {
      throw new Error(
        "The maintained CMT gallery patch did not produce gallery-capable " +
          `tools (missing ${missingSupport.join(", ")})`,
      );
    }
    return {
      uploadScript: patchedUploadScript,
      steamworksDirectory: patchSteamworksDirectory,
      patchDirectory,
    };
  } catch (error) {
    await rm(patchDirectory, { recursive: true, force: true });
    if (
      error instanceof Error &&
      error.message.startsWith("The maintained CMT gallery patch")
    ) {
      throw error;
    }
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Could not apply the maintained CMT gallery patch. It targets ` +
        `toolkit-release commit 73080c47f6d7667bf899af276ffd0e3674f53a64. ${detail}`,
    );
  }
}

function formatChangeNotes(version: string, contents: string): string {
  const trimmed = contents.trim();
  if (!trimmed) {
    throw new Error(`Change notes for version ${version} are empty`);
  }
  const lines = trimmed.split(/\r?\n/);
  const firstLine = lines[0].trim();
  if (firstLine === `[b]RGO Expansion ${version}[/b]`) {
    lines.shift();
  } else if (firstLine.startsWith("[b]Version ")) {
    if (
      !(
        firstLine === `[b]Version ${version}[/b]` ||
        firstLine.startsWith(`[b]Version ${version} `)
      ) ||
      !firstLine.endsWith("[/b]")
    ) {
      throw new Error(`Change notes heading does not match version ${version}`);
    }
    lines.shift();
  }
  const body = lines.join("\n").trim();
  if (!body) {
    throw new Error(`Change notes for version ${version} have no content`);
  }
  return `[b]v${version}:[/b]\n\n${body}\n`;
}

export async function prepareCmtWorkspace(
  options: CmtWorkspaceOptions,
): Promise<CmtWorkspaceResult> {
  if (!/^[a-z0-9][a-z0-9_-]*$/i.test(options.profileId)) {
    throw new Error(
      `Invalid profile ID for CMT workspace: ${options.profileId}`,
    );
  }
  if (
    !Number.isSafeInteger(options.workshopItemId) ||
    options.workshopItemId < 0
  ) {
    throw new Error("CMT Workshop item ID must be a non-negative integer");
  }

  const rootDirectory = path.resolve(options.rootDirectory);
  const artifactDirectory = path.resolve(options.artifactDirectory);
  const workshopDirectory = path.resolve(options.workshopDirectory);
  const toolkitDirectory = path.resolve(options.toolkitDirectory);
  const workspaceParent = path.resolve(
    rootDirectory,
    "dist",
    "cmt-workspaces",
    options.profileId,
  );
  const workspaceDirectory = path.join(workspaceParent, "project");
  assertInsideDirectory(path.resolve(rootDirectory, "dist"), workspaceParent);
  assertInsideDirectory(rootDirectory, artifactDirectory);
  assertInsideDirectory(rootDirectory, workshopDirectory);

  const toolkitToolsDirectory = path.join(toolkitDirectory, "tools");
  const uploadScriptPath = path.join(toolkitToolsDirectory, "upload.py");
  const galleryScriptPath = path.join(
    toolkitToolsDirectory,
    "workshop_gallery.py",
  );
  const toolkitConfigPath = path.join(toolkitToolsDirectory, "config.toml");
  const toolkitDependenciesPath = path.join(
    toolkitToolsDirectory,
    "dependencies",
  );
  const toolkitSteamworksPath = path.join(toolkitToolsDirectory, "steamworks");
  const descriptionPath = path.join(workshopDirectory, "STEAM_PAGE.bbcode");
  const thumbnailPath = await findPrimaryThumbnail(workshopDirectory);
  const galleryDirectory = path.join(workshopDirectory, "gallery");
  const changeNotesPath = path.join(
    workshopDirectory,
    "change-notes",
    `${options.version}.bbcode`,
  );

  let galleryImages: string[] = [];
  if (options.syncGallery) {
    let galleryEntries;
    try {
      galleryEntries = await readdir(galleryDirectory, {
        withFileTypes: true,
      });
    } catch (error) {
      if (
        error instanceof Error &&
        "code" in error &&
        error.code === "ENOENT"
      ) {
        throw new Error(
          `Gallery synchronization requested, but the directory does not exist: ${galleryDirectory}`,
        );
      }
      throw error;
    }
    const imageEntries = galleryEntries.filter(
      (entry) => !(entry.name === ".gitkeep" && entry.isFile()),
    );
    if (imageEntries.length === 0) {
      throw new Error(
        `Gallery synchronization requested, but no images were found in ${galleryDirectory}`,
      );
    }
    for (const entry of imageEntries) {
      if (!entry.isFile() || !/\.(?:jpe?g|png)$/i.test(entry.name)) {
        throw new Error(
          `Unsupported gallery entry: ${path.join(galleryDirectory, entry.name)} (expected JPG, JPEG, or PNG files)`,
        );
      }
      const imagePath = path.join(galleryDirectory, entry.name);
      if ((await stat(imagePath)).size >= maxWorkshopImageBytes) {
        throw new Error(
          `Gallery image must be smaller than 1 MB for CMT synchronization: ${imagePath}`,
        );
      }
    }
    galleryImages = imageEntries
      .map((entry) => entry.name)
      .sort((left, right) => (left < right ? -1 : left > right ? 1 : 0));
  }

  const [
    uploadScript,
    galleryScript,
    toolkitConfig,
    description,
    thumbnail,
    changeNotes,
    toolkitDependenciesStat,
    toolkitSteamworksStat,
  ] = await Promise.all([
    readFile(uploadScriptPath, "utf8"),
    optionalFileContents(galleryScriptPath),
    readFile(toolkitConfigPath, "utf8"),
    readFile(descriptionPath, "utf8"),
    readFile(thumbnailPath),
    readFile(changeNotesPath, "utf8"),
    access(toolkitDependenciesPath).then(() => true),
    access(toolkitSteamworksPath).then(() => true),
  ]);
  if (!description.trim()) {
    throw new Error(`Workshop description is empty: ${descriptionPath}`);
  }
  if (thumbnail.length >= maxWorkshopImageBytes) {
    throw new Error(
      `Workshop thumbnail must be smaller than 1 MB for CMT uploads: ${thumbnailPath}`,
    );
  }
  if (!toolkitDependenciesStat) {
    throw new Error(
      `CMT dependencies directory not found: ${toolkitDependenciesPath}`,
    );
  }
  if (!toolkitSteamworksStat) {
    throw new Error(
      `CMT Steamworks package not found: ${toolkitSteamworksPath}`,
    );
  }

  let preparedUploadScript = uploadScript;
  if (
    path.extname(thumbnailPath).toLowerCase() !== ".png" &&
    !uploadScript.includes('find_thumbnail("thumbnail")')
  ) {
    preparedUploadScript =
      await applyThumbnailFormatSupport(uploadScript);
  }

  const configPath = path.join(workspaceDirectory, "tools", "config.toml");
  const oldConfig = await optionalFileContents(configPath);
  const oldItemId =
    oldConfig === null
      ? undefined
      : readTomlInteger(oldConfig, "workshop_upload_item_id");
  const reusedWorkshopItemId =
    options.workshopItemId === 0 && oldItemId !== undefined && oldItemId > 0;
  const workshopItemId = reusedWorkshopItemId
    ? oldItemId
    : options.workshopItemId;
  let generatedConfig = toolkitConfig;
  generatedConfig = replaceTomlValue(
    generatedConfig,
    "workshop_upload_item_id",
    String(workshopItemId),
  );
  for (const [key, value] of [
    ["upload_mod_by_default", "false"],
    ["upload_workshop_pages_by_default", "false"],
    ["upload_only_on_version_change", "false"],
    ["upload_change_notes_by_default", "false"],
    ["upload_submods_by_default", "false"],
  ]) {
    generatedConfig = replaceTomlValue(generatedConfig, key, value);
  }

  await mkdir(workspaceParent, { recursive: true });
  const stagingDirectory = await mkdtemp(
    path.join(workspaceParent, ".cmt-staging-"),
  );
  let galleryPatchDirectory: string | null = null;
  try {
    let preparedGalleryScript = galleryScript;
    let preparedSteamworksDirectory = toolkitSteamworksPath;
    if (
      options.syncGallery &&
      !(await hasGallerySupport(
        preparedUploadScript,
        toolkitToolsDirectory,
        toolkitSteamworksPath,
      ))
    ) {
      const patched = await applyGallerySupport(
        preparedUploadScript,
        toolkitSteamworksPath,
      );
      preparedUploadScript = patched.uploadScript;
      preparedGalleryScript = null;
      preparedSteamworksDirectory = patched.steamworksDirectory;
      galleryPatchDirectory = patched.patchDirectory;
    }
    const compatibleUploadScript =
      sanitizeCmtReleaseFolderName(preparedUploadScript);

    for (const entry of await readdir(artifactDirectory, {
      withFileTypes: true,
    })) {
      await cp(
        path.join(artifactDirectory, entry.name),
        path.join(stagingDirectory, entry.name),
        { recursive: entry.isDirectory() },
      );
    }

    const toolsDirectory = path.join(stagingDirectory, "tools");
    const dependenciesDirectory = path.join(toolsDirectory, "dependencies");
    const workshopAssetsDirectory = path.join(
      stagingDirectory,
      "assets",
      "workshop",
    );
    await mkdir(toolsDirectory, { recursive: true });
    await cp(toolkitDependenciesPath, dependenciesDirectory, {
      recursive: true,
    });
    await cp(
      preparedSteamworksDirectory,
      path.join(dependenciesDirectory, "steamworks"),
      { recursive: true },
    );
    await mkdir(workshopAssetsDirectory, { recursive: true });
    await writeFile(
      path.join(stagingDirectory, ".metadata", path.basename(thumbnailPath)),
      thumbnail,
    );
    await writeFile(
      path.join(toolsDirectory, "upload.py"),
      compatibleUploadScript,
      "utf8",
    );
    if (preparedGalleryScript !== null) {
      await writeFile(
        path.join(toolsDirectory, "workshop_gallery.py"),
        preparedGalleryScript,
        "utf8",
      );
    }
    await writeFile(
      path.join(toolsDirectory, "config.toml"),
      generatedConfig,
      "utf8",
    );
    await cp(
      descriptionPath,
      path.join(workshopAssetsDirectory, "workshop-description.bbcode"),
    );
    await writeFile(
      path.join(workshopAssetsDirectory, "change-notes.bbcode"),
      formatChangeNotes(options.version, changeNotes),
      "utf8",
    );
    if (galleryImages.length > 0) {
      const stagedGalleryDirectory = path.join(
        workshopAssetsDirectory,
        "gallery",
      );
      await mkdir(stagedGalleryDirectory, { recursive: true });
      for (const imageName of galleryImages) {
        await cp(
          path.join(galleryDirectory, imageName),
          path.join(stagedGalleryDirectory, imageName),
        );
      }
    }

    const existingUploadVersionPath = path.join(
      workspaceDirectory,
      "tools",
      "dependencies",
      ".upload_versions.json",
    );
    const uploadVersionCache = await optionalFileContents(
      existingUploadVersionPath,
    );
    const stagingUploadVersionPath = path.join(
      dependenciesDirectory,
      ".upload_versions.json",
    );
    await rm(stagingUploadVersionPath, { force: true });
    if (uploadVersionCache !== null) {
      await writeFile(stagingUploadVersionPath, uploadVersionCache, "utf8");
    }

    await rm(workspaceDirectory, { recursive: true, force: true });
    await rename(stagingDirectory, workspaceDirectory);
  } finally {
    if (galleryPatchDirectory !== null) {
      await rm(galleryPatchDirectory, { recursive: true, force: true });
    }
    await rm(stagingDirectory, { recursive: true, force: true });
  }

  return {
    workspaceDirectory,
    workshopItemId,
    reusedWorkshopItemId,
  };
}
