# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**灵感发散 · Idea Bloom** — a DeepSeek-driven brainstorming / idea-radiation tool. You type a
center word, double-click a node to ask the LLM for 7–8 related words that fan out around it, and
keep expanding. Selected words can be fed back to the LLM to generate idea proposals or
naming/slogans. Entirely client-side: a static single-page app with no backend. The DeepSeek API
is called directly from the browser.

Stack: Vite 6 + Vue 3 + **TSX** (JSX, not `.vue` SFCs) + TypeScript. Package manager is **pnpm**
(`pnpm-lock.yaml`), though the docs show `npm` — either works.

## Commands

```bash
pnpm install       # install deps
pnpm dev           # vite dev server on :5173 (auto-opens browser)
pnpm build         # vite build → dist/
pnpm preview       # serve the production build
pnpm typecheck     # vue-tsc --noEmit  ← the only static verification gate
```

There is **no linter and no test suite**. `pnpm typecheck` is the sole automated check — run it
after any change. The app needs a DeepSeek API key (entered at runtime via the ⚙ button, stored in
`localStorage`) before associations/generation will work; there is no key in the repo.

## Architecture

### Single shared store via a module-level singleton
`src/composables/useIdeaGraph.ts` is the heart of the app and the most important file to read
first. All reactive state — `nodes`, `links`, `history`, `view`, `config`, `drawer`, `ctxMenu`,
`toast`, etc. — is declared at **module scope**, not inside the `useIdeaGraph()` function.
`useIdeaGraph()` merely returns references to that shared state plus the action functions. This
makes it a de-facto global singleton: every component that calls `useIdeaGraph()` reads and mutates
the same instance. There is no Pinia/Vuex. When adding state or actions, declare them at module
level and expose them through the object returned by `useIdeaGraph()`.

### Components are TSX render functions
Every component (`src/components/*.tsx`, `src/App.tsx`) uses `defineComponent({ setup() { ... return
() => <jsx/> } })`. `tsconfig.json` sets `jsx: "preserve"` with `jsxImportSource: "vue"`, and
`vite.config.ts` enables `@vitejs/plugin-vue-jsx`. Components are thin: they call `useIdeaGraph()`,
render from the shared state, and call its actions on events. There are no `.vue` files — do not add
them; follow the TSX pattern.

Entry: `src/main.ts` → `App.tsx`, which composes all top-level panels (`GraphCanvas`, `ComboPanel`,
`HistoryPanel`, `ZoomControls`, `ActionBar`, `ResultDrawer`, `GenLoading`, `ContextMenu`,
`SettingsModal`).

### Force simulation (hand-rolled, no d3)
The auto-spread layout is a custom `requestAnimationFrame` physics loop in `useIdeaGraph.ts`
(`simStep`): many-body repulsion + hard collision separation between all node pairs + spring forces
along links, integrated with velocity damping. Pinned nodes (`fx`/`fy` set — level-0 center and
dragged nodes) are held fixed. After any mutation that should re-settle the layout, call
`reheat(alpha)` to raise `simAlpha` and restart the loop. `spacing` (0.5–2, persisted) scales
repulsion/link distances.

### Coordinate system
Two spaces: **screen** (pixels) and **world** (graph coordinates). The `.world` div is transformed
by `view` as `translate(view.x, view.y) scale(view.k)`. Panning/zoom mutate `view`;
`viewportCenterWorld()` and the wheel/zoom math convert between spaces. New nodes are positioned in
world coordinates.

### Model API layer
`src/api/deepseek.ts` is the only place that talks to the network (the filename is historical — it
is provider-agnostic). `dsChat()` has **two protocol branches**:
- **OpenAI-compatible** (default): POSTs to `{base}/chat/completions` with `Authorization: Bearer
  {key}` and (by default) `response_format: { type: 'json_object' }`.
- **Anthropic native** (`isAnthropic(cfg)` — provider `anthropic` or an `api.anthropic.com` base):
  POSTs to `{base}/messages` with `x-api-key`, `anthropic-version`, and
  `anthropic-dangerous-direct-browser-access: true` (needed for browser-direct CORS). The `system`
  role is split out into the top-level `system` field, `max_tokens` is required, `temperature` is
  omitted (Opus 4.x rejects it; Anthropic's range is also only 0–1), and the reply is read from the
  `content[]` text blocks rather than `choices[]`. No JSON mode — it relies on the prompt + `parseJSON`.

The four exported helpers — `fetchAssociations`, `fetchTranslation`, `fetchIdeas`, `fetchNaming` —
each carry their own Chinese system prompt that pins a strict JSON output shape and a temperature.
`parseJSON()` tolerates stray text by extracting the first `{...}` block. Prompts and expected JSON
keys (`words`, `en`, `ideas`, `names`) are tightly coupled to the parsing in the same file — change
them together.

### Provider catalog (`src/providers.ts`)
`PROVIDERS` lists the selectable services (DeepSeek, OpenAI, Moonshot/Kimi, Zhipu GLM, Qwen,
SiliconFlow, **Anthropic/Claude**, OpenRouter, plus a free-form **Custom**) — each with a `base`, a
`models[]` list, and a key-help URL. Most presets speak the OpenAI `/chat/completions` shape;
Anthropic is the one exception, handled by the native branch in `dsChat()` above (Claude is also
reachable via the OpenRouter preset's `anthropic/claude-*` if you prefer Bearer/OpenAI semantics).
`SettingsModal` drives provider→model→base selection; picking a provider auto-fills its base and
first model.

Config (`provider` / `key` / `model` / `base`) lives in `localStorage` under the `ib_*` keys and is
loaded into the reactive `config` at module init; `ib_keys` holds a per-provider key map so
switching providers doesn't lose the previously entered key. Because calls are browser-direct, CORS
failures are expected in some deployments; the base URL is user-overridable to allow a proxy.

### Types & styles
`src/types.ts` holds all shared interfaces (`IdeaNode`, `GraphLink`, `AppConfig`, result shapes).
`src/styles.css` is a single global stylesheet (CSS variables, black/yellow + glassmorphism theme);
there is no CSS-module or scoped-style system.

## Deployment
Static build → `dist/`, auto-detected by Vercel as a Vite project (build `vite build`, output
`dist`). See `DEPLOY.md`. UI text and most comments are in Chinese — keep that convention.
