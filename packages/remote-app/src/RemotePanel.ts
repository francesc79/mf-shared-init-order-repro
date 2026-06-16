// Remote-exposed module consumed by the host. Reads shared singletons at
// module-evaluation time, like the real micro-frontends do.
import { log } from "shared-toolkit";
import { SHELL_TAG } from "shared-shell";
import { DOMAIN_TAG } from "shared-domain";

const logger = log.getLogger("remote-app/RemotePanel");

export function renderRemotePanel(el: HTMLElement): void {
  logger.info("renderRemotePanel", SHELL_TAG, DOMAIN_TAG);
  el.textContent = `remote panel: ${SHELL_TAG} / ${DOMAIN_TAG}`;
}

export const REMOTE_PANEL_TAG = `remote-panel(${SHELL_TAG},${DOMAIN_TAG})`;
