# Changelog

All notable changes to this project are documented in this file.

## [Unreleased]

- Added a `Custom` plate assignment mode in project settings, under plate configuration. Each plate can now be set to `Whole plate`, `Split 6+6`, or `Custom`. In `Custom`, each of the 12 plate columns is painted with a cryosection or left unassigned, for example cryosection 1 in columns 1-3, cryosection 2 in columns 4-8, and cryosection 3 in columns 9-10.
- A cryosection can cover non-adjacent columns (for example columns 1-3 and 7-8). Unassigned columns get no cryosection or microsample code, and microsample numbering is per cryosection and continues across all of its columns.
- Custom plates are saved with the project and restored on load. Existing projects open unchanged, and projects using whole-plate or 6+6 layouts are saved exactly as before. Projects saved with a Custom layout and opened in an older LMDmapper version lose the custom column mapping.

## [1.5.0] - 2026-08-25

- Contours and cut points can now be exported as GeoJSON from the Overview view. Closed contours become `Polygon` features, open ones stay `LineString`, and cut points become `Point` features named by microsample code. Geometry is written in the pixel frame of the aligned overview image with QuPath annotation properties (`objectType`, `name`, `classification` with packed ARGB colour), so the file imports directly onto that image in QuPath, ImageJ, or napari. Each feature also carries the same geometry in stage micrometres plus the microsample, well, plate, and sample-type identifiers needed to join back to the metadata CSV.
- Added an `Export crop reference` action that writes a JSON sidecar next to the crop PNG, recording the crop bounds in stage micrometres, the output pixel size, the micrometres-per-pixel scale, and the alignment of each overview layer. This makes the exported crop a spatially referenced image rather than an unscaled PNG.
- Overview crop CSV export now includes `Xcoord` / `Ycoord` stage-coordinate columns alongside the crop-relative `Pixel X` / `Pixel Y` values, and control rows without crop coordinates still carry their stage coordinates when they have them.
- Fixed crop CSV pixel coordinates being offset from the exported crop image whenever the selection rectangle extended past the edge of the overview image. Pixel positions are now derived from the same stage-space rectangle the PNG canvas is drawn into, and rounded identically, so the two files overlay exactly.
- Added `docs/interoperability.md` documenting the three coordinate spaces used by LMDmapper exports and how to consume them in QuPath, ImageJ/Fiji, napari, Scanpy/AnnData, and Seurat.

## [1.4.6] - 2026-08-24

- Added a performance benchmark (`npm run benchmark`) that measures `.lif` listing, thumbnail and full-image loading, and session save/load on synthetic sessions of increasing size, with results and known limits documented in `docs/benchmark.md` and summarised in the README. The toy `.lif` generator now accepts `--elements`, `--width`, `--height`, and `--out` so larger test files can be produced.
- Post-cut images renamed to `cut_wil` by the updated microscope software are recognised again. Image classification and CSV `Image Name(s)` parsing accept both `cut_wil` and the earlier `cut_wol` spelling, so sessions recorded before and after the rename both resolve. Previously every `cut_wil` image was dropped from the Coordinates map and no pre-cut/post-cut pair could be formed.
- Fixed a CSV row listing only a post-cut image being filed as a pre-cut image under the new naming.
- Image pixel size is now read from each image's `DimensionDescription` `Length` and `Unit` in the `.lif` file instead of a hardcoded 0.326137 µm/px, so cut coordinates follow the acquisition settings of the loaded data. Metre, millimetre, centimetre, micrometre (both the micro sign and Greek mu), nanometre, picometre, and inch units are converted; an unrecognised unit falls back rather than being scaled wrongly. Per-axis values are used independently, so anisotropic pixels are handled correctly.
- Sessions mixing magnifications now render correctly. Each image is drawn at the physical size declared in the file, so low-magnification inspection overviews no longer appear at a fraction of their true footprint alongside high-magnification pre-cut and post-cut images, and the map zoom limit follows the finest image on screen instead of a single project-wide value.
- The Stitching Controls µm-per-pixel field now reports the pixel sizes detected in the loaded files, with an image count per distinct value. The manual input is shown only when an image declares no pixel size, and acts as a fallback for those images alone.
- Element metadata lookups no longer descend into nested elements, so a container element no longer reports the summed channel count of all its children.

## [1.4.5] - 2026-06-24

- Collection tab area values now accept whole numbers up to 8 digits (µm²) instead of a fixed 4 digits, so large cut areas such as 5000 and 5000000 are no longer indistinguishable; a column becomes active once any area value is entered, and consecutive columns still cannot share the same value.
- Metadata CSV export now works in merged multi-session workspaces: the previously disabled button exports every session's rows to a single CSV with a leading `Session` column, honoring the active column selection and filters.
- Design and Collection plate tables now show a horizontal scrollbar when their content is wider than the available panel, including in merged-session workspaces, so wide plates can be scrolled into view.
- Expanded release packaging to macOS x64/arm64, Windows x64/arm64/ia32, and Linux x64/arm64 AppImage, DEB, RPM, and tar.gz artifacts, with GitHub release automation and checksums for all produced builds.

## [1.4.4] - 2026-05-14

- Overview crop CSV export now prompts before adding X/R/Z controls that have no coordinates, so users can include them as blank-coordinate rows or omit them.

## [1.4.3] - 2026-05-13

- Overview crop output now includes an `Export CSV` action with plate, well, microsample, and crop-relative `Pixel X` / `Pixel Y` values.
- Overview crop CSV export now prompts when samples fall outside the crop box, letting users remove those rows or include them with blank pixel coordinates.
- Overview crop image export now renders the visible pre/post overview layers and scales the saved crop to the configured output size.

## [1.4.1] - 2026-05-12

- Start sessions with an empty local user directory instead of bundled user names, and let users add or remove locally stored names from the start-session dialog.
- Add a Keyword Library view, accessible from the File menu, for saving local replacements for session, cryosection, specimen, plate, well, metadata, collection, and sample-type wording.
- Apply Keyword Library labels across the setup, Design, Metadata, Collection, Coordinates, and Overview views, including CSV export headers and collection CSV import prompts.
- Collection CSV import now accepts customized Keyword Library headers while still supporting the legacy `LMBatch`, `PlatePosition`, `Size`, and `Notes Collection` aliases.

## [1.4.0] - 2026-04-29

- Multi-session loading now detects all cryosection names shared across all selected sessions, instead of only reporting overlaps against the first loaded session.
- Multi-session loading now lets the user sort the selected sessions and assign a color to each one before opening the workspace, and the chosen order/colors are persisted in `.mlmd` workspaces.
- Multi-session workspaces can now be saved and reopened as independent `.mlmd` files instead of overwriting one of the underlying `.lmd` sessions.
- Design, Collection, and Metadata now switch to workspace mode and render each loaded session as its own collapsible read-only block in workspace order, instead of showing only the first session.

## [1.3.1] - 2026-04-23

- Retarget the next development cycle to `1.3.1` for the multi-session workspace work, instead of continuing under the `1.2.x` line.
- Add a new `Load Multiple Sessions...` file-menu action and preload/main-process support for selecting multiple saved `.lmd` sessions at once.
- Start the multi-session workspace implementation with a review modal, a primary editable base session, and additional read-only overlay sessions loaded from saved session data.
- Coordinates and Overview can now merge cut points from matching cryosection names across loaded sessions, draw per-session color rings, and toggle session visibility from a workspace-session legend.
- Removing an image link from Metadata now preserves the stored CSV pixel coordinates for that well, so orphan reassignment still opens with the correct predicted cut location instead of falling back to `0 / 0`.
- The Metadata `Microsample` column is now click-to-edit for automatically generated codes, so users can override a code inline while keeping the cell read-only until activated.
- Design, Collection, and Metadata now support a manual `Positive control (X)` sample type with pink styling, control-style cryosection suffixing, negative-series numbering, and no-coordinate control validation behavior aligned with the existing negative controls.
- Overview contours are now stored relative to the aligned overview image, so they move and scale with the image instead of staying locked to cut-point stage coordinates, while contour distance calculations continue to use the resolved stage positions.
- CSV-to-plate interpretation now respects `Not used (N)` wells and fully disabled columns, skipping them when consuming source columns and leaving disabled wells empty instead of shifting later CSV assignments into the wrong plate positions.

## [1.2.5] - 2026-04-16

- Overview contour editing now allows dragging existing contour anchors to new positions and deleting the selected anchor with the `Delete` key.
- Overview contour editing now highlights draggable anchors on hover and shows a translucent anchor preview when hovering a contour segment before inserting a new anchor.
- Coordinate warning banners in Metadata and Coordinates now derive from the current resolved metadata rows, so they clear correctly after image/sample links are corrected.
- Overview crop image export now uses the overview layer visibility shown in the viewer, instead of always exporting the post-cut image.

## [1.2.4] - 2026-04-11

- Coordinates now includes `Frame cut points` and `Frame images` actions that reset the viewer zoom and axes to encompass the currently visualized cut points or images.
- CSV rows that contain only a single linked image are now treated as unresolved image assignments instead of resolved coordinates, while keeping their stored pixel coordinates available in the orphan-assignment workflow.
- Closing LMDmapper no longer auto-saves the current session file; session data is only written when the user explicitly saves.
- `Assign orphan image` now shows only orphan images inside the expected image-number range by default, with a top-right button to reveal the full collector image set when needed.
- The default orphan-image range is now bounded by the previous and next resolved source columns, not by nearby rows, so re-cuts within the same column do not hide valid candidate images.

## [1.2.3] - 2026-04-10

- Persist shared CSV source-group identities in saved sessions so reused cryosections continue to consume source columns `1–6`, then `7–12`, even after reopening a session and rebinding one cryosection to a different local file path.
- Ignore suspicious CSV rows (non-`Ellipse` or zero-area) when reconstructing source columns, and warn when such rows are present or when the resolved source-column count does not match the current session layout.
- Set the default `µm per pixel` value to `0.326137` so new sessions match the voxel size of `pre_wil` / `cut_wol` coordinate images more closely.
- Rename user-facing `Project` wording to `Session` across the app, including setup labels, file dialogs, status messages, and menu actions.
- Update Coordinates hover feedback so cut-point tooltips show microsample, plate, well, and coordinates, while the normal hover cursor shows live `X/Y` stage coordinates and the hand cursor is reserved for right-click panning.
- Update Overview hover feedback so cut-point tooltips match the Coordinates layout and the hand cursor only appears when hovering the draggable overview image.

## [1.2.2] - 2026-03-24

- Shared CSV reuse across cryosections now consumes source columns in group order, so when two cryosections point to the same CSV/LIF set the later one uses the next source block (`1–6`, then `7–12`) instead of reloading the first half again; older shared-source projects now also attempt to repair those mappings on load and warn if the original CSV files cannot be reopened.
- Coordinates now includes a `Detach sources` action per cryosection, clearing imported LIF/CSV files, parsed mappings, and cached coordinates so a shared-source cryosection can be reimported or rebuilt cleanly.
- CSV plate building now resolves the source CSV columns first and only then maps them onto cryosection targets, fixing shared-source cases where the second cryosection was still replaying the first six source columns.

## [1.2.1] - 2026-03-24

- Double-clicking or opening a saved `.lmd` file from the OS now launches LMDmapper directly into that project instead of opening the app and requiring a second manual load.
- Overview image-alignment value fields now keep the typed draft intact and only apply the new scale/offset when the user presses `Enter` or leaves the field.
- Overview image alignment now includes an `Import from` control that can copy scale/offset values from another cryosection in the same session, with the button shown before the dropdown.
- Right-clicking a stationary point in Coordinates now opens a manual-coordinate modal with prefilled stage coordinates and a metadata-row selector, creating a new cut point and marking the Images column as `Manual coordinate` when assigned.
- Coordinates and Overview now show a default coordinate grid before LIF/CSV files are loaded, spanning roughly `10,000–50,000` on the vertical axis and auto-fitting the horizontal axis from `0` to preserve the viewer aspect ratio.
- Manual coordinate assignment now writes `Manual coordinate` into the Metadata `Images` column and keeps the row in warning state until the user confirms it.
- The manual-coordinate popup now includes a `Size` field with a default value of `5000`.
- Manual coordinate rows now transfer their `Size` value into Metadata reliably, keep the `Manual coordinate` label visible in `Images`, and expose the warning-status actions for validation or unlinking.
- Right-clicking in Coordinates now keeps the viewer fixed while opening the manual-coordinate popup and uses the original click position, instead of drifting the view before assignment.
- The Metadata status popup now uses manual-coordinate-specific wording with no image references, and removing a manual coordinate also clears its stored `Size`.
- Coordinates now includes a `Reuse from` action that can copy the already loaded LIF and CSV sources from another cryosection in the session instead of importing the same files again.
- The Coordinates `Reuse from` controls now sit on their own row below the import buttons and use the same custom dark cryosection dropdown styling as the rest of the app.
- CSV routing for cryosections split across multiple plate segments is now explicit: repeated assignments consume source columns sequentially (`1–6`, then `7–12`) instead of ambiguously reusing the first half, and the app now warns if a cryosection is assigned beyond the available 12 CSV columns.

## [1.1.5] - 2026-03-19

- Saved `.lmd` files now record the app version dynamically from the build metadata instead of relying on a hardcoded renderer version string.
- Collection `Y` values now use the corrected mapping (`X` → `y0`, `1 tick` → `y1`, `2 ticks` → `y2`, `3 ticks` → `y3`) for projects from `1.0.4` onward, and older `.lmd` files now prompt whether to correct the legacy offset or keep it as-is when loaded.
- Collection CSV import now also accepts `LMBatch`, `PlatePosition`, `Size`, and `Notes Collection` as header synonyms for `Plate`, `Well`, `Area`, and `Collection`.
- Project setup is now a flexible form-driven workflow that supports 1–4 cryosections, 1–2 plates, whole-plate or split-half assignment, per-segment positive/negative numbering, and cryosection stage positions without relying on the old fixed project-type presets.
- Plate previews in Project now start neutral until assigned, the same cryosection can be mapped to multiple plate segments when needed, and downstream Design / Collection / Metadata / Coordinates views now follow the new plate-segment mapping model.
- When a whole plate or half-plate is selected in Project, its cryosection and numbering controls now appear directly over the plate preview instead of below it.
- The Project plate-assignment overlay now stacks `Cryosection`, `Positive`, and `Negative` on three separate rows for clearer editing.
- The Project plate-assignment overlay is now sized and centered to the selected segment: centered over the full plate for whole-plate mode and centered within each half when the plate is split.
- The main Project setup card now grows with its content instead of clipping or keeping a fixed stretched height.
- Project cryosections now have editable colors, plate previews use those colors, and each selected plate segment now shows a centered summary badge with the cryosection name plus `Positive` / `Negative` start values that expands into the editor when clicked.
- The blue active highlight on Project plate segments now follows the rounded outer plate corners correctly.
- Positive numbering now defaults to session-wide sequential numbering per cryosection across assigned plate segments, while still remaining editable per segment when the user wants to override it.
- Negative numbering now follows the same auto-sequential default per cryosection across assigned plate segments, while still allowing per-segment manual overrides.
- Coordinates now uses a cryosection dropdown selector instead of relying on the old tab strip, so any configured cryosection can be selected directly.
- The Coordinates cryosection selector now uses the app’s dark control styling instead of the browser default select appearance.
- Overview now uses the same styled cryosection dropdown selector as Coordinates, so cryosections can be switched consistently in both views.
- The cryosection dropdown popup in Coordinates and Overview now uses a black menu with the current selection highlighted in blue.
- In Overview, the image-alignment values between the `-` and `+` buttons are now directly editable numeric fields instead of read-only text.
- The Overview alignment number fields now hide the native up/down spinner arrows because the `-` and `+` controls already provide stepping.

## [1.0.4] - 2026-03-13

- Add change notes for this release as they are implemented.
- Keep entries concise and user-facing.
- Added a fallback CSV→LIF coordinate inference path for rows with missing `Image Name(s)`, using LIF collector-holder positions plus image sequence order to recover `pre_wil` / `cut_wol` links when possible.
- Inferred coordinate links now show as warnings in Metadata until confirmed, remain internally tagged as inferred, and can be filtered in Coordinates with an `Inferred only` view filter.
- Refined CSV gap inference so missing image rows are filled only inside the bounded LMDPic-number range between the previous and next known CSV image anchors, with monotonic increasing assignment through each gap.
- Overview can now display unassigned `pre_wil` / `cut_wol` images as `Orphan images` and filter them independently for troubleshooting.
- `Orphan images` is now an unchecked-by-default filter in Coordinates and an unchecked-by-default visibility toggle in Overview.
- Hovering an orphan image in Coordinates now shows its LIF image name for troubleshooting.
- Hovering an orphan image in Coordinates now also shows its collector-holder position from the LIF metadata.
- Hovering an orphan image in Coordinates now outlines that image in orange and shows cursor-local image pixel coordinates in the tooltip.
- Secondary CSV↔LIF inference and coordinate resolution now work when only one of the paired images (`pre_wil` or `cut_wol`) is available.
- Repeated same-area CSV rows now merge instead of letting later blank rows erase earlier image links and coordinates for the same plate position.
- Coordinates right sidebar now uses collapsible `FILTERS`, `SELECTION`, and `ORPHAN IMAGES` boxes, and orphan images can be toggled individually or in bulk from their own list.
- In Coordinates, orphan images now remain visible from their own filter even if `Pre-cut` and `Post-cut` are both turned off.
- Clicking an orphan image in Coordinates can now open a manual assignment popup that lists plate positions still missing sampling points and writes a new cut point directly into Metadata when selected.
- Manual orphan-image assignment choices are now filtered by the orphan image collector row, so a collector `F` image only offers wells on row `F`.
- Clicking the Metadata status icon can now open a popup to remove the current sample↔image link, clearing pixel coordinates so the detached images become orphan images again and can be reassigned.
- Metadata now includes hidden `Pixel X` and `Pixel Y` columns that can be enabled from the column picker.
- Microsamples created manually from orphan-image assignment now remain in warning status until confirmed, instead of switching directly to `OK`.
- Manual orphan-image assignment now prefers the original CSV `X/Y Coordinates` stored for that plate/well and only falls back to the click location if the CSV well has no pixel coordinates.
- `Cmd+Z` / `Ctrl+Z` in Coordinates now undoes the last manual orphan-point creation without affecting the existing Overview undo shortcut.
- In Coordinates, the `Pre-cut` and `Post-cut` filters now also limit which orphan images appear in the map and in the orphan-image list.
- The `ORPHAN IMAGES` box in Coordinates now supports filtering orphan images by collector row `A`–`H`.
- The `Assign orphan image` popup now shows the microsample list above the previews, reveals pre-cut and post-cut preview cards only after a target is selected, uses click-to-select blue cards, scales the cut marker from original pixel coordinates onto the resized preview, and shows image stage coordinates below each preview.
- Selected cut points in Coordinates now draw with a pink outline ring to make selection easier to see.
- In Coordinates, overlapping images now draw in LMDPic order so the highest-numbered image is shown on top by default.
- Coordinates now has dedicated `Orphan (pre-cut)` and `Orphan (post-cut)` filters, so orphan image visibility is controlled independently from the regular `Pre-cut` / `Post-cut` image filters.
- Coordinates no longer shows the `Inferred only` or master `Orphan images` filters, and coordinate calculation no longer runs the automatic secondary CSV↔LIF fallback inference; missing links are now left for manual orphan assignment.
- In Metadata, wells with error status are now clickable and jump into Coordinates focused on orphan images for that collector row, with the selection panel collapsed, the orphan panel expanded, and the orphan list centered near the closest relevant image sequence.
- In manual orphan assignment, the predicted cut marker now renders immediately on the preview images, and when pre-cut and post-cut stage coordinates differ the popup enforces choosing only one of them.
- Clicking an incorrect well in Metadata now opens the `Assign orphan image` modal directly with that plate/well preselected and all matching orphan images for the collector shown in a sorted preview grid of up to four images per row.
- The manual orphan-assignment preview grid now scrolls within the modal when many images are available, and the predicted cut circle scales down with the smaller preview tiles.
- Reduced the orphan-assignment preview marker size so the predicted cut circle now scales visibly with smaller preview tiles.
- Coordinates auto-fit now uses full image extents and caps the automatic fit scale at native image size, preventing a single visible image from exploding in zoom and trapping the view.
- Metadata now includes a hidden `Number` column with the numeric microsample suffix used to build each microsample code.
- The hidden metadata `Number` column now uses the last three characters of the microsample code, avoiding accidental capture of digits from the cryosection/specimen ID.
- The Coordinates selection table now includes `Pre image` and `Post image` columns, and cut-point filtering also matches those image names.
- Collection now supports importing a CSV with `Plate`, `Well`, `Area`, and `Collection` columns directly from the sidebar to populate collection counts and column areas.
- Metadata `Columns` now supports drag-and-drop reordering for the visible table layout, and `Export CSV` now opens a popup where export columns can be selected and reordered before saving.

## [1.0.3] - 2026-03-11

- Replaced the top-level `Batch ID` field with `Session ID`.
- Added project-level `Plate / Batch ID` fields that adapt to the number of plates required by the selected project type.
- Design and Collection now show plate headers in the format `PLATE n - {Plate / Batch ID}`.
- Control microsample codes now replace the final cryosection/specimen suffix with `M`, `Z`, or `R` instead of reusing the positive-sample suffix.
- The Metadata `Cryosection` column now also rewrites the final cryosection/specimen suffix for `M`, `Z`, and `R` controls, while `P` samples keep the original name.
- Added a `Collection method` selector in the Collection sidebar and exposed it as a metadata column that can be shown or hidden from the column picker.
- The Metadata `Collection Method` value now defaults to `Lid8_Covaris_500639` immediately and updates from the Collection sidebar selection.
- Project cryosection setup now has separate `Start positive` and `Start negative` fields, and control codes use the negative start while positive samples keep the positive start.
- The second cryosection `Positive` and `Negative` starts now default to `AUTO`, derive from the first cryosection counts, and only become manually editable after a confirmation popup.
- The Cryosection 2 `AUTO` override confirmation now uses an in-app LMDmapper modal instead of the system confirm dialog.
- Restored the native Windows `File` / `Edit` / `View` / `Window` menus while keeping the Windows chrome in dark mode.
- Corrected the Collection reminder message text to say `collected shapes`.
- Switched editable fields and user-facing tables to `IBM Plex Sans` for clearer `l` / `I` differentiation while keeping the rest of the UI styling unchanged.

## [1.0.2] - 2026-02-27

- Updated Windows desktop chrome to dark styling (top native bar/menu area no longer uses default light theme).
- In Collection, valid 4-digit Area entry now shows a high-visibility reminder overlay for 4 seconds.
- Updated Project labels to `Cryosection / Specimen ID` (including numbered variants for multi-cryosection projects).

## [1.0.1] - 2026-02-26

- In `One plate one cryosection` mode, Design and Collection now show a single plate header across all 12 columns and remove the 6/7 half-plate divider.
- Added drag-area selection for wells in Design (with additive selection using `Shift`).
- Added `Not used (N)` sample type and excluded those wells from downstream coordinate/cut-point calculations.
- In Collection, Area inputs are disabled when an entire column is `Not used`.
- Added/standardized disabled-column warning messaging in Collection:
  clicking a locked column with missing area shows a warning below the plate table (same area as the duplicate-area warning), including clicks in the center of cells.
- Added new project type `One plate two cryosections`:
  uses a single plate split into left/right halves, with one cryosection assigned to each half.
- macOS `About LMDmapper` now shows app version and build date (instead of Electron info).
- Standardized release artifact names to `lmdmapper_<version>_<arch>_<os>.<ext>`.

## [1.0.0] - 2026-02-25

- Initial stable 1.0.0 release for LMDmapper.
- Added full multi-tab workflow (Project, Design, Metadata, Collection, Coordinates, Overview).
- Added macOS arm64 and Windows x64 installer packaging with app icons.
