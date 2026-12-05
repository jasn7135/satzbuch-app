const SWIPE_START_PX = 10;
const DELETE_SHARE = 0.4;
const CLICK_AFTER_SWIPE_MS = 400;

let swipe = null;

let lastSwipe = { row: null, endedAt: 0 };

function rowOf(event) {
  return event.target.closest?.("[data-swipe-delete]") ?? null;
}

function resetRow(row) {
  row.classList.remove("is-swiping", "is-past-threshold", "is-leaving");
  row.style.removeProperty("--swipe-x");
}

function isPastThreshold() {
  return -swipe.offset > swipe.width * DELETE_SHARE;
}

export function handleRowSwipeStart(event) {
  const row = rowOf(event);
  const isSecondaryButton = event.pointerType === "mouse" && event.button !== 0;
  if (!row || swipe || isSecondaryButton) return;
  swipe = { row, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, offset: 0, width: 0, isActive: false };
}

export function handleRowSwipeMove(event) {
  if (!swipe || event.pointerId !== swipe.pointerId) return;
  const dx = event.clientX - swipe.startX;
  const dy = event.clientY - swipe.startY;
  if (!swipe.isActive) {
    if (Math.abs(dy) > SWIPE_START_PX && Math.abs(dy) > Math.abs(dx)) {
      swipe = null;
      return;
    }
    if (dx > -SWIPE_START_PX) return;
    swipe.isActive = true;
    swipe.width = swipe.row.offsetWidth;
    swipe.row.setPointerCapture?.(swipe.pointerId);
    swipe.row.classList.add("is-swiping");
  }
  swipe.offset = Math.min(0, dx);
  swipe.row.style.setProperty("--swipe-x", `${swipe.offset}px`);
  swipe.row.classList.toggle("is-past-threshold", isPastThreshold());
}

function slideOut(row, onDelete) {
  const content = row.querySelector(".action-row");
  row.classList.add("is-leaving");
  content.addEventListener("transitionend", () => {
    if (!onDelete(row.dataset.id)) resetRow(row);
  }, { once: true });
}

/**
 * Ends a swipe. Past the threshold the row slides out and `onDelete(id)` runs;
 * if it returns false the row comes back. Otherwise the row springs back.
 */
export function handleRowSwipeEnd(event, onDelete) {
  if (!swipe || event.pointerId !== swipe.pointerId) return;
  const { row, isActive } = swipe;
  const shouldDelete = event.type !== "pointercancel" && isPastThreshold();
  swipe = null;
  if (!isActive) return;
  lastSwipe = { row, endedAt: performance.now() };
  if (shouldDelete) slideOut(row, onDelete);
  else resetRow(row);
}

/** Swallows a click on the swiped row right after a swipe, so the row does not also open. */
export function suppressClickAfterSwipe(event) {
  const row = rowOf(event);
  if (!row || row !== lastSwipe.row || performance.now() - lastSwipe.endedAt > CLICK_AFTER_SWIPE_MS) return;
  event.preventDefault();
  event.stopPropagation();
}
