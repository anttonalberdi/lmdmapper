# Opening .lif files and Coordinates

The *Coordinates* tab turns the files from the microscope into stage coordinates: Leica `.lif` image files supply the images and their stage positions, and the microscope's CSV export links each microsample to its images. The result is a map with every frame and cut point at its position on the stage.

<Shot src="/screens/coordinates-import.webp" alt="Coordinates tab with imported LIF files listed and Import LIF files and Import CSV file buttons." caption="Start the Coordinates tab by importing one or more .lif files." width="1200" height="800" />

Sources are kept per cryosection. Use the *Cryosection* selector at the top of the tab to choose which cryosection you are loading files for, then repeat for the others.

## Import the files

1. Click *Import LIF files* and select one or more `.lif` files. Listing the images in a file reads only its header, so large files open quickly; thumbnails are generated afterwards, with a progress bar.
2. Click *Import CSV file* and select the microscope CSV export for the same cryosection.

Loaded files are listed under *LIF files* and *CSV files* in the left panel. Below them, a *Validation* line appears if the CSV does not fit the plate design, for example when control wells contain samples or non-control wells have none.

Other buttons in this panel:

- *Reuse from* copies the sources of another cryosection, useful when several cryosections share the same files.
- *Detach sources* clears the files and placements of the current cryosection so you can import again.

### What the CSV needs

LMDmapper reads these columns from the CSV (headers are matched loosely, and comma, semicolon or tab delimiters work):

| Column | Use |
| --- | --- |
| `Type` | Only `Ellipse` rows are used; other shapes are ignored. |
| `A (Area)` to `H (Area)` | One column per plate row; the row letter with a value gives the well row. Rows with a zero area are ignored. |
| `Image Name(s)` | The images that show the microsample, matched against the images in the `.lif` files. |
| `X/Y Coordinates` | The pixel position of the microsample in its image. |

## Calculate coordinates

To try this step without your own data, download the microscope CSV for the first cryosection (Liver_A) of the demo session: [demo-coordinates.csv](/examples/demo-coordinates.csv).

Click *Calculate coordinates*. LMDmapper combines the pixel positions in the CSV with the stage position and pixel size of each image in the `.lif` file, and places every microsample on the stage. If no cryosection has both `.lif` and CSV files loaded, it reports `Load LIF and CSV files before calculating coordinates.` instead. After a successful run, a summary of how many wells received coordinates appears under the buttons.

<Shot bare src="/screens/coordinates-csv.webp" alt="Toolbar with Import CSV file and Calculate coordinates buttons." caption="Import the microscope CSV alongside the images, then calculate coordinates." width="320" height="435" />

Pixel size is read from each image in the `.lif` file. Under *Stitching Controls*, *Image opacity* changes how the frames blend, and a fallback *µm per pixel* field appears only for images that declare no pixel size.

## The map

The canvas shows the frames and cut points of the selected cryosection.

<Shot src="/screens/coordinates-map.webp" alt="Canvas map of calculated frame coordinates." caption="The canvas map shows every frame at its stage position." width="1200" height="800" />

- Scroll to zoom and drag with the right mouse button to pan.
- Click a cut point to select it; hold Shift to add to the selection. Dragging an editable cut point moves it and records the new position as a manual override.
- *Frame cut points* and *Frame images* reset the view to fit all visible cut points or all visible images.
- The *Filters* panel on the right shows or hides *Pre-cut (pre_wil)* and *Post-cut (cut_wil)* images, *Cut points*, *Microsample labels* and orphan images (images that no microsample refers to).

<Shot bare src="/screens/coordinates-frames.webp" alt="Canvas map zoomed to the cut points after clicking Frame cut points." caption="Frame cut points and Frame images fit the view to the cut points or the images." width="516" height="667" />

Two warnings can appear above the map: control wells (`X`, `R`, `Z`) that received coordinates, and positive samples that have none.

## Supported formats and limits

- Only 2D, RGB, 8-bit, interleaved images (three channels) can be displayed. Other elements in a `.lif` file are listed but cannot be shown.
- Placing images on the map needs `StageposX` and `StageposY` metadata in the element. Without it you see `No stage positions in this file.`
- The `.lif` parser expects the standard header (`LMSDataContainerHeader`) followed by raw memory blocks.
- Paths are stored in the session file, not the images. If you move the `.lif` files, import them again.

## Next steps

Place the overview image and draw contours in [Overview alignment](/guide/overview-alignment) and [Contours and cut points](/guide/contours-cut-points).
