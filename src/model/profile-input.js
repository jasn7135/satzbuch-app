// @ts-check
import { BODY_WEIGHT_MAX, BODY_WEIGHT_MIN, HEIGHT_MAX, HEIGHT_MIN } from "../config/limits.js";
import { MEASUREMENT_FIELDS } from "../config/options.js";
import { t } from "../i18n/i18n.js";
import { isValidBodyWeight, isValidHeight, isValidMeasurement } from "./profile.js";
import { parseNumber, roundToHundredths } from "../utils/numbers.js";

export function parseBodyWeight(text) {
  if (String(text).trim() === "") return { value: null };
  const kg = parseNumber(text);
  return isValidBodyWeight(kg) ? { value: roundToHundredths(kg) } : { error: t("body.error.weight", { min: BODY_WEIGHT_MIN, max: BODY_WEIGHT_MAX }) };
}

export function parseHeight(text) {
  if (String(text).trim() === "") return { value: null };
  const cm = Math.round(parseNumber(text) ?? Number.NaN);
  return isValidHeight(cm) ? { value: cm } : { error: t("body.error.height", { min: HEIGHT_MIN, max: HEIGHT_MAX }) };
}

export function parseMeasurement(field, text) {
  if (String(text).trim() === "") return { value: null };
  const cm = parseNumber(text);
  const bounds = MEASUREMENT_FIELDS[field];
  return cm !== null && isValidMeasurement(field, cm) ? { value: Math.round(cm * 10) / 10 } : { error: t("body.error.measurement", { label: bounds.label, min: bounds.min, max: bounds.max }) };
}

export function parseTargetWeight(text, current) {
  const parsed = parseBodyWeight(text);
  if (parsed.error || typeof parsed.value !== "number" || current.bodyWeight === null) return parsed;
  if (current.goal.type === "lose" && parsed.value >= current.bodyWeight) return { error: t("body.error.targetLose") };
  if (current.goal.type === "gain" && parsed.value <= current.bodyWeight) return { error: t("body.error.targetGain") };
  return parsed;
}
