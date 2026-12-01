import { toast } from "../app/dom.js";
import { escapeHtml } from "../utils/text.js";

const TOAST_DURATION_MS = 4000;
const TOAST_WITH_ACTION_DURATION_MS = 7000;

let toastTimer = null;

let toastAction = null;

let remainingMs = 0;

let shownAt = 0;

function startTimer(durationMs) {
  clearTimeout(toastTimer);
  remainingMs = durationMs;
  shownAt = performance.now();
  if (Number.isFinite(durationMs)) toastTimer = setTimeout(hideToast, durationMs);
}

/** Pauses the countdown while the pointer or keyboard focus is on the toast. */
export function pauseToast() {
  if (toast.hidden || !Number.isFinite(remainingMs)) return;
  clearTimeout(toastTimer);
  remainingMs = Math.max(0, remainingMs - (performance.now() - shownAt));
}

export function resumeToast(event) {
  if (toast.hidden || toast.contains(event?.relatedTarget ?? null) || toast.matches(":hover") || toast.contains(document.activeElement)) return;
  startTimer(Math.max(remainingMs, 1500));
}

/**
 * Shows a short message. `action` adds one button (for example „Rückgängig“),
 * `tone: "error"` marks the message as a problem, `isPersistent` keeps it until it is used.
 */
export function showToast(message, { action = null, tone = "info", isPersistent = false } = {}) {
  clearTimeout(toastTimer);
  toastAction = action;
  toast.innerHTML = `
    <span class="toast-message">${escapeHtml(message)}</span>
    ${action ? `<button class="toast-action" type="button" data-toast-action>${escapeHtml(action.label)}</button>` : ""}`;
  toast.classList.toggle("is-error", tone === "error");
  toast.classList.remove("is-leaving");
  toast.hidden = false;
  startTimer(isPersistent ? Number.POSITIVE_INFINITY : action ? TOAST_WITH_ACTION_DURATION_MS : TOAST_DURATION_MS);
}

/** Moves keyboard focus to the toast's action, so it can be reached right after a destructive step. */
export function focusToastAction() {
  toast.querySelector("[data-toast-action]")?.focus();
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
