# CMT Workshop thumbnail formats

## Decision

The RGO Expansion CMT adapter accepts exactly one primary thumbnail named
`thumbnail.png`, `thumbnail.jpg`, `thumbnail.jpeg`, or `thumbnail.gif`.
Steam's `SetItemPreview` requires the image to be smaller than 1 MB; the
adapter rejects larger files before staging.

The pinned CMT uploader only searches for PNG thumbnail names. For a selected
non-PNG image, the adapter applies
[`integration/patches/cmt-thumbnail-formats.patch`](../patches/cmt-thumbnail-formats.patch)
to a temporary copy of `tools/upload.py`, preserving the chosen extension in
the release folder and preview path. The local CMT checkout and EU5 mod
payload are not modified.

The patch targets CMT `toolkit-release` commit
`73080c47f6d7667bf899af276ffd0e3674f53a64` and is a GPL-3.0-only modification.
Its license is included in
[`integration/patches/GPL-3.0.txt`](../patches/GPL-3.0.txt).
