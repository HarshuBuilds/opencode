# AGE Integration — Godot + OpenCode

This document describes the combined use case for the **Agentic Game Engine (AGE)** desktop app, where **Godot** is embedded/bundled and the **OpenCode daemon** (`ide` submodule, shallow clone of `sst/opencode` on branch `agentic-dev`) runs alongside the AGE platform server.

## Overview

- **Godot is embedded/bundled in the AGE desktop app** — it ships inside the app bundle (no separate install required). The editor is launched by the AGE Hub and communicates via the `age_bridge` Godot addon.
- **OpenCode daemon (`ide` submodule)** runs alongside the AGE platform server on `http://127.0.0.1:7420`. The AGE backend and the OpenCode daemon share the same local origin so the desktop Hub can proxy agent actions and game project operations without CORS or external networking.
- **Bridge plugin** at `ide/plugins/age-bridge` (monorepo location: `packages/age-bridge`) proxies editor/agent commands to the AGE REST API.

## Architecture

```
AGE Hub <-> OpenCode daemon <-> Godot editor --age_bridge addon
```

More detailed flow:

```
[ AGE Hub (desktop app, bundles Godot) ]
         ↕  http://127.0.0.1:7420
[ OpenCode daemon (ide submodule, branch agentic-dev) ]
         ↕  plugin proxy (fetch)
[ AGE Platform Server — REST API ]
         ↕
[ Godot editor — age_bridge addon (embedded, no separate install) ]
```

- The AGE Hub starts both the platform server and the OpenCode daemon on `http://127.0.0.1:7420`.
- Godot is not a prerequisite — the correct Godot build is vendored inside `AGE Hub/resources/godot/` and invoked headless or as embedded editor via `--age_bridge`.
- The `age_bridge` addon inside Godot exposes project file watching and scene import hooks back to the Hub.

## Proxy: `ide/plugins/age-bridge`

The bridge is a minimal OpenCode plugin (`@agentic/age-bridge`) that exposes three commands. Each command does a `fetch("http://127.0.0.1:7420/api/...")` and returns JSON. No external dependencies.

| Command | AGE REST endpoint | Purpose |
|---------|-------------------|---------|
| `age.create_project` | `POST /api/projects` | Create a new AGE/Godot project |
| `age.loop_run` | `POST /api/loop/run` | Run the agentic loop (planner → generator → validator) |
| `age.tool_execute` | `POST /api/tools/:id/execute` | Execute a registered AGE tool by id |

Monorepo layout (this repo has `packages/`):

- `packages/age-bridge/package.json` — stub package `{name:"@agentic/age-bridge",version:"0.1.0"}` with `contributes.commands`
- `packages/age-bridge/src/index.ts` — registers the three commands via `fetch("http://127.0.0.1:7420/api/projects")`, `fetch("http://127.0.0.1:7420/api/loop/run")`, `fetch("http://127.0.0.1:7420/api/tools/:id/execute")`
- Legacy path alias `ide/plugins/age-bridge` is documented for consumers outside the monorepo.

Example calls (from `src/index.ts`):

```ts
await fetch("http://127.0.0.1:7420/api/projects", { method: "POST", body: JSON.stringify(payload) })
await fetch("http://127.0.0.1:7420/api/loop/run", { method: "POST", body: JSON.stringify(payload) })
await fetch(`http://127.0.0.1:7420/api/tools/${id}/execute`, { method: "POST", body: JSON.stringify(args) })
```

## Configuration

`.opencode/age.json` points the plugin at the local backend:

```json
{"plugins":["@agentic/age-bridge"],"backend":"http://127.0.0.1:7420"}
```

The OpenCode daemon reads this file on startup to load `@agentic/age-bridge` and route `age.*` commands to `http://127.0.0.1:7420`.

## Development Notes

- Branch: `agentic-dev` (shallow clone of `sst/opencode`). Do not run `bun install`/`bun run build` inside `ide/` in CI — the host AGE repo vendors the daemon binary.
- The bridge is intentionally under 80 lines, no deps, with marker comment `// AGENTIC_ENGINE_MOD — combined Godot+OpenCode bridge`.
- See `ide/README.md` section `## AGE Fork` for fork rationale.

## See Also

- `packages/age-bridge/src/index.ts` — stub implementation
- `.opencode/age.json` — local backend pointer
- `ide/README.md` — fork overview
