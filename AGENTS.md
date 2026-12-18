# Repository Guidelines

## Project Structure

StarBurner is a Three.js game built with TypeScript and Vite. `index.html` defines the canvas and HUD. `src/main.ts` loads assets and connects the launch and retry buttons. Update `src/style.css` for visual changes.

- `src/game/` manages the scene, rendering, and mission state.
- `src/entities/` contains the player, enemies, asteroids, and projectiles.
- `src/systems/` handles input, audio, particles, and asset loading.
- `src/levels/level1.ts` defines the 105-second stage timeline. Edit wave timings here.
- `public/assets/models/` stores GLB files. Match filename case in `src/systems/AssetLoader.ts` and preserve relative paths for deployment under `/StarBurner/`.

## Development Commands

Run these commands from the repository root.

- `npm ci` installs dependencies from `package-lock.json`.
- `npm run dev` starts Vite on port 5173 by default.
- `npm run build` checks TypeScript and bundles the game into `dist/`.
- `npm run preview` serves the latest build locally. Rebuild after edits.

## Coding Style

Use two-space indentation, single quotes, and semicolons in TypeScript. Keep strict type checking enabled and remove unused locals and parameters. Use PascalCase for classes and matching filenames (`EnemyOrb.ts`), camelCase for functions (`createStage1Timeline`), and uppercase snake case for constants (`STAGE_1_DURATION`). No formatter or linter is configured.

## Testing Guidelines

The project has no automated test suite or coverage threshold. Run `npm run build`, then `npm run preview`. Check the browser console for loading errors. Launch a mission, move, fire, and barrel roll. Trigger a collision and retry. Verify the score, shield, and timer reset. For timeline changes, play through stage completion.

## Commits and Pull Requests

The only recorded commit is `first commit`, so no message convention is established. Use short, imperative subjects such as `Adjust stage one asteroid timing`. Review `git diff --cached --stat` to catch unintended files, especially `node_modules/`.

Describe the gameplay impact, link relevant issues, and list the checks you ran. Include a screenshot or short clip for visible changes.