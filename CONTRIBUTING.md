# Contributing

Thank you for improving LMDmapper. This repository is intended to stay cloneable,
buildable, and auditable, so source code and documentation belong in GitHub while
large generated artifacts stay out of Git history.

## Development setup

```bash
git clone https://github.com/anttonalberdi/lmdmapper.git
cd lmdmapper
npm install
npm run dev
```

Before opening a pull request, run:

```bash
npm run lint
npm run build:renderer
npm run build:main
```

`npm run build` creates packaged desktop artifacts in `release/`. Those files are
local release outputs and must not be committed.

For changes that touch `.lif` parsing, image loading, or session file handling,
run `npm run benchmark` (or `npm run benchmark -- --quick`) before and after the
change and note any large shift in the pull request. The script writes ~1.5 GB of
temporary `.lif` files and removes them again unless `--keep` is passed; the
committed results in `docs/reference/benchmark.md` should be refreshed only together with
the machine description printed by the run.

## Large files and local data

Do not commit generated installers, build caches, raw microscopy data, local
session files, or files that contain local filesystem paths or laboratory data.
The repository ignores `release/`, `.cache/`, generated `.lif` files, and local
`.lmd` / `.mlmd` session files by default.

If a public example dataset is added later, use synthetic or explicitly
de-identified data and keep large files outside the Git repository.

## Pull requests

Keep changes focused and include a short description of the workflow or bug being
changed. For parser, coordinate, import/export, or session-format changes, add a
manual reproduction note or test fixture description so reviewers can verify the
behavior.

## Changelog and release notes

Every user-facing change is logged before it is released, in **two** places:

1. `CHANGELOG.md`, under the `## [Unreleased]` section at the top. Its
   `Target:` line names the version those entries are headed for.
2. `release-notes/<target>.md`, the file named by that `Target:` line.

Add the same bullet to both. `release-notes/<target>.md` is the source of
truth: `npm run release:build -- --version <target>` copies it into the
CHANGELOG as the new version section and uses it as the GitHub release body.
The `## [Unreleased]` section itself is **replaced** by a fresh stub for the
next patch version, so anything written only there is lost at release time.

Keep entries user-facing and concise, in the style of the existing sections.
Do not edit released version sections; they are a historical record. Do not
bump the version in `package.json` by hand — `release:build` does that, then
rewrites both files and opens the next `Unreleased` section for you.
