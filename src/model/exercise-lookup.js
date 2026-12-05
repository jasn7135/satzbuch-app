// @ts-check
import { state } from "../app/state.js";
import { EXERCISES, LIBRARY_BY_ID } from "../data/exercises.js";
import { t } from "../i18n/i18n.js";
import { normalizeSearchText } from "../utils/text.js";

export const CUSTOM_GROUP_FILTER = "custom";

export function exerciseDisplayName(exerciseId, fallback) {
  const planned = state.plan.days.flatMap((day) => day.exercises).find((exercise) => exercise.id === exerciseId);
  return planned?.name || fallback || t("exercise.fallbackName");
}

const LIBRARY_BY_NAME = new Map([
  ...EXERCISES.flatMap((exercise) => exercise.aliases.map((alias) => /** @type {const} */ ([normalizeSearchText(alias), exercise]))),
  ...EXERCISES.map((exercise) => /** @type {const} */ ([normalizeSearchText(exercise.name), exercise])),
]);

export function customExerciseById(libraryId) {
  return state.customExercises.find((exercise) => exercise.id === libraryId) ?? null;
}

export function libraryExercise(libraryId) {
  return LIBRARY_BY_ID.get(libraryId) ?? customExerciseById(libraryId);
}

export function libraryExerciseByName(name) {
  const key = normalizeSearchText(name);
  return LIBRARY_BY_NAME.get(key) ?? state.customExercises.find((exercise) => normalizeSearchText(exercise.name) === key) ?? null;
}

export function exerciseInfo(planExercise) {
  return (planExercise.libraryId && libraryExercise(planExercise.libraryId)) || libraryExerciseByName(planExercise.name);
}

export function exerciseInfoForSession(exerciseId, fallbackName) {
  const planned = state.plan.days.flatMap((day) => day.exercises).find((exercise) => exercise.id === exerciseId);
  return planned ? exerciseInfo(planned) : libraryExerciseByName(fallbackName);
}

export function allLibraryExercises() {
  return [...EXERCISES, ...state.customExercises];
}
