# ED flow tester

A free, playable simulator of an emergency department (ED) and the wards it feeds.

**[Open the simulator](https://rafidmorshedi.github.io/ed-flow-tester/)**. Nothing to install, and it works on a phone.

Watch patients move through a floor plan or a process diagram. Step forwards and backwards through a week. Add beds, doctors, spaces or a sudden surge, and see where the queues go.

> **Status: prototype.** Use it to see how queues form and to test your thinking. **Do not rely on its ranking of changes yet.** The model's match to Geelong's published average stays does not hold in repeat runs. See [Limitations](docs/LIMITATIONS.md).

## Who it is for

Clinicians, hospital managers, planners, policymakers, researchers and anyone who wants to understand why EDs get stuck. You do not need to know how to code or how simulation works.

## Quick start

1. [Open the simulator](https://rafidmorshedi.github.io/ed-flow-tester/). A week starts playing.
2. Select **Filling up**, then **Play**, and watch a queue form.
3. Read the headline. It says what is holding people up at that moment.
4. Select **Pause**, make a change such as two more Gen Med beds, and play on.
5. Read the score, which compares your week with the original.

The [user guide](docs/USER_GUIDE.md) covers everything else.

## Documentation

| Guide | What it covers |
|---|---|
| [User guide](docs/USER_GUIDE.md) | How to use every part of the page, with worked examples |
| [Limitations](docs/LIMITATIONS.md) | Known faults, what is missing, and what not to use it for |
| [How the model works](docs/MODEL.md) | The patient's path, the rules, the matching and the checks |
| [Inputs](docs/INPUTS.md) | Every starting value and where it came from |
| [Background](docs/BACKGROUND.md) | Why this exists, design choices and what comes next |
| [Literature review](docs/LITERATURE.md) | The evidence, how strong it is, and what was not read |

## Run it yourself

It is a static site with no build step and no dependencies.

    git clone https://github.com/rafidmorshedi/ed-flow-tester
    cd ed-flow-tester
    python3 -m http.server

Then open `http://localhost:8000`. Opening `index.html` directly also works in some browsers, but more slowly.

## Files

| File | What it does |
|---|---|
| `index.html` | The page |
| `engine.js` | The simulation |
| `film.js` | The floor plan, process flow and timeline |
| `worker.js` | Runs the simulation in the background |
| `start.js` | Results the page opens with, made by `bake.js` |
| `test.js`, `film-test.js` | Automated checks |
| `checks/stability.js` | Reproduces the known fault |
| `docs/build-inputs.js` | Writes the inputs table from the code |

## Check it

These need [Node.js](https://nodejs.org).

    node test.js                  # the simulation
    node film-test.js             # the playable department
    node checks/stability.js      # the known fault

After changing `engine.js`, run `node bake.js` and `node docs/build-inputs.js`. Then change the `?v=` text on the script links in `index.html`, so browsers fetch the new files.

## Contributing

Corrections are welcome, especially from people who work in EDs, wards, bed management or social work. [Open an issue](https://github.com/rafidmorshedi/ed-flow-tester/issues) and say what is wrong, how you know, and where it happens in the page.

**Never post patient details or unpublished hospital data.** Issues are public. Use published totals and averages only.

## Licence and independence

[MIT licence](LICENSE), copyright 2026 Rafid Morshedi. You may use, change and share it, including commercially, if you keep the copyright and licence notice.

This is independent work. It is not a product of, or endorsed by, Barwon Health, the Australasian College for Emergency Medicine (ACEM) or any government. It has not been peer reviewed. It must not be used to decide care for a patient.

The code and documents were written with substantial help from Claude, an AI model made by Anthropic. They need independent review before anyone relies on them.
