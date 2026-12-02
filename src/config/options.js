import { t } from "../i18n/i18n.js";

export const SEX_OPTIONS = [
  { value: "", label: t("option.notSpecified") },
  { value: "male", label: t("option.sex.male") },
  { value: "female", label: t("option.sex.female") },
];

export const EXPERIENCE_OPTIONS = [
  { value: "", label: t("option.notSpecified") },
  { value: "beginner", label: t("option.experience.beginner") },
  { value: "intermediate", label: t("option.experience.intermediate") },
  { value: "advanced", label: t("option.experience.advanced") },
];

export const MACROS = [
  { key: "protein", label: t("macro.protein"), shortLabel: t("macro.protein.short"), kcalPerGram: 4 },
  { key: "carbs", label: t("macro.carbs"), shortLabel: t("macro.carbs.short"), kcalPerGram: 4 },
  { key: "fat", label: t("macro.fat"), shortLabel: t("macro.fat.short"), kcalPerGram: 9 },
];

export const ACTIVITY_OPTIONS = [
  { value: "", label: t("option.notSpecified"), factor: 1.5 },
  { value: "sitting", label: t("option.activity.sitting"), factor: 1.4 },
  { value: "mixed", label: t("option.activity.mixed"), factor: 1.55 },
  { value: "standing", label: t("option.activity.standing"), factor: 1.7 },
  { value: "physical", label: t("option.activity.physical"), factor: 1.9 },
];

export const GOAL_OPTIONS = [
  { value: "", label: t("option.goal.none") },
  { value: "lose", label: t("option.goal.lose") },
  { value: "maintain", label: t("option.goal.maintain") },
  { value: "gain", label: t("option.goal.gain") },
];

export const PACE_OPTIONS = [
  { value: "slow", label: t("option.pace.slow"), factor: 0.5 },
  { value: "steady", label: t("option.pace.steady"), factor: 1 },
  { value: "fast", label: t("option.pace.fast"), factor: 1.5 },
];

export const MEASUREMENT_FIELDS = {
  waist: { label: t("measurement.waist"), min: 40, max: 200 },
  neck: { label: t("measurement.neck"), min: 20, max: 70 },
  hip: { label: t("measurement.hip"), min: 50, max: 200 },
};

export function isOptionValue(options, value) {
  return options.some((option) => option.value === value);
}

export function optionOf(options, value) {
  return options.find((option) => option.value === value) ?? options[0];
}
