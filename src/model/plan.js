// @ts-check
import { EXERCISE_NAME_MAX_LENGTH, NAME_MAX_LENGTH } from "../config/limits.js";
import { LIBRARY_BY_ID } from "../data/exercises.js";
import { catalogOf, LANGUAGES, t } from "../i18n/i18n.js";
import { WEEKDAYS } from "../utils/dates.js";
import { createId, isSafeId } from "../utils/ids.js";
import { sanitizeName } from "../utils/text.js";

const SAMPLE_DAY_KEYS = ["plan.push", "plan.pull", "plan.legs"];

const SAMPLE_PLAN = {
  0: { name: t("plan.push"), exercises: ["bench-press", "incline-dumbbell-press", "overhead-press", "lateral-raise", "triceps-pushdown"] },
  2: { name: t("plan.pull"), exercises: ["pull-up", "barbell-row", "lat-pulldown", "face-pull", "dumbbell-curl"] },
  4: { name: t("plan.legs"), exercises: ["squat", "romanian-deadlift", "leg-press", "leg-curl", "calf-raise"] },
};

export function createEmptyPlan() {
  return { days: WEEKDAYS.map(() => ({ name: "", exercises: [] })) };
}

function isKnownLibraryId(libraryId, customExercises) {
  return LIBRARY_BY_ID.has(libraryId) || customExercises.some((exercise) => exercise.id === libraryId);
}

/** Shows names that came unchanged from the library or the sample plan in the active language. */
function localizedExerciseName(name, libraryId) {
  const library = LIBRARY_BY_ID.get(libraryId);
  return library?.namesInAllLanguages.includes(name) ? library.name : name;
}

function localizedDayName(name) {
  const sampleKey = SAMPLE_DAY_KEYS.find((key) => LANGUAGES.some(({ code }) => catalogOf(code)[key] === name));
  return sampleKey ? t(sampleKey) : name;
}

function normalizePlanExercise(exercise, customExercises) {
  const name = sanitizeName(exercise.name, EXERCISE_NAME_MAX_LENGTH);
  const normalized = { id: exercise.id, name: localizedExerciseName(name, exercise.libraryId) };
  if (isKnownLibraryId(exercise.libraryId, customExercises)) normalized.libraryId = exercise.libraryId;
  return normalized;
}

export function normalizePlan(rawPlan, customExercises = []) {
  const rawDays = Array.isArray(rawPlan?.days) ? rawPlan.days : [];
  return {
    days: WEEKDAYS.map((_, index) => {
      const rawDay = rawDays[index] ?? {};
      const exercises = Array.isArray(rawDay.exercises) ? rawDay.exercises : [];
      return {
        name: typeof rawDay.name === "string" ? localizedDayName(sanitizeName(rawDay.name, NAME_MAX_LENGTH)) : "",
        exercises: exercises
          .filter((exercise) => isSafeId(exercise?.id) && typeof exercise.name === "string")
          .map((exercise) => normalizePlanExercise(exercise, customExercises)),
      };
    }),
  };
}

export function planExerciseFrom(libraryExercise) {
  return { id: createId(), name: libraryExercise.name, libraryId: libraryExercise.id };
}

export function createSamplePlan() {
  const plan = createEmptyPlan();
  for (const [dayIndex, day] of Object.entries(SAMPLE_PLAN)) {
    plan.days[dayIndex] = { name: day.name, exercises: day.exercises.map((libraryId) => planExerciseFrom(LIBRARY_BY_ID.get(libraryId))) };
  }
  return plan;
}

export function isPlanEmpty(plan) {
  return plan.days.every((day) => day.exercises.length === 0 && !day.name);
}

/** The next weekday after `fromDay` (wrapping around) that has exercises, or null for an empty plan. */
export function nextPlannedDay(plan, fromDay) {
  for (let offset = 1; offset <= plan.days.length; offset += 1) {
    const dayIndex = (fromDay + offset) % plan.days.length;
    if (plan.days[dayIndex].exercises.length > 0) return dayIndex;
  }
  return null;
}
