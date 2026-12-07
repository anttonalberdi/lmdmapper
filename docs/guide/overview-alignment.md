# Overview alignment

The Overview tab places a microscope picture of each cryosection in the same coordinate frame as the stage positions from the Coordinates tab. Once the picture lines up with the cut points, you can draw contours on it and export annotations that match the physical slide. You load a pre-cut and, optionally, a post-cut image, then adjust their scale and offset by hand.

<Shot src="/screens/overview-load-images.webp" alt="Overview tab with pre-cut and post-cut load buttons and a loaded overview image." caption="Load a pre-cut and a post-cut overview image." width="1200" height="800" />

## Load the images

Overview data is stored per cryosection. Pick the cryosection at the top of the left sidebar, then click *Load pre-cut overview* or *Load post-cut overview* and choose an image (`png`, `jpg`, `jpeg`, `tif`, `tiff` or `bmp`). The active layer's button is highlighted.

The tab needs a stage position for the cryosection. If none is set, it shows *Select a stage position in Session to align the overview image*. Set it in the Session tab first.

The image path is saved in the session. The image itself is not: when you reopen a session, LMDmapper reloads it from the recorded path.

## Align the image

Open *Image alignment* in the left sidebar. The cut points from the Coordinates tab are drawn in stage coordinates, so you move the image until it sits under them.

- Drag the image to move it.
- Hold `Alt` and scroll to scale it.
- Type values into *Scale X*, *Scale Y*, *Offset X* and *Offset Y*, or use the `-` and `+` steppers beside them.

<Shot src="/screens/overview-alignment.webp" alt="Overview image aligned to the map with Scale and Offset controls." caption="Adjust Scale and Offset until the overview matches the coordinates." width="1200" height="800" />

<Shot bare src="/screens/overview-alignment-controls.webp" alt="Scale and Offset input fields with example values." caption="Scale and Offset are set numerically." width="302" height="279" />

Alignment is a manual step, and exports inherit whatever accuracy you reach here. Check it on features you can identify in both the image and the cut-point pattern, such as the edges of the tissue.

## Pre and post images

Tick *Link pre/post transforms* when both images share one frame, which is the usual case when they come from the same slide on the same stage. Moving or scaling either layer then moves the other, and loading a second image copies the first layer's transform to it. The box is ticked by default. Untick it to align the layers independently.

Use the *Visibility* checkboxes to show or hide *Cut points*, *Orphan images*, *Cut images*, *Membrane controls*, *Overview pre-cut* and *Overview post-cut*. These only change the display. Hiding a layer does, however, remove it from the crop image you export, which composites the visible layers.

## Reuse an alignment

Cryosections on the same slide often share the same transform. Under *Image alignment*, choose another cryosection next to *Import from* and click the button. LMDmapper copies the offset and scale of both the pre-cut and post-cut layers from that cryosection into the active one. It does not copy the image, so load it first or afterwards. If the session has one cryosection, the list shows *No other cryosections*.

Next, [draw contours and define a crop](/guide/contours-cut-points).
