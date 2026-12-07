# Session file format

LMDmapper saves its work as plain UTF-8 JSON, indented with two spaces. A
single session is a `.lmd` file. A multi-session workspace is a `.mlmd` file.
Both are ordinary JSON, so you can read them with any JSON tool without running
the application. See [Interoperability](/reference/interoperability)
for how session files fit with the other outputs.

This page lists what the application writes. It is derived from the save and
load code in `src/renderer/App.tsx`; for the exact shape of a nested value that
is not described here, see the source.

## Top-level keys

A saved file is one JSON object. These keys are always written:

| Key | What it holds |
|---|---|
| `app` | The string `LMDmapper`. |
| `version` | The LMDmapper version that saved the file. |
| `savedAt` | Timestamp of the save. |
| `project` | Project settings (see below). |
| `cryosectionData` | One entry per cryosection with its input files and CSV placements (see below). |
| `designPlates` | The design-plate layout. |
| `collectionPlates`, `collectionPlateNotes`, `collectionColumnAreas`, `collectionMetadata` | The collection-plate contents, notes, per-column areas and collection metadata. |
| `coordinateCache`, `coordinateOverrides` | Cached stage coordinates and manual per-cryosection coordinate overrides. |
| `metadataFilters`, `metadataCodeOverrides`, `metadataNotes` | The metadata table's filter and column state, code overrides and notes. |
| `viewSettings` | Display settings such as image opacity, microns per pixel, cut point and label visibility, image filters, collection plate locks and random-assignment settings. |
| `cutPointVisibility`, `orphanImageVisibility` | Per-cryosection visibility state for cut points and for images without a cut point. |
| `overview`, `overviewSelection`, `overviewCrop`, `overviewContours`, `overviewExportSize` | The overview image state per cryosection: the pre and post overview images, selection, crop, contour point lists and export size. |
| `sessions` | The log of working sessions (id, users, start and end time, status). |
| `history` | Saved-state snapshots, each with `id`, `savedAt`, optional `user` and `sessionId`, and a `snapshot`. |

`overview*` and `cryosectionData` arrays are sized for the maximum of four
cryosections.

### `project`

| Key | What it holds |
|---|---|
| `name`, `description` | Project name and free-text description. |
| `type` | The project type: `Split-plate two cryosections`, `One plate two cryosections`, `One plate one cryosection` or `Flexible multi-cryosection`. |
| `cryosectionCount` | Number of cryosections (1 to 4). |
| `plateCount` | Number of collection plates (1 or 2). |
| `cryosections` | The cryosection configurations (name, color, stage position). |
| `plateBatchIds` | Batch identifiers per plate. |
| `plateAssignments` | Which cryosection fills which plate columns (see [Plate assignment](#plate-assignment)). |

### `cryosectionData`

Each entry holds the files and placements for one cryosection:

| Key | What it holds |
|---|---|
| `lifFiles` | Paths of the `.lif` files opened for this cryosection. |
| `csvFiles` | Paths of the collection CSV files loaded for this cryosection. |
| `csvSourceGroupId` | Internal id that groups CSV files loaded together; may be absent. |
| `csvPlates` | The CSV contents arranged per plate. |
| `csvPlacements` | The CSV rows placed on the plates. |

## File paths

The `.lif` and `.csv` files are not embedded in the session. `lifFiles` and
`csvFiles` store the paths as the application knew them when it saved, which
are the absolute paths chosen in the file dialog. The overview images are
stored by path as well, inside the `overview` entries. If you move a session
file to another computer, or move the images, the paths no longer resolve and
you have to point LMDmapper at the files again. The session keeps everything
else, including contours, plate layouts and metadata.

## Plate assignment

`project.plateAssignments` has one entry per plate. Each entry has a `split`
flag and a `segments` array, and custom layouts add `custom` and `columnCryo`.
The three layouts (whole plate, split 6+6, custom per-column) are described in
full in [Plate assignment](/reference/interoperability#plate-assignment).

Two details that matter when you read the file directly:

- Whole-plate and 6+6 entries are written with two `segments`. Custom entries
  are written with up to four, indexed by cryosection.
- `custom` and `columnCryo` are written only for custom layouts.

## Workspace files (`.mlmd`)

A `.mlmd` file has every key described above, for the primary session, plus a
`workspace` object. LMDmapper writes a workspace file whenever other sessions
are imported into the open one, and a plain `.lmd` file otherwise. If you save
after adding or removing imports, the application prompts for a new path so the
extension matches.

| Key | What it holds |
|---|---|
| `workspace.type` | The string `mlmd`. |
| `workspace.primarySession` | The primary session's `label`, `color` and, when known, `filePath`. |
| `workspace.imports` | One entry per imported session (see below). |
| `workspace.sessionVisibility` | A map from session id to a boolean controlling whether that session is shown. The primary session's id is `workspace:primary`. |

Each entry of `workspace.imports` is a condensed copy of the imported session:

| Key | What it holds |
|---|---|
| `id`, `filePath`, `label`, `color` | Identity and display of the imported session. |
| `plateCount` | Number of plates (1 or 2). |
| `plateAssignments` | The imported session's plate assignments, in the same form as above. |
| `designPlates`, `collectionPlates`, `collectionPlateNotes`, `collectionColumnAreas`, `collectionMetadata` | The imported session's design and collection plates. |
| `metadataRows` | The imported session's metadata rows. |
| `cryosectionNames` | The imported session's cryosection names. |
| `cutPointsByCryoKey` | Cut points of the imported session, keyed by cryosection. |
| `warnings` | Messages produced when the session was imported. |

While imports are present the workspace is read-only for design changes; the
imported sessions are shown alongside the primary one.

## Compatibility

- Old files load. The loader accepts earlier layouts, including files with no
  `cryosectionData` (it falls back to the older `projectFiles`, `csvFiles` and
  `csvPlates` keys) and files with no `plateAssignments` (it rebuilds the
  assignments from the project type and the older start-number keys). Missing
  or malformed values fall back to defaults.
- A session saved without `custom` and `columnCryo` is identical to one saved
  by earlier versions.
- Older versions of LMDmapper ignore `custom` and `columnCryo`, so they lose a
  custom column mapping when they open a file that uses one.
- Files that contain no `workspace` object load as ordinary single sessions.
