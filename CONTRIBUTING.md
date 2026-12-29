# Contributing a theme

Each directory in `themes/` is one light or dark variant. Use a stable lowercase ID for the directory and manifest. Re-importing the same ID replaces the user's copy. Do not reuse a built-in ID.

1. Copy a theme directory. Edit the three translated names, author, ID and version in `manifest.json`. Keep the palette in `theme.css` and narrative typography in `reading.css`. Use the same dialogue color in both files and scope fixed dialogue colors to the matching mode.
2. Add your entry to `catalog.json` in gallery order. Record the upstream repository at a specific commit, include its original notice under `licenses/` and check permission to redistribute. The build embeds notices in CSS because SR accepts only the three theme files.
3. Build the ZIP and import it in SR. Check the navigation, composer, controls, selections and dialogue on a wide and a narrow screen. Use the demo below for a matching preview.
4. Update the two galleries with `node tools/generate-readme.mjs`. Commit the preview, source, credits and both READMEs. Describe your visual changes in a pull request.

## Build and validate

Run from the repository root with Node.js 22.23.2 or later and Info-ZIP on macOS or Linux. Packaging and gallery generation do not require a local SR checkout.

```sh
node tools/build.mjs
node tools/generate-readme.mjs --check
(cd dist && shasum -a 256 -c SHA256SUMS)
```

For the real SR importer checks, use a disposable checkout of the revision pinned in [CI](.github/workflows/validate.yml). It needs pnpm 10.12.1. The browser fixture uses Chrome on macOS and Playwright Chromium on Linux. It uses a local model stub and scratch storage.

```sh
root="$PWD"
work=$(mktemp -d)
git clone https://github.com/SillyRealms/SillyRealms.git "$work/sr"
git -C "$work/sr" checkout a51208cadbb06777d9516e0419b3fdeae536c513
(cd "$work/sr" && pnpm install --frozen-lockfile && pnpm build)
node tools/validate.mjs "$work/sr"
cp tools/preview.spec.ts "$work/sr/tests/product/themes-preview.spec.ts"
(
  cd "$work/sr"
  if [ "$(uname)" = Linux ]; then pnpm exec playwright install chromium; fi
  THEME_ROOT="$root" SHOTS="$work" pnpm exec vitest run tests/product/themes-preview.spec.ts
)
```

Inspect the PNGs in the temporary directory, including the mobile captures. Convert the desktop capture with lossless WebP for the gallery. For example, use `cwebp -lossless "$work/tokyo-night.png" -o previews/tokyo-night.webp`. Set the environment variable `ONLY` to a theme ID to limit the browser run during development. Run the full collection before publishing.

## Release

Bump each changed manifest version and the collection version in `catalog.json`. Update `RELEASE.md` and regenerate the galleries. Once main passes validation, push the matching stable tag (for example `v1.0.0`). The workflow validates the collection again and publishes every ZIP, the catalog and checksums together. Keep asset names stable so README links continue to work.

Resolve catalog preview paths against the repository at the release tag and asset filenames against that release's download directory. After publishing, download the assets via the README links and check them against SHA256SUMS.
