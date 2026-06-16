// Exposed host entry point (required by the fidelity checklist: the host must expose
// at least one entry). It reads shared singletons at module-evaluation time, like the
// real app's exposed entry points.
import { log } from "shared-toolkit";
import { SHELL_TAG } from "shared-shell";
import { DOMAIN_TAG } from "shared-domain";

const logger = log.getLogger("host-app/HostEntry");

export function mountHostEntry(el: HTMLElement): void {
  logger.info("mountHostEntry", SHELL_TAG, DOMAIN_TAG);
  el.textContent = `host entry: ${SHELL_TAG} / ${DOMAIN_TAG}`;
}

export const HOST_ENTRY_TAG = `host-entry(${SHELL_TAG},${DOMAIN_TAG})`;
