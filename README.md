# Jyotish: Keepers of the Nine Lights

A 3D story adventure that teaches Jyotish as you play. Built with Three.js. There is no build step.

## Play locally
On Windows, double-click `play.bat`. Elsewhere, run `python -m http.server 8137` and open http://127.0.0.1:8137/

## Deploy on Render
Create a **Static Site** from this repo with an empty build command and `.` as the publish directory. Or create a **Blueprint**, which reads `render.yaml`.

## Test
`node --test tests/logic.test.mjs tests/story.test.mjs tests/difficulty.test.mjs tests/puzzles.test.mjs tests/mixed.test.mjs`

`legacy/` holds the original one-room version of the game.
