import { handleClick } from "./app/actions.js";
import { keepDocumentAtOrigin } from "./app/document-scroll.js";
import { nutritionView, profileView, screens, sheet, statsView, supplementsView, toast, trainingScreen, trainingView } from "./app/dom.js";
import { buildNavBack, buildTabBar, render, renderTab, updateCompactNav, updateNav, updateTabBar } from "./app/navigation.js";
import { isNewerVersionData, requestPersistentStorage, storageProblem } from "./app/persistence.js";
import { handleSheetChange, handleSheetFocus, handleSheetInput } from "./app/sheet-events.js";
import { state } from "./app/state.js";
import { currentLanguage, t } from "./i18n/i18n.js";
import { buildHomeView } from "./screens/home.js";
import { buildNutritionView, handleNutritionChange } from "./screens/nutrition/nutrition-screen.js";
import { handleOnboardingInput, handleOnboardingKeydown, maybeStartOnboarding, onboardingBack, onboardingPage } from "./screens/onboarding.js";
import { handleImportFile } from "./screens/profile/backup.js";
import { handlePhotoFile } from "./screens/profile/profile-photo.js";
import { buildProfileView, handleProfileChange, profileElements } from "./screens/profile/profile-screen.js";
import { buildStatsView, handleStatsChange } from "./screens/stats/stats-screen.js";
import { deleteSupplementWithUndo } from "./screens/supplements/supplement-actions.js";
import { handleSupplementFormInput } from "./screens/supplements/supplement-sheet.js";
import { buildSupplementsView, handleHeatmapPointer } from "./screens/supplements/supplements-screen.js";
import { handleEditorChange, handleEditorKeydown } from "./screens/training/plan-editor.js";
import { buildTrainingView, handleSwipeEnd, handleSwipeStart, renderTraining } from "./screens/training/training-screen.js";
import { ICONS } from "./svg/icons.js";
import { handleScrubOut, handleScrubRelease, scrubChart } from "./ui/charts.js";
import { applyDataStyles } from "./ui/data-styles.js";
import { handleFormKeydown } from "./ui/forms.js";
import { dismissSheet, endSheetDrag, isSheetOpen, moveSheetDrag, startSheetDrag } from "./ui/sheet.js";
import { handleRowSwipeEnd, handleRowSwipeMove, handleRowSwipeStart, suppressClickAfterSwipe } from "./ui/swipe-to-delete.js";
import { handleTablistKeydown } from "./ui/tablist.js";
import { followSystemTheme } from "./ui/theme.js";
import { handleToastClick, pauseToast, resumeToast, showToast } from "./ui/toast.js";
import { parseIsoDate, todayIso, todayWeekday, weekdayIndex } from "./utils/dates.js";

function handleKeydown(event) {
  if (event.key === "Escape" && isSheetOpen()) dismissSheet();
  handleTablistKeydown(event);
}

function letIosShowPressedStates() {}

let calendarDay = todayIso();

/** Moves the selections that meant "today" to the new day when the app comes back after midnight. */
function followCalendarDay() {
  const today = todayIso();
  if (today === calendarDay || state.isEditing || isSheetOpen()) return;
  if (state.selectedDay === weekdayIndex(parseIsoDate(calendarDay))) state.selectedDay = todayWeekday();
  if (state.nutritionDate === calendarDay) state.nutritionDate = today;
  calendarDay = today;
}

let serviceWorkerRegistration = null;

/** Looks for a newer version when the app returns to the foreground. Offline, the check simply fails and the next one tries again. */
function checkForUpdate() {
  serviceWorkerRegistration?.update().catch(() => {});
}

function handleVisibilityChange() {
  if (document.hidden) return;
  checkForUpdate();
  followCalendarDay();
  if (!state.isEditing) render();
}

function localizeDocument() {
  document.documentElement.lang = currentLanguage();
  for (const element of document.querySelectorAll("[data-i18n-label]")) element.setAttribute("aria-label", t(element.dataset.i18nLabel));
}

function buildViews() {
  buildTabBar();
  buildNavBack();
  onboardingBack.innerHTML = ICONS.chevronLeft;
  buildHomeView();
  buildTrainingView();
  buildNutritionView();
  buildSupplementsView();
  buildStatsView();
  buildProfileView();
}

function attachEventListeners() {
  document.addEventListener("click", handleClick);
  document.addEventListener("touchstart", letIosShowPressedStates, { passive: true });
  toast.addEventListener("click", handleToastClick);
  toast.addEventListener("pointerenter", pauseToast);
  toast.addEventListener("pointerleave", resumeToast);
  toast.addEventListener("focusin", pauseToast);
  toast.addEventListener("focusout", resumeToast);
  document.addEventListener("keydown", handleKeydown);
  document.addEventListener("visibilitychange", handleVisibilityChange);
  document.addEventListener("pointerdown", scrubChart);
  document.addEventListener("pointermove", scrubChart);
  document.addEventListener("pointerout", handleScrubOut);
  document.addEventListener("pointerup", handleScrubRelease);
  document.addEventListener("pointercancel", handleScrubRelease);
  document.addEventListener("pointerover", handleHeatmapPointer);
  document.addEventListener("pointerout", handleHeatmapPointer);
  for (const screen of screens) screen.addEventListener("scroll", updateCompactNav, { passive: true });
  trainingView.addEventListener("change", handleEditorChange);
  trainingView.addEventListener("keydown", handleEditorKeydown);
  trainingScreen.addEventListener("touchstart", handleSwipeStart, { passive: true });
  trainingScreen.addEventListener("touchend", handleSwipeEnd, { passive: true });
  supplementsView.addEventListener("pointerdown", handleRowSwipeStart);
  supplementsView.addEventListener("pointermove", handleRowSwipeMove);
  supplementsView.addEventListener("pointerup", (event) => handleRowSwipeEnd(event, deleteSupplementWithUndo));
  supplementsView.addEventListener("pointercancel", (event) => handleRowSwipeEnd(event, deleteSupplementWithUndo));
  supplementsView.addEventListener("click", suppressClickAfterSwipe, true);
  nutritionView.addEventListener("change", handleNutritionChange);
  nutritionView.addEventListener("keydown", handleFormKeydown);
  statsView.addEventListener("change", handleStatsChange);
  profileView.addEventListener("change", handleProfileChange);
  profileView.addEventListener("keydown", handleFormKeydown);
  profileElements.importInput.addEventListener("change", handleImportFile);
  profileElements.photoInput.addEventListener("change", handlePhotoFile);
  onboardingPage.addEventListener("input", handleOnboardingInput);
  onboardingPage.addEventListener("change", handleOnboardingInput);
  onboardingPage.addEventListener("keydown", handleOnboardingKeydown);
  sheet.addEventListener("input", handleSheetInput);
  sheet.addEventListener("change", handleSheetChange);
  sheet.addEventListener("input", handleSupplementFormInput);
  sheet.addEventListener("change", handleSupplementFormInput);
  sheet.addEventListener("focusin", handleSheetFocus);
  sheet.addEventListener("keydown", handleFormKeydown);
  sheet.addEventListener("pointerdown", startSheetDrag);
  sheet.addEventListener("pointermove", moveSheetDrag);
  sheet.addEventListener("pointerup", endSheetDrag);
  sheet.addEventListener("pointercancel", endSheetDrag);
}

function startApp() {
  applyDataStyles();
  localizeDocument();
  followSystemTheme();
  keepDocumentAtOrigin();
  buildViews();
  attachEventListeners();
  updateTabBar();
  renderTraining();
  renderTab(state.activeTab, { isEntering: true });
  updateNav();
  requestPersistentStorage();
  if (storageProblem) showToast(storageProblem, { tone: "error", isPersistent: isNewerVersionData, action: isNewerVersionData ? { label: t("storage.reload"), onSelect: () => location.reload() } : null });
  maybeStartOnboarding();
}

/** Inside another page's frame the app stays empty, so its buttons cannot be laid under a disguise (clickjacking). */
const isFramed = window.top !== window.self;
if (!isFramed) startApp();

function offerReloadForUpdate() {
  showToast(t("app.updateReady"), { isPersistent: true, action: { label: t("storage.reload"), onSelect: () => location.reload() } });
}

if ("serviceWorker" in navigator) {
  const isUpdate = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (isUpdate) offerReloadForUpdate();
  });
  window.addEventListener("load", async () => {
    serviceWorkerRegistration = await navigator.serviceWorker.register("./sw.js");
  });
}
