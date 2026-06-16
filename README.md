# mf-shared-init-order-repro

A standalone, minimal reproduction of a Module Federation (`@module-federation/vite`)
**shared-singleton initialization-order** startup failure, using an **acyclic** shared
dependency graph (no artificial cycle).

## Purpose

Reproduce, as faithfully as possible with neutral packages, a real application's
intermittent startup crash where a shared singleton's exported binding is read as
`undefined` during module evaluation:

```text
Cannot read properties of undefined (reading 'getLogger')
```

The real application has an **acyclic** shared graph yet still fails. This repo shows
that an acyclic graph is enough to trigger the failure: the trigger is a **root +
subpath shared singleton** ordering collision (a package shared together with one of
its subpath exports), which defeats the plugin's producer-before-consumer ordering —
no dependency cycle required.

## Package graph (acyclic)

```text
shared-toolkit    (leaf; exports `log.getLogger`, `createSomething`; ALSO exports subpath `shared-toolkit/extra`)
shared-hooks      (leaf)

shared-domain     -> shared-toolkit, shared-hooks      (reads log.getLogger at MODULE TOP LEVEL)
shared-widgets    -> shared-toolkit, shared-toolkit/extra, shared-hooks  (reads log at top level)

shared-shell      -> shared-domain, shared-widgets, shared-toolkit, shared-hooks  (reads log.getLogger at top level)

host-app          -> shared-shell, shared-domain, shared-toolkit (+ hooks, widgets)   exposes ./HostEntry, consumes remote-app
remote-app        -> shared-shell, shared-domain, shared-toolkit (+ hooks, widgets)   exposes ./RemotePanel
```

There is **no cycle**. `shared-toolkit/extra` is a *subpath of the same leaf package*,
not a separate package depending back on anything.

Both `host-app` and `remote-app` register all internal libraries as shared singletons
with `runtime: 'enhanced'` and `shareStrategy: 'version-first'`.

## Commands

```bash
pnpm install
pnpm build      # builds remote-app then host-app (production output)
pnpm preview    # serves host-app on :3000 and remote-app on :3001 (production build)
```

- host-app: http://localhost:3000
- remote-app: http://localhost:3001

The issue is reproduced against the **production build served by `vite preview`**, not
the dev server. Ports are pinned with `strictPort: true`; make sure `:3000` and `:3001`
are free before running `pnpm preview`.

## Expected behavior

The host renders the shell, domain, and widgets content (and a remote panel):

```text
shared-shell
shared-domain(...) / shared-widgets(...) / hooks=42
OK - shared-domain(...)
```

## Observed behavior

The host fails to render and the console shows (in the production build):

```text
Uncaught (in promise) TypeError: Cannot read properties of undefined (reading 'getLogger')
```

`#app` stays at `loading…`. With this minimal configuration the failure is
**deterministic** (every load), because the bad share-registration order is baked into
the build. See `docs/reproduction-analysis.md` for why the real, larger application
experiences the same defect *intermittently*.

## Browser reload instructions

1. Open http://localhost:3000.
2. Open DevTools (F12).
3. Hard-reload several times: `Ctrl/Cmd + Shift + R`, or right-click the reload button →
   "Empty Cache and Hard Reload".

## How to disable cache

DevTools → **Network** tab → check **Disable cache** (keep DevTools open while
reloading). This most faithfully mirrors a cold load.

## How to tell whether the repro is successful

Successful reproduction = the failure occurs:

- `#app` stays on `loading…` (the shell never renders), and
- the console shows `Cannot read properties of undefined (reading 'getLogger')`
  (and may also show `x is not a function` variants for the `createSomething` binding).

If instead you see the shell/domain/widgets text rendered with no error, the failure
did **not** occur on that load.

You can also inspect the generated share-registration order — the bug is visible
statically:

```bash
grep -oE '"shared-[a-z/]+":\{shareConfig' \
  packages/host-app/dist/assets/*hostAutoInit*.js
```

If `"shared-toolkit"` (the `log` producer) appears **after** `"shared-domain"` /
`"shared-shell"`, the producer is registered after its consumers → the crash.

## Names used / no product names

Neutral names only:

```text
shared-toolkit, shared-toolkit/extra, shared-hooks, shared-domain, shared-widgets,
shared-shell, host-app, remote-app
```

No product, company, or original internal package names appear anywhere in this repo.
Verify by running a recursive, case-insensitive search for the original product and
company names over the source (excluding `node_modules` and `dist`); the expected
result is **no matches**.
