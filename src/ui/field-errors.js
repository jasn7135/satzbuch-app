import { announce } from "./announcer.js";
import { ICONS } from "../svg/icons.js";
import { escapeHtml } from "../utils/text.js";

function rowOf(control) {
  return control.closest(".form-row, .field-stack, [data-field]") ?? control;
}

function errorIdOf(control) {
  return `${control.id}-error`;
}

function describedByWith(control, id, isIncluded) {
  const ids = new Set((control.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean));
  if (isIncluded) ids.add(id);
  else ids.delete(id);
  return [...ids].join(" ");
}

/** Shows a message right below the control's row and links it for screen readers. */
export function showFieldError(control, message) {
  const row = rowOf(control);
  const id = errorIdOf(control);
  let error = document.getElementById(id);
  if (!error) {
    error = document.createElement("p");
    error.className = "field-error";
    error.id = id;
    row.after(error);
  }
  error.innerHTML = `${ICONS.alert}<span>${escapeHtml(message)}</span>`;
  error.hidden = false;
  row.classList.add("has-error");
  control.setAttribute("aria-invalid", "true");
  control.setAttribute("aria-describedby", describedByWith(control, id, true));
}

/**
 * Shows `message` at the form control with the id `controlId` and moves focus there.
 * For a group of buttons, focus goes to its first button and the message is read out.
 */
export function showFormError(controlId, message) {
  const control = document.getElementById(controlId);
  showFieldError(control, message);
  if (control.matches("input, select, textarea")) {
    control.focus();
    return;
  }
  control.querySelector("button")?.focus();
  announce(message);
}

export function clearFieldError(control) {
  const error = document.getElementById(errorIdOf(control));
  if (!error) return;
  error.hidden = true;
  rowOf(control).classList.remove("has-error");
  control.removeAttribute("aria-invalid");
  const describedBy = describedByWith(control, error.id, false);
  if (describedBy) control.setAttribute("aria-describedby", describedBy);
  else control.removeAttribute("aria-describedby");
}
