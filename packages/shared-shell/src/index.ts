// shared-shell — depends on shared-domain, shared-widgets, shared-toolkit, shared-hooks
// (acyclic). Mirrors the real app's "framework"-like package. Reads the shared-toolkit
// logger at MODULE-EVALUATION TIME (top level), like a framework package would.
import { log } from "shared-toolkit";
import { DOMAIN_TAG, renderDomain } from "shared-domain";
import { WIDGETS_TAG } from "shared-widgets";
import { useThing } from "shared-hooks";

const logger = log.getLogger("shared-shell");
logger.info("shared-shell evaluated");

export const SHELL_TAG = "shared-shell";

export function renderShell(el: HTMLElement): void {
  logger.info("renderShell");
  el.innerHTML = `
    <h2>${SHELL_TAG}</h2>
    <p data-testid="shell-tags">${DOMAIN_TAG} / ${WIDGETS_TAG} / hooks=${useThing()}</p>
    <div data-testid="domain-slot"></div>
  `;
  const slot = el.querySelector<HTMLElement>('[data-testid="domain-slot"]');
  if (slot) renderDomain(slot);
}
