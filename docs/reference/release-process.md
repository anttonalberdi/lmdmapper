# Release process

Use this checklist when publishing a LMDmapper release that should include
source code, built desktop artifacts, checksums, and a citable archive.

## 1. Prepare the release locally

1. Create or update `release-notes/<version>.md`.
2. Run the release preparation script:

```bash
npm run release:build -- --version <x.y.z>
```

On macOS, the local script builds macOS x64/arm64 and Windows x64/arm64/ia32
artifacts. On Windows it builds Windows artifacts. On Linux it builds Linux
x64/arm64 artifacts. The script writes checksums for all artifacts it produced
to `release/SHA256SUMS-<version>.txt`.

## 2. Publish the GitHub release

Push a tag named `v<x.y.z>`:

```bash
git tag v<x.y.z>
git push origin v<x.y.z>
```

The `Release` GitHub Actions workflow builds and publishes these assets:

| System | Architectures | Artifacts |
| --- | --- | --- |
| macOS | x64, arm64 | DMG, ZIP |
| Windows | x64, arm64, ia32 | NSIS installer, ZIP |
| Linux | x64, arm64 | AppImage, DEB, RPM, tar.gz |

The workflow also uploads `SHA256SUMS-<version>.txt` for the full combined
release asset set. Linux x64 and arm64 artifacts are built on separate native
GitHub runners to avoid cross-architecture AppImage packaging problems.

## 3. Archive on Zenodo

1. Confirm the GitHub release contains the source archive, all expected built
   artifacts, and the combined checksum file.
2. Let Zenodo archive the tagged GitHub release.
3. Add the Zenodo DOI to `CITATION.cff`, the README, and the manuscript before
   final submission.
4. Keep the GitHub release notes and Zenodo description aligned so users can
   identify the correct artifact for their operating system and CPU.

## Refreshing the documentation screenshots

The screenshots on the documentation site are generated from a toy dataset,
not captured by hand. After each release, regenerate them so they match the
released interface:

```bash
cd docs/scripts && npm install && node make-demo-data.js && bash capture.sh
```

`docs/scripts/capture.sh` drives the application and writes the images to
`docs/public/screens/`. A few things to know before you run it:

- Pass `--only <id>` to `capture.sh` to regenerate a single shot instead of
  the whole set.
- Close any running LMDmapper first. The application is single-instance, so a
  copy that is already open stops the capture from starting its own.
- Review every changed image in both the dark and the light theme before you
  commit.

The documentation site deploys automatically from `main` through the Docs
workflow. The repository's GitHub Pages source is set to GitHub Actions, so
merging to `main` is all that is needed to publish.
