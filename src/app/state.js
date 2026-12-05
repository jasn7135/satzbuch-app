import { t } from "../i18n/i18n.js";
import { isNewerVersionData, loadAppData } from "./persistence.js";
import { LOCAL_STORAGE_KEY } from "../config/limits.js";
import { SCHEMA_VERSION } from "../model/migrations.js";
import { showToast } from "../ui/toast.js";
import { todayWeekday, toIsoDate } from "../utils/dates.js";

export function storedData() {
  return {
    schemaVersion: SCHEMA_VERSION,
    plan: state.plan,
    customExercises: state.customExercises,
    profile: state.profile,
    sessions: state.sessions,
    nutrition: state.nutrition,
    mealPlan: state.mealPlan,
    customFoods: state.customFoods,
    supplements: state.supplements,
    hydration: state.hydration,
  };
}

function describeStorageError(error) {
  if (error?.name === "QuotaExceededError") return t("storage.full");
  return t("storage.notSaved");
}

export function saveState() {
  if (isNewerVersionData) {
    showToast(t("storage.notSavedNewer"), { tone: "error", action: { label: t("storage.reload"), onSelect: () => location.reload() } });
    return false;
  }
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(storedData()));
    return true;
  } catch (error) {
    showToast(describeStorageError(error), { tone: "error" });
    return false;
  }
}

export const state = {
  ...loadAppData(),
  activeTab: "home",
  statsSegment: "training",
  selectedDay: todayWeekday(),
  nutritionDate: toIsoDate(new Date()),
  isEditing: false,
  openExerciseId: null,
  draftSets: [],
  completedExerciseId: null,
  completedUntil: 0,
  nutritionDraft: null,
  mealPlanView: null,
  customFoodDraft: null,
  weighInDraft: null,
  picker: null,
  supplementDraft: null,
  onboarding: null,
  pendingReplacement: null,
  forecastExerciseId: null,
};

/** Applies `changes` to the state and saves them. Restores the previous values if the browser refuses to store them. */
export function commitChanges(changes) {
  const previous = Object.fromEntries(Object.keys(changes).map((key) => [key, state[key]]));
  Object.assign(state, changes);
  if (saveState()) return true;
  Object.assign(state, previous);
  return false;
}

export function applyAppData(data) {
  Object.assign(state, {
    plan: data.plan,
    customExercises: data.customExercises,
    profile: data.profile,
    sessions: data.sessions,
    nutrition: data.nutrition,
    mealPlan: data.mealPlan,
    customFoods: data.customFoods,
    supplements: data.supplements,
    hydration: data.hydration,
  });
}
