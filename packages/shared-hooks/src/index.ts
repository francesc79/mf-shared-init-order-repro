// shared-hooks — leaf shared singleton (no workspace dependencies).
// Mirrors the real app's "hooks" leaf package.

export const HOOKS_TAG = "shared-hooks";

export function useThing(): number {
  return 42;
}
