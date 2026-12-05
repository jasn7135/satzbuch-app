import { selectTab } from "./navigation.js";
import { state } from "./state.js";
import { deleteCustomFood, leaveCustomFoodForm, openCustomFoodForm, openCustomFoods, saveCustomFood } from "../screens/nutrition/custom-food-sheet.js";
import { addNutritionEntryForToday, createCustomFoodFromEntry, deleteNutritionEntry, openNutritionEntry, pickFood, saveNutritionEntry } from "../screens/nutrition/food-entry-sheet.js";
import { logAllPlannedItems, logPlannedItem } from "../screens/nutrition/meal-plan-card.js";
import { addPlannedItem, backToMealPlan, copyMealPlanDayToAll, editPlannedItem, openMealPlan, selectMealPlanDay } from "../screens/nutrition/meal-plan-sheet.js";
import { applyNutritionGuidance, shiftNutritionDate } from "../screens/nutrition/nutrition-screen.js";
import { advanceOnboarding, chooseOnboardingPlan, goToOnboardingStep, skipOnboardingStep } from "../screens/onboarding.js";
import { buildCsvExport, buildJsonExport, chooseImportFile, confirmReplacement, exportFile, openResetSheet } from "../screens/profile/backup.js";
import { choosePhoto, removePhoto } from "../screens/profile/profile-photo.js";
import { chooseLanguage, chooseTheme } from "../screens/profile/profile-screen.js";
import { selectStatsSegment } from "../screens/stats/stats-screen.js";
import { cycleCustomMuscle, openCustomExercise, saveCustomExercise } from "../screens/training/custom-exercise-form.js";
import { addPickedExercises, deleteCustomExercise, filterPicker, goToPickerPage, openExercisePicker, togglePickerDetail, togglePickerExercise } from "../screens/training/exercise-picker.js";
import { addSet, openExercise, removeLastSet, saveOpenExercise, stepSet } from "../screens/training/exercise-sheet.js";
import { finishEditing, removeExercise, setEditing } from "../screens/training/plan-editor.js";
import { selectDay, startPlanSetup, startTodaysTraining, useSamplePlan } from "../screens/training/training-screen.js";
import { deleteWeighIn, openWeighIn, saveWeighIn } from "../screens/weigh-in.js";
import { addWater, toggleSupplementIntake } from "../screens/supplements/supplement-actions.js";
import { applyWeekdayPreset, deleteOpenSupplement, openNewSupplement, openSupplement, openSupplementTemplates, openWaterGoal, saveSupplement, saveWaterGoalFromSheet, toggleChip, useSupplementTemplate } from "../screens/supplements/supplement-sheet.js";
import { openDatePicker } from "../ui/forms.js";
import { dismissSheet, noteSheetEdit } from "../ui/sheet.js";

const CLICK_ACTIONS = {
  "select-tab": (element) => selectTab(element.dataset.tab),
  "select-day": (element) => {
    const dayIndex = Number(element.dataset.day);
    selectDay(dayIndex, dayIndex > state.selectedDay ? 1 : -1);
  },
  "start-editing": () => setEditing(true),
  "stop-editing": () => finishEditing(),
  "use-sample-plan": () => useSamplePlan(),
  "remove-exercise": (element) => removeExercise(element.dataset.id),
  "open-exercise-picker": () => openExercisePicker(),
  "toggle-picker-exercise": (element) => togglePickerExercise(element),
  "show-picker-detail": (element) => goToPickerPage("detail", { detailId: element.dataset.id }),
  "toggle-picker-detail": (element) => togglePickerDetail(element.dataset.id),
  "picker-back": () => goToPickerPage("list", { custom: null }),
  "filter-picker": (element) => filterPicker(element.dataset.filter),
  "add-picked-exercises": () => addPickedExercises(),
  "open-custom-exercise": () => openCustomExercise(),
  "cycle-custom-muscle": (element) => cycleCustomMuscle(element.dataset.muscle),
  "save-custom-exercise": () => saveCustomExercise(),
  "delete-custom-exercise": (element) => deleteCustomExercise(element),
  "pick-food": (element) => pickFood(element),
  "open-exercise": (element) => openExercise(element.dataset.id),
  "close-sheet": () => dismissSheet(),
  "save-exercise": () => saveOpenExercise(),
  "step": (element) => stepSet(Number(element.dataset.index), element.dataset.setField, Number(element.dataset.direction)),
  "add-set": () => addSet(),
  "remove-set": () => removeLastSet(),
  "nutrition-previous-day": () => shiftNutritionDate(-1),
  "nutrition-next-day": () => shiftNutritionDate(1),
  "add-nutrition-entry": () => openNutritionEntry(),
  "add-nutrition-today": () => addNutritionEntryForToday(),
  "edit-nutrition-entry": (element) => openNutritionEntry(element.dataset.id),
  "save-nutrition-entry": () => saveNutritionEntry(),
  "delete-nutrition-entry": (element) => deleteNutritionEntry(element),
  "apply-nutrition-guidance": () => applyNutritionGuidance(),
  "open-meal-plan": () => openMealPlan(),
  "select-meal-plan-day": (element) => selectMealPlanDay(Number(element.dataset.day)),
  "add-meal-plan-item": (element) => addPlannedItem(element.dataset.meal),
  "edit-meal-plan-item": (element) => editPlannedItem(element.dataset.id),
  "back-to-meal-plan": () => backToMealPlan(),
  "copy-meal-plan-day": (element) => copyMealPlanDayToAll(element),
  "log-meal-plan-item": (element) => logPlannedItem(element.dataset.id),
  "log-all-meal-plan-items": () => logAllPlannedItems(),
  "open-custom-foods": () => openCustomFoods(),
  "new-custom-food": () => openCustomFoodForm({ returnTo: "list" }),
  "edit-custom-food": (element) => openCustomFoodForm({ foodId: element.dataset.id, returnTo: "list" }),
  "create-custom-food-from-entry": () => createCustomFoodFromEntry(),
  "save-custom-food": () => saveCustomFood(),
  "delete-custom-food": (element) => deleteCustomFood(element),
  "custom-food-back": () => leaveCustomFoodForm(),
  "open-weigh-in": () => openWeighIn(),
  "edit-weigh-in": (element) => openWeighIn(element.dataset.date),
  "save-weigh-in": () => saveWeighIn(),
  "delete-weigh-in": (element) => deleteWeighIn(element),
  "select-stats-segment": (element) => selectStatsSegment(element.dataset.segment),
  "export-json": () => exportFile(buildJsonExport),
  "export-csv": () => exportFile(buildCsvExport),
  "choose-import-file": () => chooseImportFile(),
  "confirm-replace": () => confirmReplacement(),
  "open-reset": () => openResetSheet(),
  "open-profile": () => selectTab("profile"),
  "choose-photo": () => choosePhoto(),
  "remove-photo": () => removePhoto(),
  "set-theme": (element) => chooseTheme(element.dataset.themeChoice),
  "set-language": (element) => chooseLanguage(element.dataset.languageChoice),
  "open-training": () => selectTab("training"),
  "start-training": () => startTodaysTraining(),
  "start-plan": () => startPlanSetup(),
  "toggle-intake": (element) => toggleSupplementIntake(element.dataset.id, element.dataset.time),
  "add-water": (element) => addWater(Number(element.dataset.ml)),
  "open-water-goal": () => openWaterGoal(),
  "save-water-goal": () => saveWaterGoalFromSheet(),
  "new-supplement": () => openNewSupplement(),
  "open-supplement-templates": () => openSupplementTemplates(),
  "use-supplement-template": (element) => useSupplementTemplate(element.dataset.template),
  "edit-supplement": (element) => openSupplement(element.dataset.id),
  "save-supplement": () => saveSupplement(),
  "delete-supplement": () => deleteOpenSupplement(),
  "toggle-chip": (element) => toggleChip(element),
  "preset-weekdays": (element) => applyWeekdayPreset(element.dataset.days),
  "onboarding-next": () => advanceOnboarding(),
  "onboarding-back": () => goToOnboardingStep(-1),
  "onboarding-skip": () => skipOnboardingStep(),
  "onboarding-choose": (element) => chooseOnboardingPlan(element.dataset.choice),
};

const SHEET_EDIT_ACTIONS = new Set(["step", "add-set", "remove-set", "toggle-chip", "preset-weekdays", "cycle-custom-muscle"]);

export function handleClick(event) {
  const target = event.target.closest("[data-action]");
  if (target && !target.disabled) {
    if (SHEET_EDIT_ACTIONS.has(target.dataset.action)) noteSheetEdit();
    CLICK_ACTIONS[target.dataset.action]?.(target);
  }
  if (event.target.matches?.(".date-input")) openDatePicker(event.target);
}
