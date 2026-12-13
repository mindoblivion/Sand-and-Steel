# Sand & Steel

Android-first gladiator career game (React 19, Vite 6, Three.js, Capacitor 8).

## Project state — read this first

**Authoritative handoff:** [`docs/STATE_OF_THE_GAME.md`](docs/STATE_OF_THE_GAME.md)

Before every AI coding session, read `docs/STATE_OF_THE_GAME.md` and its linked Android acceptance checklist. It records what currently works, what remains unverified, known release blockers, and what is out of scope. Do not reintroduce deferred systems or assume a feature is broken without checking the current source and tests.

---

## Run locally

**Prerequisites:** Bun (tests and CI use it) and Node.js.

1. Install dependencies:
   `bun install`
2. Run the app:
   `bun run dev`
3. Verify before handing off:
   `bun run lint` (TypeScript) and `bun test` (full battery; `bun run test:fast` skips the slow harness files)
4. Production build:
   `bun run build`

No API key is required to run the game locally; no shipped code reads an
`.env.local` secret. Optional dev-only diagnostics flags (`VITE_DEV_*`) are
read only in Vite dev builds.

The original AI Studio project is at
https://ai.studio/apps/239f31e2-b3a7-4dd5-9f49-51afe4e8a00e — GitHub `main`
is the source of truth; verify its live SHA before building.
