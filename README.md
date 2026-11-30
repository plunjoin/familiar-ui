# Familiar Vue workspace

The publishable `familiar-vue` component package and the docs/showcase that presents it.

Repository: https://github.com/plunjoin/familiar-ui
Live docs: https://plunjoin.github.io/familiar-ui/
npm: https://www.npmjs.com/package/familiar-vue

```
packages/library   the npm package: sources, engine ports, build scripts
apps/docs          the showcase: registry, views, demo pages, design tokens
tools              headless browser verification
scripts            package checks
```

## Commands

```bash
npm run dev            # docs app at http://127.0.0.1:5182
npm run typecheck      # vue-tsc over the docs and library
npm run build:lib      # JS bundles + .d.ts declarations for the package
npm run build:docs     # static docs build into ./dist
npm run build          # both
npm run check          # typecheck + package entry audit (used by CI)
npm run check:package  # build the library, pack it, verify every public entry
npm run verify:showcase # headless Edge run: catalog/demo/mobile checks
```

## CI/CD

- Pull requests and pushes to `master` run typechecking and the package audit.
- Pushes to `master` deploy the docs site to GitHub Pages at `/familiar-ui/`.
- Publishing a GitHub release with a tag like `v0.3.1` builds and publishes `familiar-vue` to npm. The release tag must match `packages/library/package.json` after removing the leading `v`.

The npm workflow uses the `NPM_TOKEN` repository secret with automation access. Configure it in GitHub repository settings before creating a release; `NPM_CONFIG_PROVENANCE` is enabled automatically when GitHub provides an OIDC token.

## Adding a component

1. Create `packages/library/src/blocks/<family>/` with an `index.ts` barrel and export the component from it.
2. Add the family to `vite.lib.config.ts` (`build.lib.entry`), to the root alias list in `vite.docs.config.ts`, to `tsconfig.json` paths, and to `packages/library/package.json` `exports`.
3. Create the demo at `apps/docs/src/demos/<Name>Demo.vue`.
4. Add one metadata file under `apps/docs/src/registry/catalog/` and one line in `apps/docs/src/registry/index.ts`.

The catalog, search, filters, detail routes, pager, counts and install card all derive from that metadata entry.

## Publishing

The package lives in `packages/library`. Before publishing:

```bash
npm run check:package
npm login
cd packages/library
npm publish
```

`check:package` fails if any entry promised by the `exports` map is missing from the tarball.

Only components whose license permits public redistribution may be added to this package. In particular, Bencho **Pro** blocks are licensed for use inside your own products and must **not** be published as part of this or any other public component library.
