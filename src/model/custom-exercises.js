// @ts-check
import { EXERCISE_NAME_MAX_LENGTH } from "../config/limits.js";
import { GROUP_LABELS } from "../data/exercises.js";
import { uniqueMuscles } from "./muscles.js";
import { isSafeId } from "../utils/ids.js";
import { sanitizeName } from "../utils/text.js";

export const MAX_CUSTOM_EXERCISES = 200;
export const CUSTOM_ID_PREFIX = "custom-";

export function normalizeCustomExercises(rawExercises) {
  if (!Array.isArray(rawExercises)) return [];
  const byId = new Map();
  for (const raw of rawExercises) {
    const isValidId = isSafeId(raw?.id) && raw.id.startsWith(CUSTOM_ID_PREFIX);
    const name = typeof raw?.name === "string" ? sanitizeName(raw.name, EXERCISE_NAME_MAX_LENGTH) : "";
    if (!isValidId || !name || !Object.hasOwn(GROUP_LABELS, raw.group)) continue;
    const primary = uniqueMuscles(raw.primary);
    byId.set(raw.id, { id: raw.id, name, group: raw.group, equipment: "", primary, secondary: uniqueMuscles(raw.secondary, primary), aliases: [], isCustom: true });
  }
  return [...byId.values()].slice(-MAX_CUSTOM_EXERCISES);
}
