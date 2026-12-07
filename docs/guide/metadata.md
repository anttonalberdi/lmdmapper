# Metadata

The Metadata tab collects what LMDmapper knows about every well in one table: its plate, cryosection, sample type, microsample code, collection information, coordinates and contour distances. It is the table you export and join to your molecular data.

<Shot src="/screens/metadata-table.webp" alt="Metadata table with search, Columns, Filter and Export CSV controls." caption="The Metadata tab collects all sample information in one table." width="1200" height="800" />

## Microsample codes

Codes are generated, not typed. A code is the cryosection name, then the sample type, then a three-digit number, for example `Liver_A001`.

- Numbering counts up separately for each sample type, within each cryosection on each plate, in plate order down each column.
- Positive samples take the cryosection name unchanged.
- For the controls (positive control `X`, membrane control `M`, lysis control `Z`, reaction control `R`), the code replaces the last letter of the cryosection name with the control letter. `Liver_A` gives `Liver_X001` for a positive control. If the name does not end in a letter, such as `Liver_1`, the letter is appended, giving `Liver_1X001`.
- Wells set to *not used*, wells in an unassigned custom column, and cryosections without a name get no code.

Because the last letter is replaced, end each cryosection name in a letter you can afford to lose, or the control codes of two cryosections that differ only in that letter will look alike.

## Search, filter and columns

*Search* matches text across the table. Its placeholder reads *Search wells, plates...*, and a drop-down set to *All columns* limits the search to one column.

*Filter* opens a list of checkboxes for plates, cryosections and sample types. Untick one to hide those rows.

*Columns* lists every column with a checkbox. Tick to show, untick to hide, and drag a column by its handle to reorder. *Session*, *Number*, *Pixel X* and *Pixel Y* are hidden by default.

<ShotRow>
<Shot bare src="/screens/metadata-filtered.webp" alt="Metadata table narrowed by a search term and a plate filter, with the Filter list open." caption="Search and filter narrow the table to relevant samples." width="1168" height="600" />
<Shot bare src="/screens/metadata-columns.webp" alt="Columns menu with column checkboxes." caption="Choose which columns to show and export." width="1168" height="600" />
</ShotRow>

The headers you see come from the [Keyword Library](/guide/keyword-library), so a renamed keyword changes the column name here and in the export.

## Status

The first column, *Status*, summarises whether a well's coordinates agree with its sample type. Hover over the indicator for its explanation. These are the states the code distinguishes.

| State | Meaning |
| --- | --- |
| OK | Coordinates match expectations: samples and membrane controls have them, X/Z/R controls do not. |
| WARN | A control has collection data, or coordinates were linked by hand, or inferred from LIF image order and not yet confirmed. |
| BAD | Coordinate mismatch: a sample or membrane control has no coordinates, or an X/Z/R control has some. |
| PENDING | Coordinates have not been calculated, or the well is not used. |

In the CSV, inferred and manual links are reported as `INFERRED` and `MANUAL`, ahead of the other states. Click an indicator that has linked data to see link actions. Check anything other than `OK` before you trust a row.

## Export

*Export CSV* opens a dialog where you tick the columns to write and drag them into order. It writes the rows that pass the current search and filter, so clear them first to export everything. Details are on the [Exports](/guide/exports) page.

When you load several sessions at once as a workspace, the table is read-only and the filters apply across all of them.
