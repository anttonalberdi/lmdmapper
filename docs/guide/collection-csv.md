# Collection CSV

The *Collection* tab records what was collected from each well. You can enter values by hand, but when the collection is already tabulated (for example from a spreadsheet kept at the microscope) you can import it from a CSV file instead.

<Shot src="/screens/collection-import-button.webp" alt="Empty Collection tab with an Import collection CSV button." caption="Collection data is loaded from a CSV file." width="1200" height="800" />

Set up the session and plates first: the CSV is matched to the plates by their IDs, and rows that do not match a plate are skipped.

## File format

The first line is a header. The file needs four columns, in any order, and extra columns are ignored.

| Column | Also accepted | Content |
| --- | --- | --- |
| *Plate* | `LMBatch` | The plate. Must match the *Plate / Batch ID* in the Session tab (for example `PL001`). `Plate 1`, or just `1`, also works. |
| *Well* | `PlatePosition` | The well, as `A1` to `H12` or `1A` to `12H`. Case does not matter. |
| *Area* | `Size` | The area code of the well's column. Digits only, up to 8. |
| *Collection* | `Notes Collection` | The collection value, such as `c3y2`. Leave empty for no collection. |

Headers are matched without regard to case, spaces or punctuation. The first line decides the delimiter: a tab if it contains one, otherwise a semicolon if it contains one, otherwise a comma. If you renamed these labels in the [Keyword Library](/guide/keyword-library), the renamed labels are accepted too. A plate column can be left empty when the session has a single plate.

An example with two plates:

```csv
Plate,Well,Area,Collection
PL001,A1,101,c2y1
PL001,B1,101,c1y1
PL001,A2,102,c3y2
PL002,1A,201,c2y2
PL002,1B,201,
```

You can download a complete example, generated from the demo session used in this guide: [demo-collection.csv](/examples/demo-collection.csv).

## Import

Open the *Collection* tab and click *Import collection CSV* under *Import*. The same list of required columns appears under the button as a reminder. Pick the file.

<Shot src="/screens/collection-imported.webp" alt="Collection table populated from CSV with an Area row." caption="After import the collection table lists each sample, including its Area." width="1200" height="800" />

LMDmapper fills in the collection values and the *Area* row of each plate. Importing again overwrites the collection values of the wells in the file and leaves other wells as they are.

Area is stored once per plate column. If two rows give different areas for the same column, the first one is kept and the conflict is reported. The same applies if a column already has a different area, so clear the *Area* cell first to replace it. Non-digit characters in an area value are dropped.

## Messages

Problems in a single row do not stop the import: the other rows still load. A banner shows the first problem and how many more there are, for example `Unknown plate "PL003". (+4 more)`. The messages are:

| Message | Cause |
| --- | --- |
| `Collection CSV must contain Plate/LMBatch, Well/PlatePosition, Area/Size and Collection/Notes Collection columns.` | A required column is missing. Nothing is imported. |
| `Unknown plate "..."` | The plate value does not match any plate in the session. |
| `Unknown well "..."` | The well is not `A1` to `H12` or `1A` to `12H`. |
| `Invalid Collection value "..." for <plate> <well>.` | The value is not empty and not of the form `c<number>y<number>`. |
| `Invalid Area value "..." for <plate> <well>.` | The area has no digits. |
| `Conflicting area values for <plate> column <n>.` | Two rows disagree on the area of one column. |

::: tip
A plate ID that does not match is the most common problem. Check the *Plate / Batch ID* fields in the Session tab, or use `Plate 1` and `Plate 2`.
:::

Collection is read-only in a multi-session workspace, so import into a single loaded session.

## Next steps

Continue with [Opening .lif files and Coordinates](/guide/opening-lif-files).
