# Design and sample types

The *Design* tab is where you decide what goes into each well of the plates you defined in the *Session* tab: a positive sample, one of several controls, or nothing. The result drives microsample codes, the Metadata table and the coordinate checks.

<Shot src="/screens/design-sample-types.webp" alt="Design tab showing sample type buttons and a plate map with typed wells." caption="Sample types are assigned to wells in the Design tab." width="1200" height="800" />

Each plate appears as a card with its columns headed by the cryosection assigned to them. Every well starts as a positive sample (`P`).

## Sample types

The left panel lists the sample types:

| Button | Code | Meaning |
| --- | --- | --- |
| *Positive sample (P)* | `P` | A tissue microsample. The default. |
| *Positive control (X)* | `X` | Positive control. |
| *Membrane control (M)* | `M` | Membrane control. |
| *Lysis control (Z)* | `Z` | Lysis control. |
| *Reaction control (R)* | `R` | Reaction control. |
| *Not used (N)* | `N` | Well left unused. It gets no microsample code. |

Button names can be changed in the [Keyword Library](/guide/keyword-library); the codes stay the same.

To assign a type, select wells by clicking them or by dragging across several, then click a type button. Wells with a type applied are coloured by type, and each plate header shows a count per type.

`X`, `Z` and `R` are no-coordinate controls: they are not expected to carry stage coordinates. If one does, the Coordinates tab shows a warning.

## Random assignment

*Random assignment* places controls at random positions so you do not have to click each one. Click the gear next to it to set the parameters:

- *Number of M*, *Number of Z* and *Number of R*: how many of each to place (default 2 each, up to 48).
- *Max controls per column*: the most controls any column can hold (default 1, range 1 to 8). This applies to R, Z and M together.
- *Sustainability mode* (on by default): forces all R controls onto the same row across the whole plate.

<Shot bare src="/screens/design-random-assignment.webp" alt="Plate map after random assignment, with the Random assignment button in the left panel." caption="Random assignment distributes sample types across wells." width="1168" height="435" />

The counts apply to each group of columns separately: each cryosection on a plate (or each half in Split 6+6) gets its own set, and any unassigned columns are treated as one more group.

::: warning
Random assignment rebuilds every visible plate from scratch. All wells are reset to `P` first, so any `X`, `N` or hand-placed controls you set earlier are lost. Assign `X` and `N` wells after you use it. It does not need a selection, and each click gives a new random layout.
:::

## Lock the design

*Lock design* freezes the sample types, the plate mode buttons in the Session tab and the random assignment, so you cannot change the layout by accident. Click *Unlock design* to edit again. In a multi-session workspace the Design tab is read-only.

## Export the plate configuration

Each plate card header has an *Export CSV* button (tooltip: *Export plate configuration as CSV*). It writes one file per plate, named after the plate with `_configuration.csv` appended.

<Shot bare src="/screens/design-export-plate.webp" alt="Export CSV button in a plate card header, next to the sample type counts." caption="Export the plate configuration as CSV for downstream use." width="383" height="58" />

The file starts with a few lines giving the plate, the cryosection of each column (or of the left and right halves) and the plate notes. After a blank line comes a table with one row per well, listed column by column:

| Column | Content |
| --- | --- |
| *Well* | Position with the column first, for example `1A`. |
| *Row* | `A` to `H`. |
| *Column* | `1` to `12`. |
| *Sample type* | `P`, `X`, `M`, `Z`, `R` or `N`. |
| *Cryosection* | Name of the cryosection of that column; empty if unassigned. |
| *Microsample* | The microsample code; empty for `N` wells and unassigned columns. |

Heading names follow your Keyword Library. The *Notes* field below each plate is saved with the session and included in this export.

## Next steps

Load what was collected from each well in [Collection CSV](/guide/collection-csv), or see all exports in [Exports](/guide/exports).
