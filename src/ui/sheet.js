import { appShell, sheet, sheetLayer } from "../app/dom.js";
import { state } from "../app/state.js";
import { t } from "../i18n/i18n.js";
import { ICONS } from "../svg/icons.js";
import { dismissToast, focusToastAction, showToast } from "./toast.js";
import { escapeHtml } from "../utils/text.js";

const SHEET_DISMISS_DISTANCE = 140;
const SHEET_DISMISS_VELOCITY = 0.6;

let sheetDrag = null;

let focusBeforeSheet = null;

let hasEditedByButton = false;

export function isSheetOpen() {
  return sheetLayer.classList.contains("is-open");
}

function restoreFocusAfterSheet() {
  const target = focusBeforeSheet;
  focusBeforeSheet = null;
  if (target?.isConnected) target.focus({ preventScroll: true });
}

export function showSheet() {
  dismissToast();
  if (!isSheetOpen()) {
    focusBeforeSheet = document.activeElement;
    hasEditedByButton = false;
  }
  sheetLayer.inert = false;
  sheetLayer.classList.add("is-open");
  appShell.classList.add("is-behind-sheet");
  appShell.inert = true;
  sheet.focus({ preventScroll: true });
}

export function closeSheet() {
  const wasOpen = isSheetOpen();
  hasEditedByButton = false;
  dismissToast();
  sheetLayer.classList.remove("is-open");
  sheetLayer.inert = true;
  appShell.classList.remove("is-behind-sheet");
  appShell.inert = false;
  state.openExerciseId = null;
  state.nutritionDraft = null;
  state.mealPlanView = null;
  state.customFoodDraft = null;
  state.weighInDraft = null;
  state.pendingReplacement = null;
  state.picker = null;
  state.supplementDraft = null;
  if (wasOpen) restoreFocusAfterSheet();
}

/** Notes a change made with a button (stepper, extra set), which the form fields alone do not show. */
export function noteSheetEdit() {
  hasEditedByButton = true;
}

function isFieldChanged(field) {
  if (field.type === "checkbox" || field.type === "radio") return field.checked !== field.defaultChecked;
  return field.value !== field.defaultValue;
}

function hasUnsavedInput() {
  if (hasEditedByButton) return true;
  const changedField = [...sheet.querySelectorAll("input:not([type=search]):not([type=file]), textarea")].some(isFieldChanged);
  return changedField || [...sheet.querySelectorAll("option")].some((option) => option.selected !== option.defaultSelected);
}

/** Closes the sheet after a dismiss gesture, but asks first when it holds unsaved input. */
export function dismissSheet() {
  if (!hasUnsavedInput()) {
    closeSheet();
    return;
  }
  showToast(t("sheet.discardPrompt"), { action: { label: t("sheet.discard"), onSelect: closeSheet } });
  focusToastAction();
}

export function startSheetDrag(event) {
  if (!event.target.closest("[data-drag-handle]") || event.target.closest("button")) return;
  sheetDrag = { startY: event.clientY, startTime: performance.now(), offset: 0 };
  sheet.classList.add("is-dragging");
  sheet.setPointerCapture(event.pointerId);
}

export function moveSheetDrag(event) {
  if (!sheetDrag) return;
  const distance = event.clientY - sheetDrag.startY;
  sheetDrag.offset = distance > 0 ? distance : distance / 6;
  sheet.style.transform = `translateY(${sheetDrag.offset}px)`;
}

export function endSheetDrag() {
  if (!sheetDrag) return;
  const velocity = sheetDrag.offset / Math.max(1, performance.now() - sheetDrag.startTime);
  const isFarEnough = sheetDrag.offset > SHEET_DISMISS_DISTANCE;
  const isQuickFlick = velocity > SHEET_DISMISS_VELOCITY && sheetDrag.offset > 30;
  const shouldClose = isFarEnough || isQuickFlick;
  sheetDrag = null;
  sheet.classList.remove("is-dragging");
  sheet.style.transform = "";
  if (shouldClose) dismissSheet();
}

export function renderSheetHeader({ title, closeLabel = t("common.close"), confirmAction = "", confirmLabel = "", isConfirmDisabled = false, backAction = "" }) {
  const confirmButton = confirmAction
    ? `<button class="icon-button is-accent" id="sheet-confirm" type="button" data-action="${confirmAction}" aria-label="${confirmLabel}"${isConfirmDisabled ? " disabled" : ""}>${ICONS.check}</button>`
    : '<span aria-hidden="true"></span>';
  const leadingButton = backAction
    ? `<button class="icon-button" type="button" data-action="${backAction}" aria-label="${t("common.back")}">${ICONS.chevronLeft}</button>`
    : `<button class="icon-button" type="button" data-action="close-sheet" aria-label="${closeLabel}">${ICONS.close}</button>`;
  return `
    <div class="sheet-handle" data-drag-handle>
      <span class="grabber" aria-hidden="true"></span>
      <header class="sheet-header">
        ${leadingButton}
        <h2 class="sheet-title" id="sheet-title">${escapeHtml(title)}</h2>
        ${confirmButton}
      </header>
    </div>`;
}
