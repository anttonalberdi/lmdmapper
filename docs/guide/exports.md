# Exports

LMDmapper writes plain files: CSV for tables, PNG for images, GeoJSON for annotations and JSON for session state. This page lists each export, where to find it and what it writes. Column definitions and coordinate systems are on the [Interoperability](/reference/interoperability) page.

<Shot bare src="/screens/exports-overview-buttons.webp" alt="Row of four Overview export buttons." caption="The Overview tab exports the image, CSV, crop reference and GeoJSON." width="302" height="117" />

## What you can export

| Export | Where | Format | Default file name |
| --- | --- | --- | --- |
| Metadata table | Metadata tab, *Export CSV* | CSV | `<session ID>.csv` |
| Plate configuration | Design tab, *Export plate configuration as CSV* | CSV | `<plate>_configuration.csv` |
| Crop image | Overview tab, *Export image* | PNG | `<cryosection>.png` |
| Crop cut points | Overview tab, *Export CSV* | CSV | `<cryosection>.csv` |
| Crop reference | Overview tab, *Export crop reference* | JSON | `<cryosection>_reference.json` |
| Contours and cut points | Overview tab, *Export GeoJSON* | GeoJSON | `<cryosection>_annotations.geojson` |
| Session | *File → Save* or *Save As...* | `.lmd` (JSON) | chosen in the dialog |

File names are suggestions in the save dialog. You can change them.

## Metadata CSV

*Export CSV* in the Metadata tab opens a column picker. It writes one row per microsample for the rows that pass your search and filter, including one `(µm)` column per contour. This is the table to join to molecular data. See [Metadata](/guide/metadata).

<Shot bare src="/screens/exports-metadata-csv.webp" alt="Export CSV button in the Metadata tab." caption="Metadata exports as a CSV table." width="310" height="159" />

## Plate configuration CSV

In the Design tab, *Export plate configuration as CSV* writes the active plate: a few header lines naming the plate and its cryosections, then one row per well with the well, row, column, sample type, cryosection and microsample code. Use it to hand the layout to someone setting up the physical plate.

<Shot bare src="/screens/exports-plate-csv.webp" alt="Export CSV button in a plate card header in the Design tab." caption="The plate configuration exports from the Design tab." width="383" height="58" />

## Overview exports

The four buttons under *Export* in the right sidebar of the Overview tab all work on the active cryosection. The crop-based ones need a selection rectangle first, see [Contours and cut points](/guide/contours-cut-points).

- *Export image* writes the crop as an RGB PNG, composited from the layers currently visible. It needs a drawn selection rectangle but not *Compute crop*.
- *Export CSV* writes the cut points in the crop with crop-pixel and stage coordinates. If some cut points lie outside the box, LMDmapper asks how to handle them.
- *Export crop reference* writes a JSON sidecar that maps crop pixels back to stage micrometres and gives the micrometres per pixel, which is what you enter when calibrating the PNG.
- *Export GeoJSON* writes all contours and cut points of the cryosection, in the pixel frame of the aligned overview image. Closed contours become polygons, open ones lines, cut points points named by microsample code. Import it in QuPath, or read it in ImageJ/Fiji or napari. Steps for each are in [Interoperability](/reference/interoperability).

The PNG does not carry scale information. Keep it together with its reference JSON.

## Saving sessions

*File → Save* (`Cmd/Ctrl+S`) and *Save As...* (`Cmd/Ctrl+Shift+S`) write the whole session as a `.lmd` file. It is plain JSON holding the plates, cryosections, metadata and contours, so you can reopen it in LMDmapper or read it in a script. Overview images are stored by path, not embedded. Workspaces use the `.mlmd` extension and load through *File → Load Multiple Sessions...* as a read-only combined view.
