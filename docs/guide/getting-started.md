# Getting started

LMDmapper is an open-source desktop app for curating Leica laser microdissection sessions. It links `.lif` image metadata, microscope CSV exports, plate layouts, stage coordinates and sample metadata in one local application, and exports everything as plain CSV, GeoJSON, PNG and JSON files. Nothing leaves your computer unless you export it.

<Shot src="/screens/start-session-modal.webp" alt="Start session dialog with an 'Add user...' field, two listed users and a Start session button." caption="The Start session dialog asks who is working on the session." width="1200" height="800" />

## Install

Download the installer for your system from the table in the [README](https://github.com/anttonalberdi/lmdmapper#download). Builds exist for macOS (Apple silicon and Intel), Windows (x64, arm64, ia32) and Linux (x64, arm64). Releases are archived on Zenodo, and each one ships a checksum file you can verify the download against.

To run from source instead, you need Node.js 18+ and npm:

```bash
git clone https://github.com/anttonalberdi/lmdmapper.git
cd lmdmapper
npm install
npm run dev
```

## Start a session

When the app opens, the *Start session* dialog asks you to select one or more users for the session. Type a name in the *Add user...* field and click *Add* (or press Enter); saved users stay in the list and can be removed with *Remove*. Tick the people working on the session and click *Start session*. The button stays disabled until at least one user is selected.

To begin another session later, use *File* > *New Session* (`CmdOrCtrl+N`).

## The tabs

<Shot src="/screens/app-tabs-overview.webp" alt="LMDmapper window with the tab bar Session, Design, Metadata, Collection, Coordinates and Overview." caption="The six tabs follow the order of a typical experiment." width="1200" height="800" />

The tabs run left to right in the order you normally use them:

1. *Session*: session ID, cryosections and plates. See [Session, plates and cryosections](/guide/session-plates-cryosections).
2. *Design*: sample types for every well of each plate. See [Design and sample types](/guide/design-sample-types).
3. *Metadata*: one table with all sample information. See [Metadata](/guide/metadata).
4. *Collection*: what was collected from each well, imported from CSV or entered by hand. See [Collection CSV](/guide/collection-csv).
5. *Coordinates*: `.lif` images and microscope CSV files turned into stage coordinates. See [Opening .lif files and Coordinates](/guide/opening-lif-files).
6. *Overview*: overview images, contours and cut points. See [Overview alignment](/guide/overview-alignment) and [Contours and cut points](/guide/contours-cut-points).

::: tip
Many labels (including the *Session* tab name) come from the Keyword Library, so your installation can show different wording. This guide uses the default labels. See [Keyword Library](/guide/keyword-library).
:::

## Save and load sessions

The *File* menu holds the session commands:

| Command | Shortcut |
| --- | --- |
| *New Session* | `CmdOrCtrl+N` |
| *Load Session* | `CmdOrCtrl+O` |
| *Load Multiple Sessions...* | `CmdOrCtrl+Shift+O` |
| *Save* | `CmdOrCtrl+S` |
| *Save As...* | `CmdOrCtrl+Shift+S` |
| *Keyword Library* | none |

A session is saved as a plain JSON `.lmd` file. *Load Multiple Sessions...* opens several sessions together as a workspace (`.mlmd`); in a workspace, Design and Collection are read-only. The file layout is described in [Session file format](/reference/session-file-format).

The `.lif` and CSV files themselves are not copied into the session file; it stores their paths, so keep the source files where LMDmapper can find them.

## Next steps

- Define your cryosections and plates in [Session, plates and cryosections](/guide/session-plates-cryosections).
- Learn what LMDmapper writes out in [Exports](/guide/exports) and [Interoperability](/reference/interoperability).
