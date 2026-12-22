# Workshop publishing with CMT

## Release boundary

The `rgo-expansion` CMT profile uses `workshop/` for the Workshop description,
thumbnail, gallery, and versioned change notes. Its item ID is stored in
`config/cmt-workshop.json`; `0` creates a new item on the first explicit
publish, and the created ID is then recorded in that file for later updates.

The CMT adapter builds and validates the RGO Expansion package, then stages an
isolated uploader project under `dist/cmt-workspaces/rgo-expansion/project`.
`prepare` does not connect to Steam, create an item, or upload. Only the
explicit `publish` command can invoke the uploader, after requiring an exact
confirmation token immediately before upload.

CMT does not set Workshop visibility. Verify the target item's visibility in
Steam for private validation; `--dev` is not a privacy setting. Keep Steam
authentication in Steam itself and never place credentials or Steam Guard
data in this repository or generated artifacts.

## Prepare and inspect

The CMT checkout and Python environment can be kept outside this repository.
Set these variables to the CMT checkout and Python environment you want to
reuse (for example, the ignored local setup in another mod repository):

```powershell
$toolkitDir = "C:\path\to\community-mod-toolkit"
$python = "C:\path\to\cmt-venv\Scripts\python.exe"
npm run workshop:cmt -- prepare --profile rgo-expansion `
  --toolkit-dir $toolkitDir
```

The adapter runs typecheck, tests, build, and package validation before
preparing. Inspect the staged metadata, thumbnail, Workshop description, and
versioned change notes. Confirm required items, attribution, redistribution
permissions, and the intended private Workshop target before publishing.
The project's vanilla-content permission and its scope for Workshop
redistribution are recorded in the
[Phase 1 release decisions](../decisions/phase-one-release.md); third-party
assets require separate permission and attribution.

CMT reads `workshop/change-notes/<metadata-version>.bbcode`, strips the
optional `[b]RGO Expansion <version>[/b]` source heading, and stages the body
under Steam's `change-notes.bbcode` with a `[b]v<version>:[/b]` heading.
Verify that staged file during `prepare`; this keeps the repository's notes
versioned while matching the format uploaded to Steam.

## Explicit publish

The first attempt created a Workshop item, and its ID is now saved to
`config/cmt-workshop.json`; the next upload requires `UPDATE`. Steam requires
the primary preview image set with `SetItemPreview` to be smaller than 1 MB.
The adapter accepts PNG, JPG, JPEG, or GIF thumbnails and preserves the
selected format. The current `workshop/thumbnail.jpg` is below the limit and
passed CMT preparation. Oversized thumbnails are rejected during preparation.

```powershell
npm run workshop:cmt -- publish --profile rgo-expansion `
  --toolkit-dir $toolkitDir `
  --python $python `
  --confirm-publish "PUBLISH rgo-expansion UPDATE"
```

Do not run the publish command until the release checks, permissions,
attribution, and target visibility have been reviewed. The confirmation token
is a human gate, not a substitute for those checks.

## Gallery synchronization

`--sync-gallery` replaces the Workshop item's existing gallery with the local
images. The CMT gallery adapter accepts JPG, JPEG, and PNG files smaller than
1 MB. It ignores the `.gitkeep` placeholder but rejects other unsupported
entries and oversized images before upload. The current eight JPG images are
below the limit and passed CMT preparation with gallery sync enabled. Recheck
new images before adding them; omitting `--sync-gallery` leaves the Workshop
gallery unchanged.

Gallery support is applied to a temporary copy of the pinned CMT toolkit and
is never written into that toolkit checkout. JPEG thumbnail support is also
applied through a separate temporary patch. See the
[gallery integration decision](../integration/decisions/CMT-Gallery-Sync.md)
and the maintained [CMT gallery patch](../integration/patches/cmt-gallery-sync.patch),
as well as the [thumbnail format decision](../integration/decisions/CMT-Thumbnail-Formats.md).
See Steam's [ISteamUGC API](https://partner.steamgames.com/doc/api/ISteamUGC#SetItemPreview)
for the primary preview size limit.
