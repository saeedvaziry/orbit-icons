# Drawing an icon

Edit the SVGs in [svg](svg). Start with a 24 × 24 viewBox, rounded joins and caps, a 1.85 stroke and `currentColor`. Leave room for the whole stroke inside the frame. Check the silhouette at 16 px as well as 24 px.

Give the file a lowercase, hyphenated name. Add that name and a few useful search words to one category in [icons.json](icons.json). For instance, people looking for `paperclip` may search for “attachment”.

## Rebuild

With Node.js 22.12 or newer, run the following from the project root.

```sh
npm ci
npm run build
npm test
```

The build produces the PNGs, WebPs, vector PDFs, SVG sprite, gallery data and downloadable ZIP. Open [index.html](index.html) locally to check both themes. When the icon count changes, capture [the preview](docs/preview.html) in a 2160 × 1080 browser viewport, save it as `docs/preview.png` and update its alt text in the README.

Contribute original drawings that you can share under [CC0](LICENSE).

## Publishing

Pull requests check the committed files, rebuild every format and rerun the tests. A passing build on `main` publishes the [gallery](https://saeedvaziry.github.io/orbit-icons/) to GitHub Pages. To redeploy, run [CI and Pages](https://github.com/saeedvaziry/orbit-icons/actions/workflows/pages.yml) on the main branch.
