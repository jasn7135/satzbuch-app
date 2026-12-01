const IDENTIFYING_ATTRIBUTES = ["data-action", "data-id", "data-time", "data-ml"];

function selectorFor(element) {
  return IDENTIFYING_ATTRIBUTES
    .filter((name) => element.hasAttribute(name))
    .map((name) => `[${name}="${CSS.escape(element.getAttribute(name))}"]`)
    .join("");
}

/**
 * Runs a re-render and puts keyboard focus back on the equivalent control,
 * so replacing a card's HTML never drops focus to the page body.
 */
export function keepingFocus(render) {
  const active = document.activeElement;
  const container = active?.closest("[id]");
  const selector = active?.matches("[data-action]") ? selectorFor(active) : "";
  render();
  if (!selector || !container || document.activeElement !== document.body) return;
  document.getElementById(container.id)?.querySelector(selector)?.focus({ preventScroll: true });
}
