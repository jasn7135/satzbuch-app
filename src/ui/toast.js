import { toast } from "../app/dom.js";
import { escapeHtml } from "../utils/text.js";

const TOAST_DURATION_MS = 4000;
const TOAST_WITH_ACTION_DURATION_MS = 7000;

let toastTimer = null;

let toastAction = null;

/**
 * Shows a short message. `action` adds one button (for example „Rückgängig“),
 * `tone: "error"` marks the message as a problem.
 */
export function showToast(message, { action = null, tone = "info" } = {}) {
  clearTimeout(toastTimer);
  toastAction = action;
  toast.innerHTML = `
    <span class="toast-message">${escapeHtml(message)}</span>
    ${action ? `<button class="toast-action" type="button" data-toast-action>${escapeHtml(action.label)}</button>` : ""}`;
  toast.classList.toggle("is-error", tone === "error");
  toast.classList.remove("is-leaving");
  toast.hidden = false;
  toastTimer = setTimeout(hideToast, action ? TOAST_WITH_ACTION_DURATION_MS : TOAST_DURATION_MS);
}

export function dismissToast() {
  clearTimeout(toastTimer);
  toastAction = null;
  toast.hidden = true;
  toast.classList.remove("is-leaving");
}

export function handleToastClick(event) {
  if (!event.target.closest("[data-toast-action]") || !toastAction) return;
  const action = toastAction;
  dismissToast();
  action.onSelect();
}

function hideToast() {
  toastAction = null;
  toast.classList.add("is-leaving");
  toast.addEventListener("animationend", () => {
    toast.hidden = true;
    toast.classList.remove("is-leaving");
  }, { once: true });
}
