// Standalone remote entry (so the remote can also be opened directly). Reads the
// shared singletons and renders its own panel.
import { log } from "shared-toolkit";
import { renderRemotePanel } from "./RemotePanel";

const logger = log.getLogger("remote-app/main");
logger.info("remote main evaluated");

const app = document.getElementById("app");
if (app) renderRemotePanel(app);
