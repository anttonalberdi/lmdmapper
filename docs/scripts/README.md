# Documentation screenshots

`capture.sh` drives the real LMDmapper (production build) with Playwright's Electron support and writes the images used by the docs to `docs/public/screens/`.

```bash
bash docs/scripts/capture.sh                       # every shot that has steps
bash docs/scripts/capture.sh --only id1,id2        # selected shots
bash docs/scripts/capture.sh --list                # ids and whether they have steps
node docs/scripts/check-shots.mjs                  # check that every <Shot> image exists
```

## How it works

1. `capture.sh` refuses to run if an LMDmapper or this project's Electron is already running, installs `docs/scripts` dependencies if missing, creates a temp directory with a neutral fake home (`<tmp>/example`), runs `make-demo-data.js --out <tmp>/example/LMD/demo` (so every absolute path inside `demo.lmd` is neutral), runs `npm run build:renderer && npm run build:main`, runs `capture.mjs`, and deletes the temp directory.
2. `capture.mjs` reads `shots.json`. For each shot it launches Electron with `HOME` set to the fake home and a fresh `--user-data-dir` (no saved users, no recent files), shows the Start session modal, runs the shot's `steps`, then captures the page content only (never the desktop) through the DevTools protocol at a 1200x800 viewport and device scale factor 2 (2400x1600 px for full shots), and encodes PNG to WebP (sharp, `nearLossless`, quality 60).
3. The app is always closed in a `finally` block (SIGKILL after 8 s, because the app asks to confirm closing unsaved sessions). On failure the step and a debug PNG path (`$TMPDIR/lmd-shot-fail-<id>.png`) are printed and the run exits non-zero; other shots still run.

Theme: LMDmapper has a single, forced dark theme (`nativeTheme.themeSource = 'dark'`, `color-scheme: dark`). Every shot therefore has `"themes": ["dark"]` and produces only `<id>.webp`. `check-shots.mjs` requires `<id>-light.webp` only for shots whose `themes` includes `"light"`.

## Shot format

```json
{ "id": "...", "page": "...", "kind": "full|detail", "launch": "blank|argv", "steps": [ ... ], "crop": ".css-selector or {x,y,width,height}", "pad": 12, "themes": ["dark"] }
```

Crop forms: a CSS selector, a rect `{x,y,width,height}`, or `{"union": [selectors]}` (bounding box of several elements). `capture.mjs` also accepts `--manifest <file>` and the `LMD_DEST` env var (output dir) for experiments.

Demo files: `demo.lmd` (everything loaded, 3 cryosections, plate 1 Custom, plate 2 Split), `demo-setup.lmd` (same project, nothing imported; the shots that perform the imports use it), `demo.lif`, `demo-coordinates.csv` (Liver_A) plus `-B`/`-C`, `demo-collection.csv`, `overview-pre.png`/`overview-post.png` (portrait whole-slide pictures; they need Offset X 650, Offset Y -420 to line up with the cut points).

`full` captures the whole 1200x800 window. `detail` clips to `crop` (CSS selector, with `pad` CSS px around it, default 12, or an explicit rect in CSS px) and requires it. `launch: "argv"` passes `demo.lmd` on the command line; this did NOT load the project in testing, so use the `ipc` load below instead.

## Step verbs

Targets (for `click`, `dblclick`, `fill`, `hover`, `scrollTo`) are chosen by one of: `name` (accessible role name, `role` defaults to `button`, `exact` defaults to true), `label` (aria-label), `placeholder`, `text`, or `selector` (CSS); optionally `within` (CSS scope) and `nth` (default first).

| verb | fields | does |
| --- | --- | --- |
| `click`, `dblclick`, `hover`, `scrollTo` | target | the action on the target |
| `fill` | target, `value` | fills a text input (`{demo}` in values expands to the demo directory) |
| `press` | `key` | keyboard key, e.g. `Escape` |
| `tab` | `name` | clicks a top tab (`Session`, `Design`, `Metadata`, `Collection`, `Coordinates`, `Overview`) |
| `wait` | `text` or `selector`, optional `gone`, `timeout`; or `ms` | waits for an element (preferred over `ms`) |
| `ipc` | `channel`, `args` | sends a menu event to the window, e.g. `lif:requestLoad` (args `["{demo}/demo.lmd"]`), `lif:requestKeywordLibrary`, `lif:requestLoadMultiple`, `lif:requestSave`, `lif:requestNewProject` |
| `stubOpen` | `paths` | the next open dialogs return these paths (`{demo}/demo.lif`) |
| `stubSave` | `path` | save dialogs return this path |
| `drag` | `canvas` (`overview`) or `selector`, `index`, `from`, `to` | mouse drag on a canvas, `from`/`to` as `[fx, fy]` fractions of its box |
| `clickCanvas` | canvas as above, `at: [fx, fy]` | click at a fraction of the canvas |
| `dragWells` | `selector`, `from`, `to` (element indexes) | drag across elements, e.g. plate wells `.plate-cell` (row-major: A1..A12 = 0..11) |
| `macro` | `name` | expands a named step list from the `macros` object in `shots.json` (`start`, `loadDemo`, `loadSetup`, `calcAll`, ...) |
| `wheel` | `canvas`/`selector`, `at: [fx, fy]`, `dy`, `times` | mouse wheel (zoom) over a canvas point |
| `align` | target, `offset` | scrolls the target to the top of its scroll container, minus `offset` px |
| `dump`, `text`, `snap` | optional `selector` / `name` | authoring aids: print visible controls or text, save a debug PNG to the work dir |
| `paint` | `brush` (cryosection name or `None`), `columns` (1-based), `plate` | Custom plate mode column painting |

Every shot starts at the Start session modal. Most shots begin with this prefix (see `session-cryosections`): fill `Add user...`, click `Add`, click `Start session`, then `ipc` `lif:requestLoad` with `{demo}/demo.lmd` and `wait` for `Liver demo`.

## Privacy

Electron runs with `HOME` pointing to `<tmp>/example` and a throwaway user-data dir, and the demo dataset lives under `<tmp>/example/LMD/demo`, so paths shown by the app are neutral. The only user name is the fake `Demo User` (or `Ana`/`Ben`). Only page content is captured. After a capture, look at the images before committing.

## Add a shot

Add an entry to `shots.json` (id, page, kind, caption, alt), write `steps`, add `crop` for detail shots, run `bash docs/scripts/capture.sh --only <id>`, open the webp, and reference it as `<Shot src="/screens/<id>.webp" .../>`.

## After a release

Run `bash docs/scripts/capture.sh`, review every image, and update `version` in `make-demo-data.js` if the file format version changed.

## Troubleshooting

- "Another LMDmapper/Electron instance ... is running": quit the app (single-instance lock). Other Electron apps are ignored.
- Step timeout: read the debug PNG path printed with the error; a changed label or tab name is the usual cause.
- The app restarts with the same profile and quits at once: the harness uses a fresh profile each shot, do not reuse one.
- Window position and focus: the window opens briefly on screen; do not interact while it runs.
