# Interoperability

LMDmapper is a curation layer, not an analysis environment. Everything it
produces is meant to leave the application: images as PNG, geometry as GeoJSON,
tables as CSV, and session state as JSON. This page documents the coordinate
systems those outputs use and shows how to consume them in image-analysis
software such as QuPath, ImageJ/Fiji, and napari, and in single-cell or spatial
analysis toolkits such as Seurat and Scanpy.

## Coordinate systems

Three coordinate spaces appear in LMDmapper exports. Every export states which
one it uses, and each is convertible to the others.

| Space | Units | Origin | Where it appears |
| --- | --- | --- | --- |
| Stage | micrometres (µm) | Leica stage origin | `Xcoord` / `Ycoord` columns, GeoJSON `lmdmapper.stagePointsMicrons`, crop reference sidecar |
| Overview image pixels | pixels | top-left of the aligned overview image | GeoJSON feature geometry |
| Crop pixels | pixels | top-left of the exported crop PNG | `Pixel X` / `Pixel Y` columns of the crop CSV |

Stage coordinates are the anchor. They are independent of which overview image
was loaded, how it was aligned, and what crop was drawn, so they are the right
key for joining across sessions or re-deriving pixel positions later.

The `Pixel X` / `Pixel Y` columns in the **metadata** CSV are different: those
are the original pixel coordinates as recorded in the microscope's own CSV
export, preserved for audit purposes. They are not overview-image coordinates.

## What each export contains

### Metadata CSV — *Metadata view → Export CSV*

One row per microsample, keyed by the downstream microsample code. Columns are
user-selectable and reorderable. The spatially relevant ones are `Xcoord` and
`Ycoord` (stage µm), `Size` (µm²), `Shape`, and one column per drawn contour
holding the shortest distance in µm from that cut point to that contour. This is
the table intended for joining to molecular measurements.

### Crop PNG — *Overview view → Export image*

An RGB PNG of the selection rectangle, rendered at the chosen output size, with
the visible pre-cut and post-cut layers composited in the same order they appear
on screen. The PNG itself carries no scale metadata, which is what the crop
reference sidecar is for.

### Crop CSV — *Overview view → Export CSV*

Cut points falling inside the selection, with `Pixel X` / `Pixel Y` in crop-pixel
space and `Xcoord` / `Ycoord` in stage µm. The pixel columns are in exactly the
frame of the exported PNG, so the two files overlay without any transform.

### Crop reference JSON — *Overview view → Export crop reference*

A sidecar that makes the crop PNG spatially referenced. It records the affine
mapping back to stage space:

```json
{
  "application": "LMDmapper",
  "version": "1.5.0",
  "cryosection": "Section A",
  "stagePosition": 1,
  "crop": {
    "imageWidthPx": 1000,
    "imageHeightPx": 1000,
    "micronsPerPixelX": 6.353,
    "micronsPerPixelY": 6.353,
    "stageBoundsMicrons": { "xMin": 5000, "yMin": 10000, "xMax": 11353, "yMax": 16353, "width": 6353, "height": 6353 }
  },
  "stageFromCropPixel": {
    "description": "stageX = originXMicrons + pixelX * micronsPerPixelX; stageY = originYMicrons + pixelY * micronsPerPixelY",
    "originXMicrons": 5000,
    "originYMicrons": 10000,
    "micronsPerPixelX": 6.353,
    "micronsPerPixelY": 6.353
  },
  "layers": [ { "layer": "pre", "filePath": "...", "shownInExport": true, "alignment": { "offsetX": 0, "offsetY": 0, "scaleX": 1, "scaleY": 1 }, "stageBoundsMicrons": { "...": 0 } } ]
}
```

`micronsPerPixelX` / `micronsPerPixelY` are the values to enter as pixel size
when calibrating the crop in QuPath or ImageJ.

### Annotations GeoJSON — *Overview view → Export GeoJSON*

Contours and cut points for the active cryosection, as an RFC 7946
`FeatureCollection`. Geometry is in the pixel frame of the aligned overview
image, so the file can be imported directly onto that image in QuPath.

- Closed contours become `Polygon` features with an explicitly closed ring.
- Open contours stay `LineString` features — no geometry is invented where the
  user drew none.
- Cut points become `Point` features named by microsample code.

Each feature carries QuPath's annotation properties (`objectType`, `name`,
`classification` with a packed ARGB `colorRGB`) plus an `lmdmapper` property
block holding the same geometry in stage µm and the identifiers needed to join
back to the metadata CSV (`microsample`, `well`, `plate`, `sampleType`).

A top-level `lmdmapper` foreign member records the reference image, its pixel
dimensions, the µm-per-pixel scale, and the stage origin. Readers that only
understand plain GeoJSON ignore it.

```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "id": "contour-1",
      "geometry": { "type": "Polygon", "coordinates": [[[747.7, 310.5], [1377.4, 310.5], [1377.4, 709.1], [747.7, 709.1], [747.7, 310.5]]] },
      "properties": {
        "objectType": "annotation",
        "name": "Host tissue",
        "classification": { "name": "Host tissue", "colorRGB": -15817239 },
        "lmdmapper": { "kind": "contour", "layer": "pre", "closed": true, "stagePointsMicrons": [[5000, 10000], [9000, 10000], [9000, 20000], [5000, 20000]] }
      }
    }
  ],
  "lmdmapper": {
    "geometryCoordinateSpace": "reference-image-pixels",
    "referenceLayer": "pre",
    "referenceImageWidthPx": 4000,
    "referenceImageHeightPx": 3000,
    "micronsPerPixelX": 6.353,
    "micronsPerPixelY": 25.086,
    "stageOriginMicrons": { "x": 250, "y": 2212 }
  }
}
```

### Session files — `.lmd` / `.mlmd`

Plain UTF-8 JSON, not a proprietary container. They hold the complete session
state, including contour point lists, plate layouts, cryosection names, and
per-well metadata. Anything the application knows can be recovered from these
files without running the application.

#### Plate assignment

Each plate's `plateAssignments` entry records which cryosection fills which
columns. Three layouts exist:

| Layout | `split` | `custom` / `columnCryo` | Meaning |
|---|---|---|---|
| Whole plate | `false` | absent | all 12 columns belong to `segments[0].cryoIndex` |
| Split 6+6 | `true` | absent | columns 1–6 use `segments[0].cryoIndex`, columns 7–12 use `segments[1].cryoIndex` |
| Custom | `false` | `custom: true`, `columnCryo` | each column is assigned individually |

In a custom layout `columnCryo` is an array of 12 entries, one per plate column
in order, each a zero-based cryosection index (0–3) or `null` for an unassigned
column. A cryosection may appear in non-adjacent columns, and wells in
unassigned columns get no cryosection and no microsample code. `segments` then
holds up to four entries indexed by cryosection index; each carries that
cryosection's microsample numbering start (`positiveStart`, `negativeStart`),
and the numbering continues across all of its columns on the plate.

The `custom` and `columnCryo` keys are written only for custom layouts, so
whole-plate and 6+6 sessions are saved exactly as in earlier versions. Older
versions of LMDmapper ignore these keys and lose a custom column mapping when
they open such a file.

## Image analysis

### QuPath

1. Open the overview image that was aligned in LMDmapper (the path is recorded
   in the GeoJSON under `lmdmapper.referenceImagePath`).
2. Set the pixel size from `lmdmapper.micronsPerPixelX` / `micronsPerPixelY`
   via *Image → Set pixel size*, so QuPath measurements come out in µm.
3. Import the annotations with *File → Object data… → Import objects* and select
   the exported `.geojson`. Contours arrive as classified annotations and cut
   points as point annotations named by microsample code.

To work from a crop instead of the full overview, open the crop PNG and use the
`micronsPerPixelX` / `micronsPerPixelY` from the crop reference JSON. Cut point
positions on that image are the `Pixel X` / `Pixel Y` columns of the crop CSV.

Measurements made in QuPath can be exported and joined back to the LMDmapper
metadata CSV on the microsample code, which is carried in each feature's
`lmdmapper.microsample` property and in the annotation name.

### ImageJ / Fiji

Read the crop PNG and set the scale from the crop reference JSON
(*Analyze → Set Scale*, distance in pixels 1, known distance
`micronsPerPixelX`, unit µm). The crop CSV can be loaded through
*File → Import → Results* and displayed as an overlay, since its pixel columns
are already in the crop's pixel frame.

### napari, scikit-image, and other Python imaging

```python
import json
import geojson  # or: json.load, the file is plain GeoJSON
import numpy as np
from imageio.v3 import imread

image = imread("SectionA.png")
ref = json.load(open("SectionA_reference.json"))
scale = (ref["crop"]["micronsPerPixelY"], ref["crop"]["micronsPerPixelX"])

fc = json.load(open("SectionA_annotations.geojson"))
polygons = [
    np.array(f["geometry"]["coordinates"][0])[:, ::-1]  # (x, y) -> (row, col)
    for f in fc["features"]
    if f["geometry"]["type"] == "Polygon"
]

import napari
viewer = napari.Viewer()
viewer.add_image(image, scale=scale)
viewer.add_shapes(polygons, shape_type="polygon", scale=scale)
```

## Integration with molecular data

The metadata CSV is a sample-level table keyed by microsample code. If the
microsample code is also the column name used in the count matrix produced from
those dissected regions, the join is direct.

Laser microdissection produces one bulk molecular profile per dissected region,
so these regions map to *observations* in Scanpy and to *cells* in Seurat's data
model — each observation being one microsample rather than one cell.

### Scanpy / AnnData

```python
import anndata as ad
import pandas as pd

adata = ad.read_h5ad("counts.h5ad")           # obs_names == microsample codes
meta = pd.read_csv("session_metadata.csv").set_index("Microsample")

adata.obs = adata.obs.join(meta, how="left")

# Stage coordinates as a spatial embedding, in micrometres.
adata.obsm["spatial"] = adata.obs[["Xcoord", "Ycoord"]].to_numpy(dtype=float)

# Contour-distance columns are ordinary numeric covariates.
distance_cols = [c for c in adata.obs.columns if c.endswith("(µm)")]
```

With `obsm["spatial"]` populated, `squidpy` and the spatial plotting functions
in `scanpy` work on the dissected regions directly — `sc.pl.embedding(adata,
basis="spatial", color="Host tissue (µm)")`, neighbourhood graphs built on
stage coordinates, and spatial autocorrelation statistics.

If the analysis is done on a crop image, use the crop CSV instead and take
`Pixel X` / `Pixel Y` so the embedding is in the same frame as the image.

### Seurat

```r
library(Seurat)

meta <- read.csv("session_metadata.csv", row.names = "Microsample",
                 check.names = FALSE)
obj  <- AddMetaData(obj, metadata = meta[colnames(obj), , drop = FALSE])

# Stage coordinates as a dimensional reduction, so they can be plotted and
# used like any other embedding.
coords <- as.matrix(obj@meta.data[, c("Xcoord", "Ycoord")])
colnames(coords) <- c("spatial_1", "spatial_2")
obj[["spatial"]] <- CreateDimReducObject(embeddings = coords, key = "spatial_",
                                         assay = DefaultAssay(obj))

DimPlot(obj, reduction = "spatial", group.by = "Sample Type")
FeaturePlot(obj, reduction = "spatial", features = "nFeature_RNA")
```

Note that `check.names = FALSE` matters: contour-distance columns are named
after the contour, for example `Host tissue (µm)`, and R would otherwise mangle
them.

### Sample-type and status filtering

Two columns should be consulted before any row enters an analysis.

`Status` is exported in upper case as one of `OK`, `WARN`, `BAD`, `PENDING`,
`INFERRED`, or `MANUAL`. `INFERRED` and `MANUAL` take precedence over the
coordinate status, so a row whose coordinates were entered or reassigned by hand
reports that fact rather than reporting `OK`. This is the audit trail: anything
other than `OK` means a downstream user should decide explicitly whether to
trust the coordinate.

`Sample Type` is exported as the single-letter code: `P` positive sample, `X`
positive control, `M` membrane control, `Z` lysis control, `R` reaction control,
`N` not used. Controls should not enter a spatial embedding.

```python
usable = adata[(adata.obs["Status"] == "OK") & (adata.obs["Sample Type"] == "P")]
```

Numeric columns are written with `toFixed`, so they are plain decimal strings
with no thousands separators and parse directly as floats in any locale.

### Column names are configurable

Column headers come from the keyword library (*Session → Keyword library*), so a
project that has renamed `Microsample` or `Xcoord` will export those names
instead. The defaults are used throughout this page. If you script against these
files, read the header row rather than assuming fixed positions.

## Current limits

- The crop PNG is written as PNG, not OME-TIFF, so pixel size travels in the
  sidecar rather than embedded in the image header.
- GeoJSON geometry is written for one reference overview image per export. When
  both pre-cut and post-cut layers are loaded and aligned, contours belonging to
  either layer are mapped into the reference layer's pixel frame; that is
  correct only insofar as the two layers are aligned to each other, which is a
  manual step in the Overview view.
- Contour distances in the metadata CSV are computed for every contour drawn on
  the cryosection, whether or not it is currently visible in the Overview view;
  hiding a contour changes the display only. The GeoJSON export likewise
  includes all contours, and records each one's in-app visibility in
  `lmdmapper.visibleInApp`.
- Stage coordinates depend on usable Leica stage-position metadata and on an
  appropriate micrometres-per-pixel value, which should be validated for each
  acquisition configuration.
