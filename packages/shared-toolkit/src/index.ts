// shared-toolkit — leaf shared singleton (no workspace dependencies).
// Mirrors the real app's "utility" package: it re-exports a logging singleton
// (`log`, with `log.getLogger(name)`) plus a couple of helper functions.

export const log = {
  getLogger(name: string) {
    return {
      info: (...args: unknown[]) => console.info(`[${name}]`, ...args),
      warn: (...args: unknown[]) => console.warn(`[${name}]`, ...args),
      error: (...args: unknown[]) => console.error(`[${name}]`, ...args),
    };
  },
};

// A function binding used by consumers at module-evaluation time. If a consumer
// evaluates before this binding is assigned, it surfaces the `x is not a function`
// variant of the failure.
export function createSomething(): { id: number } {
  return { id: 1 };
}

export const TOOLKIT_TAG = "shared-toolkit";

// Top-level read of this package's OWN logger (same-module, always safe) — mirrors
// the real app's utility services that call `log.getLogger(__filename)` at module
// scope. Present so the module does meaningful work at evaluation time.
const logger = log.getLogger("shared-toolkit");
logger.info("shared-toolkit evaluated");
