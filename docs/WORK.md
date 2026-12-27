# Rules while several people work at the same time

- Change only the files of your area. Need something elsewhere? Ask its owner in your report.
- Never edit `src/core/world.lych` fields without need; add at the end of the struct, one edit, then run the tests.
- `git add`/`commit`/`push`/`stash`/`checkout` only by the coordinator. Nobody resets the tree.
- A broken build stops everybody: work on a copy in your own scratch folder, copy back only what compiles and passes.
- No command over a minute; at most three processes at once per person. Kill only what you started.
- Tests go to `tests/`, one file per subject, each under 60 s, and go through ALL items of a catalogue, not samples.
- `dist/` engine (`sim.wasm`, `sim.js`) is built only by the coordinator. Test pages with your own copy and port.
- Text for people in Portuguese with accents, comments and names in simple English, no em dashes.
