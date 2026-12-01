const announcer = document.getElementById("announcer");

/** Reads a short status to screen readers through one persistent live region. */
export function announce(message) {
  announcer.textContent = "";
  requestAnimationFrame(() => {
    announcer.textContent = message;
  });
}
