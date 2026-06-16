// Host entry. Statically imports the shared singletons (so their loadShare wrappers
// and real modules are eagerly part of the startup graph), then renders. It also
// pulls in a remote-exposed module that consumes the same singletons, to widen the
// initialization graph and exercise cross-container sharing.
import { log } from "shared-toolkit";
import { SHELL_TAG, renderShell } from "shared-shell";
import { DOMAIN_TAG } from "shared-domain";

const logger = log.getLogger("host-app/main");
logger.info("host main evaluated", SHELL_TAG, DOMAIN_TAG);

const app = document.getElementById("app");
if (app) {
  renderShell(app);
}

// Load a remote-exposed module that also reads the shared singletons.
import("remoteApp/RemotePanel")
  .then((mod: { renderRemotePanel?: (el: HTMLElement) => void }) => {
    const panel = document.createElement("div");
    panel.setAttribute("data-testid", "remote-panel");
    document.body.appendChild(panel);
    mod.renderRemotePanel?.(panel);
  })
  .catch((err) => {
    logger.warn("remote panel unavailable", err);
  });
