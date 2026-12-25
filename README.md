# SmartRosary Intentions

Canonical intention definitions for SmartRosary intention NVS packages and the
public intention preview page.

This repository owns the intention content. The intentions editor owns manual
editing, import/export, NVS encoding, validation, and BLE upload behavior.

[Open website](https://drlechk.github.io/smartrosary-intentions/)

<a href="https://buymeacoffee.com/drlechk"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy me a coffee" width="180"></a>

The Smart Rosary logo opens the [product home page](https://drlechk.github.io/smartrosary/).

## Contents

- `intentions/*.json` contains single-intention preset source data.
- `packages/*.json` contains multi-entry publishable intention package source
  data.

## The Pope’s prayer intentions for 2027

Select one of the seven `papal-2027-<language>` packages. Each contains
January through December in order. The month and year identify the slot.
The first paragraph contains the published heading and the second the
prayer. When loading a package, accept the calendar dates or skip them
and set dates manually in the planner.

The [Pope’s Worldwide Prayer Network](https://www.popesprayer.va/pray/)
published these annual sheets for 2027 (checked 25 December 2026).

- [Deutsch](https://www.popesprayer.va/wp-content/uploads/2026/02/DE-GEBETSANLIEGEN-DES-HEILIGEN-VATERS-FUR-2027.pdf)
- [English](https://www.popesprayer.va/wp-content/uploads/2026/01/ENG-POPE-LEO-XIV-PRAYER-INTENTIONS-2027.pdf)
- [Español](https://www.popesprayer.va/wp-content/uploads/2026/01/ESP-INTENCIONES-PAPA-LEON-XIV-1.pdf)
- [Français](https://www.popesprayer.va/wp-content/uploads/2026/01/FR-INTENTIONS-2027-PAPE-LEON-XIV-2027.pdf)
- [Italiano](https://www.popesprayer.va/wp-content/uploads/2026/01/ITA-INTENZIONI-PAPA-LEON-XIV.pdf)
- [Polski](https://www.popesprayer.va/wp-content/uploads/2026/02/PL-INTENCJE-PAPIESKIE-2027.pdf)
- [Português](https://www.popesprayer.va/wp-content/uploads/2026/01/PT-INTENCOES-DE-ORACAO-DO-SANTO-PADRE_2027.pdf)

Open the PDF beside the package preview to check the original text.
The optional `sourceUrl` travels with the catalog entry and each downloadable
profile. It points directly to the language-specific annual sheet. The
`source` field still identifies the repository file. Neither field is
written to the device.

The network lists no Latin edition for 2027. Do not substitute a translation.
When checking the Italian sheet, compare the rendered page because its
text layer misreads some ligatures. The device profiles add line breaks
and discretionary hyphens. The package sources retain the original wording.

## Generate Published Binaries

From the intentions editor repository:

```sh
node scripts/generate-intentions-binaries.mjs ../smartrosary-web-installer/intentions
```

The editor script reads single presets from `intentions/*.json` and multi-entry
packages from `packages/*.json` in this sibling repository by default.
Set `SMARTROSARY_INTENTIONS_DIR` to use a different checkout.

## Build Preview Page Data

```sh
node scripts/build-pages-data.mjs
```

The script reads `intentions/*.json` and `packages/*.json`, then writes
`intentions-data.json` for `index.html`. For GitHub Pages staging:

```sh
node scripts/build-pages-data.mjs --site-dir=_site
```

## Consumers

- `smartrosary-intentions-editor` reads package definitions when generating
  NVS intention binaries.
- GitHub Pages builds `intentions-data.json` from this repository and serves
  `index.html` as a browsable intention preview.
- `smartrosary-web-installer` publishes generated
  `intentions/nvs-intentions-*.bin` packages.
- `smartrosary-app` downloads the published installer packages.
- `smartrosary-mockups` and `smartrosary-howto` keep preview fixture copies
  synced from this repository for standalone static pages.

## Web release

Use Node.js 22 or newer and npm.

```sh
npm ci
npm run build
npm test
python3 -m http.server 8080 --directory dist
```

Edit the TypeScript in `src/` and run `npm run compile` to refresh the checked-in browser entry for direct source hosting. The build checks that it matches and stages only public assets in `dist/`. The workflow runs on main pushes, v-prefixed tags, published releases and manual dispatch. GitHub Pages publishes the generated site.

## License and credits

Credit **SmartRosary and its contributors**. Noncommercial forks and changes are permitted with attribution. See [LICENSE](LICENSE) and [third-party credits and dependencies](README-LICENSES.md).

## Spiritual adoption

The daily prayer is available as an optional single intention in Polish,
German, English, French, Spanish, Italian, Portuguese and Latin. Pick just
one language. The two Polish parish packages are independent.

The Polish preset keeps its existing wording. The other seven texts are
project translations of that preset, not official editions. The daily
prayer is distinct from the initial pledge. See the guidance from
[Jasna Góra](https://centrumzawierzenia.jasnagora.pl/dziela/duchowa-adopcja-dziecka-poczetego/)
and the [Archdiocese of Przemyśl](https://przemyska.pl/duchowa-adopcja/kiedy-i-jak-przyjac/).
Line breaks in the translations are measured with Montserrat at 16 px
for the 240 px display. Keep the text scrollable on larger profiles too.

### Language in the installer

Set `language` on each single intention and package to a BCP 47 language tag such as `pl`, `de` or `la`. Group entries in each package by language. Run `node scripts/build-pages-data.mjs` to refresh `intentions-data.json`. The installer reads the published catalog at runtime and groups entries by this field. A new language needs no installer translation or filename convention.

## Firmware 2.0 reader layouts

Edit the plain texts in `intentions/` and `packages/`. Use newlines only for
paragraphs. Run `node scripts/build-pages-data.mjs` to update the importable
`profiles/<hardwareId>/<id>.json` packages and catalog together. Select
`item.layouts[hardwareId]` for descriptions after detection. Fall back to the
plain entries. Do not reflow edits. The small round devices share metrics.

The reader widths are 184, 356, 317 and 397 px on 240, 466, portrait and
landscape devices. The advances and pair adjustments in
`scripts/font-widths.json` were measured with LVGL 8 using Montserrat 12
on the small display and the corresponding Montserrat 16 on larger ones.
Recheck them in Rosary Lab when changing DeviceMenu or the fonts.

### Calendar months

An optional `months` array on a package lists one distinct `YYYY-MM` per entry in storage order (2020–2099).
The catalog, profiles and manifests retain this array. Clients ask before applying UTC calendar
months from the first day at 00:00 through the final day at 23:59:59 inclusive.
Keep mystery and decade unassigned. Without metadata never infer dates from titles or list length.
