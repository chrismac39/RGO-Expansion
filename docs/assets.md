# Image assets

The fruit, orchard, and tuber artwork is stored in this repository under
`main_menu/gfx/interface/icons/`. The `trade_goods` and `modifier_types`
directories contain the base goods icons and their modifier variants;
`trade_goods/illustrations` contains the larger goods illustrations.
Tuber icons are `cassava`, `sweetpotato`, and `taro`; their PNG sources and
game-ready DDS files are checked into the same directories as the fruit art.

## Vanilla game artwork

For EU5 modding, PDX Tinto's permission covers using, altering, modifying, and
redistributing vanilla game files and images as part of mods, including
Workshop releases. The exact quote and scope confirmation are recorded in the
[Phase 1 release decisions](../decisions/phase-one-release.md). This does not
grant rights to third-party artwork. Keep the installed game files read-only;
reference vanilla icons through supported game mechanisms rather than copying
their files into this repository.

The compositor, vanilla-icon importer, and DDS converter are maintained in
the sibling [EU5 Image Tools](https://github.com/chrismac39/eu5-image-tools)
repository. From that repository, set `$modRoot` to this checkout and use:

```powershell
$modRoot = "C:\path\to\RGO-Expansion"
$graphics = Join-Path $modRoot "main_menu\gfx"
$goods = Join-Path $graphics "interface\icons\trade_goods"
$modifierTypes = Join-Path $graphics "interface\icons\modifier_types"

foreach ($modifier in @("positive", "negative", "inflation", "pop_demand")) {
  & .\.venv\Scripts\python.exe scripts\assets\build_modifier_icons.py `
    --all-goods --modifier $modifier `
    --source-dir $goods `
    --modifier-dir input\modifiers `
    --output-dir $modifierTypes `
    --overwrite
}

& .\.venv\Scripts\python.exe scripts\assets\convert_rgo_images.py `
  --source $graphics --dds-output $graphics
```

Vanilla game files are read-only. Use the standalone importer to copy a
selected vanilla icon into the image-tools repository's ignored
`input/modifiers/` directory before composing it into a project asset. Record
the source and redistribution terms for any externally sourced artwork.
