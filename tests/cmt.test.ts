import assert from "node:assert/strict";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { prepareCmtWorkspace } from "../scripts/workshop/cmt.js";

async function createFixture() {
  const root = await mkdtemp(path.join(os.tmpdir(), "rgo-expansion-cmt-"));
  const artifactDirectory = path.join(root, "dist", "rgo_expansion");
  const workshopDirectory = path.join(root, "workshop");
  const toolkitDirectory = path.join(root, "cmt-toolkit");
  const toolsDirectory = path.join(toolkitDirectory, "tools");

  await mkdir(path.join(artifactDirectory, ".metadata"), { recursive: true });
  await mkdir(path.join(artifactDirectory, "in_game"), { recursive: true });
  await mkdir(path.join(artifactDirectory, "main_menu"), { recursive: true });
  await mkdir(path.join(workshopDirectory, "change-notes"), {
    recursive: true,
  });
  await mkdir(path.join(workshopDirectory, "gallery"), { recursive: true });
  await mkdir(path.join(toolsDirectory, "dependencies"), { recursive: true });
  await mkdir(path.join(toolsDirectory, "steamworks"), { recursive: true });

  await writeFile(
    path.join(artifactDirectory, ".metadata", "metadata.json"),
    JSON.stringify({ name: "RGO Expansion", id: "rgo_expansion" }),
  );
  await writeFile(
    path.join(artifactDirectory, "in_game", "content.txt"),
    "game content",
  );
  await writeFile(
    path.join(artifactDirectory, "main_menu", "content.yml"),
    "localization",
  );
  await writeFile(
    path.join(workshopDirectory, "STEAM_PAGE.bbcode"),
    "[b]RGO Expansion[/b]",
  );
  await writeFile(
    path.join(workshopDirectory, "thumbnail.jpg"),
    Buffer.from("thumbnail"),
  );
  await writeFile(
    path.join(workshopDirectory, "change-notes", "0.1.0.bbcode"),
    "[b]RGO Expansion 0.1.0[/b]\n\nInitial release.",
  );
  await writeFile(
    path.join(workshopDirectory, "gallery", ".gitkeep"),
    "",
  );
  await writeFile(
    path.join(workshopDirectory, "gallery", "02-overview.png"),
    Buffer.from("two"),
  );
  await writeFile(
    path.join(workshopDirectory, "gallery", "01-overview.jpg"),
    Buffer.from("one"),
  );
  await writeFile(
    path.join(toolsDirectory, "upload.py"),
    [
      'SOURCES = [\n    "in_game",\n    "main_menu",\n]\n',
      'clean_name = clean_name.lower().replace(" ", "-")\n',
      'parser.add_argument("--sync-gallery")\n',
      "from workshop_gallery import SteamUGCGalleryApi\n",
      [
        "    # 4. Handle Thumbnail\n",
        '    thumb_release = os.path.join(ROOT_DIR, ".metadata", "thumbnail-release.png")\n',
        '    thumb_std = os.path.join(ROOT_DIR, ".metadata", "thumbnail.png")\n',
        '    thumb_dest = os.path.join(dest_meta_dir, "thumbnail.png")\n',
        "\n",
        "    if dev_mode:\n",
        "        if os.path.exists(thumb_std):\n",
        "            shutil.copy(thumb_std, thumb_dest)\n",
        "        else:\n",
        "            thumb_dest = None\n",
        "    else:\n",
        "        if os.path.exists(thumb_release):\n",
        "            shutil.copy(thumb_release, thumb_dest)\n",
        "        elif os.path.exists(thumb_std):\n",
        "            shutil.copy(thumb_std, thumb_dest)\n",
        "        else:\n",
        "            thumb_dest = None\n",
        "\n",
        "    return (\n",
      ].join(""),
    ].join(""),
  );
  await writeFile(
    path.join(toolsDirectory, "workshop_gallery.py"),
    "class SteamUGCGalleryApi:\n    pass\n",
  );
  await writeFile(
    path.join(toolsDirectory, "config.toml"),
    [
      "workshop_upload_item_id = 0",
      "upload_mod_by_default = true",
      "upload_workshop_pages_by_default = true",
      "upload_only_on_version_change = true",
      "upload_change_notes_by_default = true",
      "upload_submods_by_default = true",
    ].join("\n"),
  );
  await writeFile(
    path.join(toolsDirectory, "dependencies", "requirements.txt"),
    "steamworks",
  );
  await writeFile(
    path.join(toolsDirectory, "steamworks", "__init__.py"),
    "STEAMWORKS = object\n",
  );

  return {
    root,
    rootDirectory: root,
    artifactDirectory,
    workshopDirectory,
    toolkitDirectory,
  };
}

test("prepares CMT from the assembled RGO Expansion package", async () => {
  const fixture = await createFixture();
  try {
    const options = {
      ...fixture,
      profileId: "rgo-expansion",
      workshopItemId: 0,
      version: "0.1.0",
      syncGallery: true,
    };
    const result = await prepareCmtWorkspace(options);
    const cmtRoot = result.workspaceDirectory;

    assert.equal(result.workshopItemId, 0);
    assert.equal(result.reusedWorkshopItemId, false);
    assert.equal(
      await readFile(
        path.join(cmtRoot, ".metadata", "metadata.json"),
        "utf8",
      ),
      await readFile(
        path.join(fixture.artifactDirectory, ".metadata", "metadata.json"),
        "utf8",
      ),
    );
    assert.equal(
      await readFile(path.join(cmtRoot, ".metadata", "thumbnail.jpg"), "utf8"),
      "thumbnail",
    );
    assert.equal(
      await readFile(path.join(cmtRoot, "in_game", "content.txt"), "utf8"),
      "game content",
    );
    assert.equal(
      await readFile(
        path.join(cmtRoot, "assets", "workshop", "workshop-description.bbcode"),
        "utf8",
      ),
      "[b]RGO Expansion[/b]",
    );
    assert.equal(
      await readFile(
        path.join(cmtRoot, "assets", "workshop", "change-notes.bbcode"),
        "utf8",
      ),
      "[b]v0.1.0:[/b]\n\nInitial release.\n",
    );
    assert.deepEqual(
      await readdir(path.join(cmtRoot, "assets", "workshop", "gallery")),
      ["01-overview.jpg", "02-overview.png"],
    );

    const cmtConfig = await readFile(
      path.join(cmtRoot, "tools", "config.toml"),
      "utf8",
    );
    assert.match(cmtConfig, /workshop_upload_item_id = 0/);
    assert.match(cmtConfig, /upload_mod_by_default = false/);
    assert.match(cmtConfig, /upload_workshop_pages_by_default = false/);
    assert.match(cmtConfig, /upload_only_on_version_change = false/);
    assert.match(cmtConfig, /upload_change_notes_by_default = false/);
    assert.match(cmtConfig, /upload_submods_by_default = false/);
    assert.match(
      await readFile(path.join(cmtRoot, "tools", "upload.py"), "utf8"),
      /clean_name = re\.sub/,
    );

    await writeFile(
      path.join(cmtRoot, "tools", "config.toml"),
      cmtConfig.replace(
        "workshop_upload_item_id = 0",
        "workshop_upload_item_id = 123456",
      ),
    );
    const refreshed = await prepareCmtWorkspace(options);
    assert.equal(refreshed.workshopItemId, 123456);
    assert.equal(refreshed.reusedWorkshopItemId, true);
  } finally {
    await rm(fixture.root, { recursive: true, force: true });
  }
});

test("rejects oversized gallery images before staging", async () => {
  const fixture = await createFixture();
  try {
    await writeFile(
      path.join(fixture.workshopDirectory, "gallery", "too-large.png"),
      Buffer.alloc(1_000_000),
    );
    await assert.rejects(
      prepareCmtWorkspace({
        ...fixture,
        profileId: "rgo-expansion",
        workshopItemId: 0,
        version: "0.1.0",
        syncGallery: true,
      }),
      /Gallery image must be smaller than 1 MB/,
    );
  } finally {
    await rm(fixture.root, { recursive: true, force: true });
  }
});

test("rejects an oversized primary Workshop preview before staging", async () => {
  const fixture = await createFixture();
  try {
    await writeFile(
      path.join(fixture.workshopDirectory, "thumbnail.jpg"),
      Buffer.alloc(1_000_000),
    );
    await assert.rejects(
      prepareCmtWorkspace({
        ...fixture,
        profileId: "rgo-expansion",
        workshopItemId: 3860476632,
        version: "0.1.0",
      }),
      /Workshop thumbnail must be smaller than 1 MB/,
    );
  } finally {
    await rm(fixture.root, { recursive: true, force: true });
  }
});
