// Subpath export of shared-toolkit. Both `shared-toolkit` (root) and
// `shared-toolkit/extra` (subpath) are registered as shared singletons, which
// reproduces the real app's root + subpath sharing (e.g. a package shared together
// with its `/sub` entry). `getPackageName('shared-toolkit/extra')` collapses to
// `shared-toolkit`, which historically broke producer-first ordering (issue #818).
export const TOOLKIT_EXTRA_TAG = "shared-toolkit/extra";

export function extraHelper(): string {
  return TOOLKIT_EXTRA_TAG;
}
