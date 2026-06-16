// shared-domain — depends on shared-toolkit + shared-hooks (acyclic).
// Mirrors the real app's "core"-like package. THIS is the lethal pattern: it reads the
// shared-toolkit singleton's exports at MODULE-EVALUATION TIME (top level), exactly
// like a core package reading a utility/logger package's `log` at module scope.
import { log, createSomething } from "shared-toolkit";
import { HOOKS_TAG } from "shared-hooks";

// --- Top-level reads of a shared singleton's exports (module-evaluation time) ------
// If shared-toolkit's loadShare wrapper has not assigned its bindings yet, `log` is
// undefined here → "Cannot read properties of undefined (reading 'getLogger')";
// and `createSomething` is undefined → "createSomething is not a function".
const logger = log.getLogger("shared-domain");
logger.info("shared-domain evaluated");
const seed = createSomething();
// -----------------------------------------------------------------------------------

export const DOMAIN_TAG = `shared-domain(seed=${seed.id},${HOOKS_TAG})`;

export function renderDomain(el: HTMLElement): void {
  logger.info("renderDomain");
  el.textContent = `OK - ${DOMAIN_TAG}`;
}
