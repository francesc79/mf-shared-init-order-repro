// shared-widgets — depends on shared-toolkit + shared-hooks (acyclic).
// Mirrors the real app's "ui" package. Reads the shared-toolkit logger at
// module-evaluation time, and also imports the shared-toolkit SUBPATH
// (`shared-toolkit/extra`), so both the root and the subpath of the same package are
// shared singletons — mirroring the real app's root + `/sub` sharing.
import { log } from "shared-toolkit";
import { extraHelper } from "shared-toolkit/extra";
import { useThing } from "shared-hooks";

const logger = log.getLogger("shared-widgets");
logger.info("shared-widgets evaluated");

export const WIDGETS_TAG = `shared-widgets(${useThing()},${extraHelper()})`;

export function renderWidgets(el: HTMLElement): void {
  el.textContent = `OK - ${WIDGETS_TAG}`;
}
