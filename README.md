# LMDmapper (v1.5.0)

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.20827562.svg)](https://doi.org/10.5281/zenodo.20827562)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Docs](https://img.shields.io/badge/docs-alberdilab.dk-blue)](https://www.alberdilab.dk/lmdmapper/)

**Documentation: https://www.alberdilab.dk/lmdmapper/**

LMDmapper is an open-source desktop tool for curating Leica laser
microdissection sessions. It links `.lif` image metadata, microscope CSV
exports, plate layouts, spatial coordinates, and downstream sample metadata in a
local Electron application built with Vite, React, and TypeScript.

Source code is hosted on GitHub so the application can be cloned, audited, and
modified. Packaged installers and archives are generated locally in `release/`,
which is intentionally ignored by Git.

<!-- BEGIN DOWNLOADS -->
## Download

Pre-built installers for **v1.5.0** are archived on Zenodo
([DOI 10.5281/zenodo.22089555](https://doi.org/10.5281/zenodo.22089555)). Pick the build for your
platform; the right-hand column lists alternative formats.

| Platform | Architecture | Installer | Other formats |
| --- | --- | --- | --- |
| macOS | Apple Silicon (arm64) | [`.dmg`](https://zenodo.org/records/22089555/files/lmdmapper_1.5.0_arm64_mac.dmg?download=1) | [`.zip`](https://zenodo.org/records/22089555/files/lmdmapper_1.5.0_arm64_mac.zip?download=1) |
| macOS | Intel (x64) | [`.dmg`](https://zenodo.org/records/22089555/files/lmdmapper_1.5.0_x64_mac.dmg?download=1) | [`.zip`](https://zenodo.org/records/22089555/files/lmdmapper_1.5.0_x64_mac.zip?download=1) |
| Windows | x64 | [`.exe`](https://zenodo.org/records/22089555/files/lmdmapper_1.5.0_x64_win.exe?download=1) | [`.zip`](https://zenodo.org/records/22089555/files/lmdmapper_1.5.0_x64_win.zip?download=1) |
| Windows | arm64 | [`.exe`](https://zenodo.org/records/22089555/files/lmdmapper_1.5.0_arm64_win.exe?download=1) | [`.zip`](https://zenodo.org/records/22089555/files/lmdmapper_1.5.0_arm64_win.zip?download=1) |
| Windows | 32-bit (ia32) | [`.exe`](https://zenodo.org/records/22089555/files/lmdmapper_1.5.0_ia32_win.exe?download=1) | [`.zip`](https://zenodo.org/records/22089555/files/lmdmapper_1.5.0_ia32_win.zip?download=1) |
| Linux | x64 (x86_64) | [`.AppImage`](https://zenodo.org/records/22089555/files/lmdmapper_1.5.0_x86_64_linux.AppImage?download=1) | [`.deb`](https://zenodo.org/records/22089555/files/lmdmapper_1.5.0_amd64_linux.deb?download=1) · [`.rpm`](https://zenodo.org/records/22089555/files/lmdmapper_1.5.0_x86_64_linux.rpm?download=1) · [`.tar.gz`](https://zenodo.org/records/22089555/files/lmdmapper_1.5.0_x64_linux.tar.gz?download=1) |
| Linux | arm64 (aarch64) | [`.AppImage`](https://zenodo.org/records/22089555/files/lmdmapper_1.5.0_arm64_linux.AppImage?download=1) | [`.deb`](https://zenodo.org/records/22089555/files/lmdmapper_1.5.0_arm64_linux.deb?download=1) · [`.rpm`](https://zenodo.org/records/22089555/files/lmdmapper_1.5.0_aarch64_linux.rpm?download=1) · [`.tar.gz`](https://zenodo.org/records/22089555/files/lmdmapper_1.5.0_arm64_linux.tar.gz?download=1) |

Verify downloads against [`SHA256SUMS-1.5.0.txt`](https://zenodo.org/records/22089555/files/SHA256SUMS-1.5.0.txt?download=1).
For other releases, browse the [all-versions Zenodo record](https://doi.org/10.5281/zenodo.20827562) or the
[GitHub releases page](https://github.com/anttonalberdi/lmdmapper/releases).
<!-- END DOWNLOADS -->

## Features
- Open one or more `.lif` files into a single project
- Parse and list image elements with metadata
- View 2D RGB 8-bit images
- Spatial layout canvas using stage positions
- Assign cryosections to collection-plate columns as a whole plate, a 6+6 split,
  or a custom per-column layout (for example cryosection 1 in columns 1–3,
  cryosection 2 in columns 4–8, and cryosection 3 in columns 9–10; a cryosection
  can also cover non-adjacent columns, and columns can be left unassigned)

## Interoperability
Everything LMDmapper produces is meant to leave the application. Metadata and
crop tables are exported as CSV, contours and cut points as GeoJSON that imports
directly into QuPath, ImageJ/Fiji, or napari, crop images as PNG with a JSON
sidecar carrying the stage-coordinate reference, and session state as plain JSON
`.lmd` / `.mlmd` files.

The metadata CSV is keyed by microsample code, so it joins straight into
`adata.obs` in Scanpy or `AddMetaData` in Seurat, with stage coordinates usable
as a spatial embedding.

Coordinate systems, file layouts, and worked examples for each of these tools:
<https://www.alberdilab.dk/lmdmapper/reference/interoperability>.

## Performance
Measured on an Apple M3 (8 cores, 16 GB RAM) with synthetic sessions. Listing
the images in a `.lif` file reads only its XML header, image data is read on
demand, and thumbnails are built by strided row reads, so browsing a session
does not scale with the size of the file.

| Session | `.lif` size | List images | First image shown | Further images |
| --- | ---: | ---: | ---: | ---: |
| 24 images, 1024x1024 px | 72 MB | 2 ms | 44 ms | 7 ms |
| 96 images, 1024x1024 px | 288 MB | 7 ms | 126 ms | 7 ms |
| 500 images, 256x256 px | 94 MB | 25 ms | 43 ms | 3 ms |
| 2 slide overviews, 12000x9000 px | 618 MB | 1 ms | 179 ms | 6 ms |

Saving and reloading a session with 960 cut points takes under 2 ms for a
0.5 MB `.lmd` file; a workspace of 6 sessions (2304 cut points) takes about
4 ms for 1.7 MB. Peak additional memory stays below 160 MB while listing and
browsing thumbnails, and rises to roughly the size of the image when a
full-resolution element is displayed.

Full method, caveats, and known limits: [docs/reference/benchmark.md](docs/reference/benchmark.md).
Reproduce with:

```bash
npm run benchmark
```

## Requirements
- Node.js 18+
- npm

## Clone and Install
```bash
git clone https://github.com/anttonalberdi/lmdmapper.git
cd lmdmapper
npm install
```

## Development
```bash
npm run dev
```

This launches Vite for the renderer, compiles the main process, and starts Electron.

## Build from Source
Validate the source build without creating installers:

```bash
npm run lint
npm run build:renderer
npm run build:main
```

## Build Installers
```bash
npm run build
```

Electron Builder will generate the default target for the current operating
system in `release/`. Use the platform-specific commands for release artifacts:

```bash
npm run build:mac
npm run build:win
npm run build:linux
```

Release builds cover:

| System | Architectures | Artifacts |
| --- | --- | --- |
| macOS | x64, arm64 | DMG, ZIP |
| Windows | x64, arm64, ia32 | NSIS installer, ZIP |
| Linux | x64, arm64 | AppImage, DEB, RPM, tar.gz |

macOS artifacts should be built on macOS. Linux artifacts should be built on a
Linux host or with Electron Builder's Linux build container; the release
workflow builds Linux x64 and arm64 on separate native runners.

## Release Build Workflow
1. Create the release notes file: `release-notes/<version>.md`
2. Run:
```bash
npm run release:build -- --version <x.y.z>
```

What this does:
- Updates project version files
- Updates `CHANGELOG.md` using `release-notes/<version>.md`
- Runs lint
- Builds the release artifacts supported by the current host
- Writes checksums for all built release artifacts to `release/SHA256SUMS-<version>.txt`

Tagged releases named `v<x.y.z>` also run the GitHub Actions release workflow,
which builds macOS, Windows, and Linux artifacts on separate runners and
publishes them with a combined checksum file.

## Generate a toy `.lif`
```bash
npm run generate:fixture
```

This writes `toy.lif` in the project root. Use **Import LIF files** in the app to load it.
The generated file is ignored by Git.

Larger synthetic files can be generated for testing and benchmarking:

```bash
node scripts/generate-toy-lif.js --elements 96 --width 1024 --height 1024 --out big.lif
```

## Limitations (v1.5.0)
- Only supports 2D RGB, 8-bit, interleaved data (C=3)
- Elements with other formats are listed but show “Unsupported format (v1.5.0)”
- Spatial layout requires StageposX/StageposY metadata

## Contributing and License

Contributions are welcome through GitHub issues and pull requests. See
[CONTRIBUTING.md](CONTRIBUTING.md) for setup, validation, and large-file
guidance.

Documentation source: the documentation site is built from `docs/`. Preview it
with `cd docs && npm install && npm run docs:dev`. Screenshots are regenerated
with `bash docs/scripts/capture.sh` (see
[docs/scripts/README.md](docs/scripts/README.md)).

LMDmapper is released under the [MIT License](LICENSE). If you use it in
research, please cite the archived release via its concept DOI
[10.5281/zenodo.20827562](https://doi.org/10.5281/zenodo.20827562), which always
resolves to the latest version. Citation metadata is provided in
[CITATION.cff](CITATION.cff).

## Notes
The parser expects an XML header (`LMSDataContainerHeader`) followed by raw mem block data.
It scans for `MemBlock_<id>` tokens (ASCII/UTF-16LE) and reads the expected number of bytes.
