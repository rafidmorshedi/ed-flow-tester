# ED flow tester

A playable simulator of an emergency department and the wards it feeds. Watch patients move through a floor plan or process diagram, step forwards and backwards through a week, and change beds, doctors, spaces or scanners.

**Status: prototype.** Do not rely on the ranking of changes yet. In repeat runs the model did not hold its match to Geelong's published average stays. Many inputs are estimates. This is independent work, not a Barwon Health or ACEM product, and it is not for decisions about a patient's care.

## Run it

It is a static site with no build step. Serve the folder and open it:

    python3 -m http.server

## Files

| File | What it does |
|---|---|
| `index.html` | The page |
| `engine.js` | The simulation. No dependencies |
| `film.js` | The floor plan, process flow and timeline |
| `worker.js` | Runs the simulation in the background |
| `start.js` | Results the page opens with, made by `bake.js` |
| `test.js`, `film-test.js` | Checks |

## Check it

    node test.js
    node film-test.js

After changing `engine.js`, run `node bake.js` to refresh `start.js`.

## Data

Use totals, averages and public figures only. Never enter patient details. Sources are listed at the foot of the page.
