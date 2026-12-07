# Contours and cut points

Contours outline regions of the tissue, such as the host tissue or a lesion, on the aligned overview image. LMDmapper measures how far each cut point lies from each contour and writes that distance into the metadata table. Cut points themselves are not drawn here: they come from the Coordinates tab. This page covers contours, cut points and the crop selection.

<Shot src="/screens/overview-contour-drawing.webp" alt="Contour being drawn around a tissue region on the overview image." caption="Click 'New contour', place points around the region, then 'Finish contour'." width="1200" height="800" />

## Where cut points come from

Each cut point is a microsample whose stage position (`Xcoord`, `Ycoord`, in µm) was calculated or imported in the Coordinates tab, see [Opening .lif files and Coordinates](/guide/opening-lif-files). The Overview tab places them using the cryosection's stage position. If the overview image is [aligned](/guide/overview-alignment), the points land on the tissue where they were cut. A microsample without coordinates has no cut point and gets no contour distances.

## Draw a contour

Open the *Contour* panel in the left sidebar.

1. Click *New contour*.
2. Left-click on the image to add nodes.
3. Double-click, or click *Finish contour*, to stop drawing.

While you draw, the button reads *Finish contour*. The first contour is named `Host tissue` and later ones `Contour 2`, `Contour 3` and so on. Rename a contour in the text field of its row, and change a finished contour later with *Edit* (the button then reads *Stop edit*). The `✕` button deletes it.

Each row has two checkboxes:

- *Show* toggles whether the contour is drawn on the overview.
- *Closed* toggles between a closed polygon and an open line.

<Shot bare src="/screens/overview-contour-finished.webp" alt="Two completed contours with cut points on the overview." caption="Finished contours produce cut points for the laser." width="300" height="300" />

::: warning
*Show* is a display setting only. Hidden contours still produce distance columns in the metadata CSV and still appear in the GeoJSON export.
:::

## Contour distances in the metadata

For every contour on a cryosection, LMDmapper adds a column named after the contour, for example `Host tissue (µm)`, to the [Metadata](/guide/metadata) tab. Each value is the shortest distance in micrometres from that cut point to the contour's line. For a closed contour the line includes the closing segment; for an open one it does not. The distance is to the line itself, so a point inside a closed contour gets a positive value, not zero or a negative one.

If two contours on a cryosection have the same name (ignoring case and extra spaces), they share a column and each row gets the smaller of the two distances. Give contours distinct names to keep them apart. See [Interoperability](/reference/interoperability) for how these columns are used downstream.

## Crop selection

The right sidebar, *Selection*, defines a rectangle of the overview to export as a cropped image.

1. Set an *Aspect ratio*: *Free*, `1:1`, `3:4`, `4:3`, `9:16` or `16:9`.
2. Click *Create crop box* and draw the rectangle on the image. The button then reads *Edit crop box*, and *Exit crop edit* while you edit.
3. Under the *Viewer* and *Output* columns, check the width and height in pixels. *Viewer* is the size on screen. *Output* is the size of the exported PNG and defaults to 1000 pixels wide.
4. Click *Compute crop*.

<Shot src="/screens/overview-crop-selection.webp" alt="Crop selection rectangle on the overview with Compute crop button." caption="Select a region and click 'Compute crop' to define a crop." width="1200" height="800" />

*Compute crop* lists the cut points that fall inside the box under *Crop output*, with a count (*Cuts*). *Remove box* deletes the rectangle. The crop is taken from the active layer, so load that image first. To write the files, see [Exports](/guide/exports).
