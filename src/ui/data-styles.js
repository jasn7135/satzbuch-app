const ALLOWED_DECLARATION = /^\s*(--[a-z-]+|flex-grow|stroke-dashoffset)\s*:\s*(-?\d+(?:\.\d+)?%?)\s*$/;

function applyDataStyle(element) {
  for (const declaration of element.dataset.style.split(";")) {
    const match = ALLOWED_DECLARATION.exec(declaration);
    if (match) element.style.setProperty(match[1], match[2]);
  }
}

function applyDataStylesWithin(node) {
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  if (node.dataset.style) applyDataStyle(node);
  node.querySelectorAll("[data-style]").forEach(applyDataStyle);
}

/**
 * The CSP forbids inline `style` attributes, so rendered markup carries numeric style values
 * as `data-style="--order: 2"`. This copies them into the element's style as soon as the
 * markup is inserted, before the browser paints.
 */
export function applyDataStyles() {
  applyDataStylesWithin(document.body);
  new MutationObserver((records) => {
    for (const record of records) record.addedNodes.forEach(applyDataStylesWithin);
  }).observe(document.body, { childList: true, subtree: true });
}
