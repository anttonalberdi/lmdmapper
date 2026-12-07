# Keyword Library

The Keyword Library renames the words LMDmapper uses for its own concepts. If your lab says *Block* instead of *Cryosection*, or wants a different header for the exported microsample column, you change it once and the app labels and exported column headers follow.

<Shot src="/screens/keyword-library.webp" alt="Keyword Library dialog with a list of keywords and values." caption="The Keyword Library defines the vocabulary used in metadata." width="1200" height="800" />

## Open it

Choose *File → Keyword Library*. The library opens as its own view with a *Keyword replacements* card. Keywords are grouped as *Session setup*, *Plate layout*, *Collection*, *Metadata* and *Sample types*, and each shows its default name above an editable field.

## Change a keyword

1. Type the new label in the field of the keyword you want to change.
2. Click *Save locally*.

The sidebar describes the effect: it replaces exported headers and app labels without changing saved session data. Your `.lmd` file keeps the same content, so you can rename keywords and reopen old sessions without losing anything.

## Where it is stored

Labels are stored in the application's own browser profile on the computer you are using. They are not written into session files and are not shared. Two consequences:

- A colleague opening your session sees their own labels, so exported headers can differ between computers.
- Your replacements are not carried to another machine. Re-enter them there.

Scripts that read exported CSVs should read the header row instead of assuming default names.

## Reset

*Reset to original* clears your saved replacements and restores the default names.

The app has no export or import for the library, so keeping two computers consistent is manual.
