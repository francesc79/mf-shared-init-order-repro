# Reproduction analysis

## 0. Result at a glance

- **Acyclic reproduction: CONFIRMED.** With an acyclic package graph, registering a
  shared package together with one of its **subpath** exports as singletons
  (`shared-toolkit` + `shared-toolkit/extra`) defeats the plugin's
  producer-before-consumer ordering. The `log` producer (`shared-toolkit`) is
  registered *after* its consumers, so a consumer's top-level `log.getLogger(...)`
  reads `undefined`:
  `Uncaught (in promise) TypeError: Cannot read properties of undefined (reading 'getLogger')`.
- **No dependency cycle is used.**
- **No cyclic fallback was needed.**

## 1. Whether the acyclic reproduction works

Yes. The acyclic graph alone does **not** fail (verified: with only root-level shared
singletons, the share-registration order is correctly producer-first
`shared-toolkit, shared-hooks, shared-domain, shared-widgets, shared-shell`, and the
app renders on every reload). Adding **one subpath shared singleton**
(`shared-toolkit/extra`) flips the registration order to:

```text
shared-toolkit/extra, shared-hooks, shared-domain, shared-widgets, shared-shell, shared-toolkit
```

i.e. the root `shared-toolkit` (the `log` producer) moves to **last**, after its
consumers `shared-domain` / `shared-widgets` / `shared-shell`. The host then crashes
deterministically at startup. This is the issue-#818 root-vs-subpath ordering collision
(`getPackageName('shared-toolkit/extra')` collapses to `shared-toolkit`), still present
in the build under test, and it requires **no cycle**.

## 2. Exact generated files / chunks involved

In `packages/host-app/dist/` (filenames carry content hashes; patterns shown):

| Role | File (pattern) |
|---|---|
| Entry bootstrap (gates app behind `await initHost()`) | `assets/mf-entry-bootstrap-0-*.js` |
| Host auto-init / share-registration loop | `assets/_virtual_mf___mfe_internal__hostApp__H_A_I__hostAutoInit__H_A_I__-*.js` |
| Remote-entry init (share map + order) | `assets/virtual_mf-REMOTE_ENTRY_ID___mfe_internal__hostApp__remoteEntry_js-*.js` |
| `loadShare` wrapper — shared-toolkit (the `log` producer) | `assets/_virtual_mf___mfe_internal__hostApp__loadShare__shared_mf_2_toolkit__loadShare__.js-*.js` |
| `loadShare` wrappers — domain / widgets / shell / hooks | `assets/_virtual_..._loadShare__shared_mf_2_{domain,widgets,shell,hooks}__loadShare__.js-*.js` |
| Real `shared-toolkit` module (assigns `log`) | `assets/src-*.js` (dynamic-imported by the toolkit wrapper) |
| Real `shared-domain` module (reads `log.getLogger` at top level) | `assets/src-*.js` |
| Local shared import map | `assets/_virtual_mf-localSharedImportMap___mfe_internal__hostApp-*.js` |

## 3. Runtime execution timeline

**Failed startup (this repro, deterministic):**

```text
bootstrap: await initHost()                         // host auto-init begins
  hostAutoInit share loop (sequential), in order:
    register shared-toolkit/extra
    register shared-hooks
    register shared-domain                          // evaluates shared-domain's real module
        shared-domain top-level: log.getLogger('shared-domain')
        -> reads shared-toolkit's `log` binding via the toolkit loadShare wrapper
        -> shared-toolkit NOT registered yet (it is LAST in the loop)
        -> toolkit wrapper sees share cache empty -> takes its deferred branch
        -> `log` binding is still undefined
        -> TypeError: Cannot read properties of undefined (reading 'getLogger')   ← CRASH
    (register shared-widgets, shared-shell, shared-toolkit … never cleanly reached)
```

**Successful startup (acyclic, no subpath singleton):**

```text
bootstrap: await initHost()
  hostAutoInit share loop, in order:
    register shared-toolkit   // producer first; toolkit wrapper assigns `log`
    register shared-hooks
    register shared-domain    // log.getLogger(...) reads an assigned binding -> OK
    register shared-widgets, shared-shell
then import app entry -> renders
```

## 4. Evidence from the generated bundle

**(a) The `log` producer is registered last** — `hostAutoInit` share map iteration
order (`Object.entries`):

```text
"shared-toolkit/extra", "shared-hooks", "shared-domain", "shared-widgets", "shared-shell", "shared-toolkit"
```

**(b) The `shared-toolkit` loadShare wrapper assigns `log` only in a deferred branch**
(so before that runs, the binding is `undefined`):

```js
// _virtual_..._loadShare__shared_mf_2_toolkit__loadShare__.js-*.js
… share['shared-toolkit'] === void 0
  ? r.then(() => import('./src-*.js').then(e => { /* assign bindings incl. log */ a.share['shared-toolkit'] = …; … }))
  : /* assign synchronously */ …
```

**(c) `shared-domain` reads `log.getLogger(...)` at module top level** (real module
chunk), so it runs during that module's evaluation, before the deferred assignment:

```js
// src-*.js (real shared-domain)  — `getLogger('shared-domain')` appears at module scope
… log.getLogger(`shared-domain`) …   // top-level const, not inside a function
```

**(d) Runtime confirmation:** captured unhandled rejection on each load:
`Cannot read properties of undefined (reading 'getLogger')`; `#app` stays at `loading…`.
Removing the subpath singleton restores producer-first order and the page renders.

## 5. Comparison with the real application

| Aspect | This repro | Real application |
|---|---|---|
| Shared graph | Acyclic | Acyclic |
| Multiple shared singletons | Yes (6 internal + 1 subpath) | Yes (25 entries, all singleton) |
| Root + subpath singletons of the same package | Yes (`shared-toolkit` + `shared-toolkit/extra`) | Yes (a leaf package + its `/sub`; a UI package + ~12 subpaths) |
| Top-level reads of a shared singleton (`log.getLogger`) | Yes (domain, widgets, shell) | Yes (~150 sites across utility/core/framework) |
| `runtime: 'enhanced'` | Yes | Yes |
| `shareStrategy: 'version-first'` | Yes | Yes |
| Host exposes ≥1 entry | Yes (`./HostEntry`) | Yes (several entry points) |
| Remote consumes same singletons | Yes (`remote-app`) | Yes (micro-frontends) |
| Failure | **Deterministic** | **Intermittent (~60% cold)** |

The root cause is the same: a shared-singleton **producer registered after a consumer
that reads its export at module-evaluation time**. This repo pins the defect
deterministically with a single subpath collision; in the real app the same
root-vs-subpath collision exists across many packages and interacts with build size and
load timing, so the producer is mis-ordered only some of the time, producing the
intermittent ~60% failure. Same defect class, different determinism.

This finding **revises** the earlier hypothesis that a dependency cycle was required:
the cycle was only a way to force determinism in an even smaller example. The faithful
trigger for an acyclic app is the **root + subpath shared-singleton ordering
collision**.

## 6. Whether a cyclic fallback was needed

**No.** The acyclic reproduction is confirmed, so no `packages/cyclic-repro` variant was
created. (A cycle is an alternative way to defeat the same producer-first ordering, but
it is not necessary here and would be less faithful to the real, acyclic application.)

## 7. Investigation checklist answers

1. **Can an acyclic minimal repro fail?** Yes — with a root + subpath shared singleton.
2. **Which chunks contain the loadShare wrappers?** `assets/_virtual_..._loadShare__shared_mf_2_*__loadShare__.js-*.js` (one per shared key).
3. **Does the wrapper assign bindings asynchronously?** Yes — only inside the deferred
   `initPromise.then(() => import(real).then(assign))` branch when the share cache is
   not yet populated.
4. **Does the consumer read the binding before assignment?** Yes — `shared-domain` reads
   `log.getLogger(...)` at module top level while `shared-toolkit` is registered last.
5. **Does adding/removing shared entries change failure frequency?** Yes —
   removing the `shared-toolkit/extra` subpath singleton makes the order producer-first
   and the failure disappears; adding it makes it crash.
6. **Is `shareStrategy: 'version-first'` required?** Not strictly for *this* ordering
   defect (the order is decided by `orderSharedDependenciesFirst`); it is kept for
   fidelity with the real app. The dominant trigger here is the subpath collision.
7. **Is exposing host entry points required?** Not for this ordering defect; kept for
   fidelity (requirement #6).
8. **Is the remote required?** No — the crash is host-side (in `hostAutoInit`). The
   remote is kept for fidelity (requirement #7); the host's remote import is a non-fatal
   `.catch`, so the host crashes independently of the remote.
9. **Static vs dynamic import?** The lethal read must be **eager / module-top-level**
   (static), as in `shared-domain`. A purely lazy `import()` of the consumer after init
   would read an already-assigned binding and not fail.

## 8. Final conclusion

**Acyclic upstream reproduction confirmed.** A `@module-federation/vite` host with an
acyclic shared-singleton graph crashes at startup with
`Cannot read properties of undefined (reading 'getLogger')` when a package is shared
together with one of its subpath exports, because the plugin registers the producer
after its consumers. No dependency cycle is involved; no cyclic fallback was needed.
