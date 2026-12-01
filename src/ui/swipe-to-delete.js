const SWIPE_START_PX = 10;
const DELETE_SHARE = 0.4;
const EXIT_MS = 220;

let swipe = null;

let isClickSuppressed = false;

function rowOf(event) {
  return event.target.closest?.("[data-swipe-delete]") ?? null;
}

function resetRow(row) {
  row.classList.remove("is-swiping", "is-past-threshold");
  row.style.removeProperty("--swipe-x");
}

export function handleRowSwipeStart(event) {
  const row = rowOf(event);
  if (event.pointerType !== "touch" || !row) return;
  swipe = { row, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, offset: 0, isActive: false };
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
    swipe.row.classList.add("is-swiping");
  }
  swipe.offset = Math.min(0, dx);
  swipe.row.style.setProperty("--swipe-x", `${swipe.offset}px`);
  swipe.row.classList.toggle("is-past-threshold", -swipe.offset > swipe.row.offsetWidth * DELETE_SHARE);
}

/** Ends a swipe. Past the threshold the row slides out and `onDelete` gets its id, otherwise it springs back. */
export function handleRowSwipeEnd(event, onDelete) {
  if (!swipe || event.pointerId !== swipe.pointerId) return;
  const { row, isActive, offset } = swipe;
  swipe = null;
  if (!isActive) return;
  isClickSuppressed = true;
  if (event.type === "pointercancel" || -offset <= row.offsetWidth * DELETE_SHARE) {
    resetRow(row);
    return;
  }
  row.classList.add("is-leaving");
  setTimeout(() => onDelete(row.dataset.id), EXIT_MS);
}

/** Swallows the click that the browser fires after a swipe, so the row does not also open. */
export function suppressClickAfterSwipe(event) {
  if (!isClickSuppressed) return;
  isClickSuppressed = false;
  if (!rowOf(event)) return;
  event.preventDefault();
  event.stopPropagation();
}
