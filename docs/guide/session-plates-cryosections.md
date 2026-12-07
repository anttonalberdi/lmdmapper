# Session, plates and cryosections

The *Session* tab is where you describe the experiment: which cryosections you cut and which 96-well plate columns each one goes into. Design, Metadata, Collection and Coordinates all build on this setup, so fill it in first.

<Shot src="/screens/session-cryosections.webp" alt="Session tab step 1 with three cryosection rows, each with specimen ID, colour and stage position." caption="Step 1 defines up to four cryosections, each with a specimen ID, colour and stage position." width="1200" height="800" />

Start with *Session ID* (for example `S001`). Then work through the two numbered steps.

## 1. Cryosections

Click `1`, `2`, `3` or `4` to set how many cryosections the session contains. Each one gets a card with:

- *Cryosection / Specimen ID*: the name. It becomes the prefix of every microsample code, so use short, unique names such as `Liver_A`.
- *Color*: the colour used for this cryosection on plate previews and maps. Defaults are distinct; change them if you prefer.
- *Stage Position*: `1` to `4`, the position at which the slide sat on the microscope stage during microdissection.

## 2. Plates

Click *1 plate* or *2 plates*. Each plate card has a *Plate / Batch ID* field (for example `PL001`) and a plate mode toggle. The plate ID is what a collection CSV must use to refer to the plate, see [Collection CSV](/guide/collection-csv).

The *Plate mode* toggle has three options.

### Whole plate

One cryosection covers all twelve columns.

<Shot bare src="/screens/session-plates-whole.webp" alt="Plates step with the Whole plate mode selected and a single cryosection assigned." caption="Whole plate mode assigns one cryosection to every well of a plate." width="394" height="561" />

Click the plate preview to select it, then pick the cryosection from the *Cryosection* list. *Unassigned* leaves the plate empty.

### Split 6+6

Columns 1 to 6 and columns 7 to 12 are assigned separately, so two cryosections can share a plate. Click a half of the preview to select it, then choose its cryosection.

<Shot bare src="/screens/session-plates-split.webp" alt="Plates step in Split 6+6 mode showing two halves with different cryosections." caption="Split 6+6 divides a plate between two cryosections." width="394" height="561" />

### Custom

Custom assigns cryosections column by column. Under *Paint columns*, choose a brush: one button per cryosection, plus *None* to clear columns. Then click a column cell (numbered 1 to 12), or press and drag across several, to paint them with the brush.

<ShotRow>
<Shot bare src="/screens/session-plates-custom-painter.webp" alt="Custom plate mode with column brush buttons and twelve colour-coded column buttons." caption="Custom mode paints each plate column with the cryosection chosen as the brush." width="398" height="187" />
<Shot bare src="/screens/session-plates-custom-nonadjacent.webp" alt="Custom plate columns where columns 11 and 12 are unassigned and the rest use three cryosections." caption="Columns need not be adjacent or complete; unassigned columns stay empty." width="398" height="187" />
</ShotRow>

For example, with three cryosections you can paint cryosection 1 on columns 1 to 3, cryosection 2 on columns 4 to 8 and cryosection 3 on columns 9 and 10, leaving columns 11 and 12 unassigned. A cryosection can also cover non-adjacent columns, such as 1 to 3 and 7 to 8. Wells in unassigned columns get no microsample code.

When you switch from *Whole plate* or *Split 6+6* to *Custom*, the painter starts from the layout you already had. Switching back discards the custom layout and restores the cryosections the plate had before, when LMDmapper still remembers them; otherwise it uses cryosection 1 (and 2, if it exists).

::: warning
LMDmapper has no undo for the painted layout. Note your column layout first if you might want it back, or save the session before switching.
:::

The mode buttons and painter are disabled while the design is locked (*Lock design* in the Design tab) and in read-only multi-session workspaces.

## Microsample numbering

Microsample codes are the cryosection name plus a three-digit counter, for example `Liver_A001`. Counting goes down each column (rows A to H) and moves to the next column, so in Custom mode the numbering continues across all columns of a cryosection, however far apart they are. Control wells swap the last letter of the name for the control letter, so a lysis control on `Liver_A` is `Liver_Z001`.

Each cryosection has two start numbers, *Positive* (for positive samples, `P`) and *Negative* (for the controls `X`, `M`, `Z` and `R`), both `1` by default. They continue automatically when a cryosection appears on a second plate; type a number to override. In Custom mode they sit under the painter, one row per cryosection used; in the other modes they appear when you select a segment, and the plate preview shows them as `P` and `N`.

## Two plates

Each plate has its own ID and its own mode, so one plate can be *Whole plate* while the other is *Custom*.

<Shot src="/screens/session-two-plates.webp" alt="Plates step with two plates, each with its own ID and mode." caption="Two plates can be configured independently." width="1200" height="800" />

## Next steps

Assign sample types to the wells in [Design and sample types](/guide/design-sample-types).
