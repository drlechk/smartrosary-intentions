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
