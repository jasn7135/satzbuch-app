import { sheet } from "../../app/dom.js";
import { commitChanges, state } from "../../app/state.js";
import { FOOD_NAME_MAX_LENGTH, MAX_ENTRY_GRAMS } from "../../config/limits.js";
import { MACROS } from "../../config/options.js";
import {
  CUSTOM_FOOD_ID_PREFIX, customFoodNamed, isValidGramsPer100Grams, isValidKcalPer100Grams, MAX_CUSTOM_FOODS, MAX_KCAL_PER_100_GRAMS,
  normalizeCustomFood, normalizeCustomFoods, PORTION_LABEL_MAX_LENGTH,
} from "../../model/custom-foods.js";
import { currentLocale, t } from "../../i18n/i18n.js";
import { isValidEntryGrams } from "../../model/nutrition.js";
import { returnToEntryForm } from "./food-entry-sheet.js";
import { describeEntryMacros } from "./nutrition-labels.js";
import { renderNutrition } from "./nutrition-screen.js";
import { ICONS } from "../../svg/icons.js";
import { playAnimation } from "../../ui/animation.js";
import { renderCardMessage } from "../../ui/components.js";
import { showFormError } from "../../ui/field-errors.js";
import { renderSheetHeader, showSheet } from "../../ui/sheet.js";
import { showToast } from "../../ui/toast.js";
import { formatInteger, formatOptionalGrams } from "../../utils/format.js";
import { createId } from "../../utils/ids.js";
import { sum, parseNumber, parseWholeNumber } from "../../utils/numbers.js";
import { escapeHtml, sanitizeName } from "../../utils/text.js";

function describePer100(food) {
  const hasMacros = MACROS.some((macro) => food.per100[macro.key] > 0);
  const macros = hasMacros ? ` · ${describeEntryMacros(food.per100)}` : "";
  return t("customFood.per100", { kcal: formatInteger(food.per100.kcal), macros });
}

function renderCustomFoodRow(food) {
  return `
    <button class="entry-row" type="button" data-action="edit-custom-food" data-id="${escapeHtml(food.id)}">
      <span class="entry-text">
        <span class="entry-title">${escapeHtml(food.name)}</span>
        <span class="entry-sub">${escapeHtml(describePer100(food))}</span>
      </span>
      <span class="chevron" aria-hidden="true">${ICONS.chevron}</span>
    </button>`;
}

function renderCustomFoodList() {
  const foods = [...state.customFoods].sort((first, second) => first.name.localeCompare(second.name, currentLocale()));
  const list = foods.length
    ? `<div class="group">${foods.map(renderCustomFoodRow).join("")}</div>`
    : `<div class="group">${renderCardMessage(t("customFood.empty"))}</div>`;
  sheet.innerHTML = `
    ${renderSheetHeader({ title: t("customFood.listTitle") })}
    <div class="sheet-body">
      ${list}
      <div class="sheet-actions"><button class="button-filled" type="button" data-action="new-custom-food">${t("customFood.new")}</button></div>
    </div>`;
}

export function openCustomFoods() {
  state.customFoodDraft = null;
  renderCustomFoodList();
  showSheet();
}

function renderTextField(id, label, value, maxLength, placeholder) {
  return `
    <label class="form-row" for="${id}">
      <span class="form-label">${label}</span>
      <input class="form-input" id="${id}" value="${escapeHtml(value)}" placeholder="${placeholder}" maxlength="${maxLength}" autocomplete="off" enterkeyhint="done">
    </label>`;
}

function renderNumberField(id, label, unit, value, inputMode) {
  return `
    <label class="form-row" for="${id}">
      <span class="form-label">${label}</span>
      <span class="input-with-unit">
        <input class="form-input" id="${id}" value="${escapeHtml(value)}" inputmode="${inputMode}" placeholder="0" autocomplete="off" enterkeyhint="done">
        <span class="input-unit">${unit}</span>
      </span>
    </label>`;
}

function renderCustomFoodForm(food, name) {
  const per100 = food?.per100;
  const macroFields = MACROS.map((macro) => renderNumberField(`custom-food-${macro.key}`, macro.label, "g", per100 ? formatOptionalGrams(per100[macro.key]) : "", "decimal")).join("");
  const deleteButton = food ? `<button class="button-destructive" type="button" data-action="delete-custom-food">${t("customFood.delete")}</button>` : "";
  sheet.innerHTML = `
    ${renderSheetHeader({ title: food ? t("customFood.edit") : t("customFood.new"), confirmAction: "save-custom-food", confirmLabel: t("customFood.save"), backAction: "custom-food-back" })}
    <div class="sheet-body">
      <div class="group">${renderTextField("custom-food-name", t("common.name"), food?.name ?? name, FOOD_NAME_MAX_LENGTH, t("common.required"))}</div>
      <p class="group-label">${t("customFood.per100Title")}</p>
      <div class="group">
        ${renderNumberField("custom-food-kcal", t("entry.calories"), "kcal", per100 ? per100.kcal : "", "numeric")}
        ${macroFields}
      </div>
      <p class="group-label">${t("customFood.portionTitle")}</p>
      <div class="group">
        ${renderTextField("custom-food-portion-label", t("customFood.portionLabel"), food?.portion?.label ?? "", PORTION_LABEL_MAX_LENGTH, t("customFood.portionPlaceholder"))}
        ${renderNumberField("custom-food-portion-grams", t("entry.amount"), "g", food?.portion?.grams ?? "", "numeric")}
      </div>
      <p class="note">${t("customFood.note")}</p>
      <div class="sheet-actions">${deleteButton}</div>
    </div>`;
}

/** Opens the custom food form; `returnTo` is "list" or "entry" (the nutrition entry form that is waiting for the food). */
export function openCustomFoodForm({ foodId = null, name = "", returnTo }) {
  const food = foodId ? state.customFoods.find((candidate) => candidate.id === foodId) ?? null : null;
  state.customFoodDraft = { id: food?.id ?? null, returnTo, isConfirmingDelete: false };
  renderCustomFoodForm(food, sanitizeName(name, FOOD_NAME_MAX_LENGTH));
  playAnimation(sheet.querySelector(".sheet-body"), "slide-in-from-right");
}

function readPer100Grams(id, label) {
  const text = document.getElementById(id).value.trim();
  if (text === "") return { value: 0 };
  const grams = parseNumber(text);
  return isValidGramsPer100Grams(grams) ? { value: Math.round(grams * 10) / 10 } : { error: t("customFood.error.per100", { label }), field: id };
}

function readPortion() {
  const label = sanitizeName(document.getElementById("custom-food-portion-label").value, PORTION_LABEL_MAX_LENGTH);
  const gramsText = document.getElementById("custom-food-portion-grams").value.trim();
  if (!label && gramsText === "") return { portion: null };
  const grams = parseWholeNumber(gramsText);
  if (!label) return { error: t("customFood.error.portion", { max: formatInteger(MAX_ENTRY_GRAMS) }), field: "custom-food-portion-label" };
  if (!isValidEntryGrams(grams)) return { error: t("customFood.error.portion", { max: formatInteger(MAX_ENTRY_GRAMS) }), field: "custom-food-portion-grams" };
  return { portion: { label, grams } };
}

function readCustomFoodForm() {
  const name = sanitizeName(document.getElementById("custom-food-name").value, FOOD_NAME_MAX_LENGTH);
  if (!name) return { error: t("customFood.error.name"), field: "custom-food-name" };
  const kcal = parseWholeNumber(document.getElementById("custom-food-kcal").value);
  if (!isValidKcalPer100Grams(kcal)) return { error: t("customFood.error.kcal", { max: MAX_KCAL_PER_100_GRAMS }), field: "custom-food-kcal" };
  const per100 = { kcal };
  for (const macro of MACROS) {
    const result = readPer100Grams(`custom-food-${macro.key}`, macro.label);
    if (result.error) return result;
    per100[macro.key] = result.value;
  }
  if (sum(MACROS.map((macro) => per100[macro.key])) > 100) return { error: t("customFood.error.macros"), field: `custom-food-${MACROS[0].key}` };
  const portion = readPortion();
  if (portion.error) return portion;
  return { fields: { name, per100, portion: portion.portion } };
}

function describeSaveError(fields, draft) {
  if (customFoodNamed(state.customFoods, fields.name, draft.id)) return { error: t("customFood.error.exists", { name: fields.name }), field: "custom-food-name" };
  if (!draft.id && state.customFoods.length >= MAX_CUSTOM_FOODS) return { error: t("customFood.error.limit", { max: MAX_CUSTOM_FOODS }), field: "custom-food-name" };
  return null;
}

export function saveCustomFood() {
  const draft = state.customFoodDraft;
  if (!draft) return;
  const form = readCustomFoodForm();
  const problem = form.error ? form : describeSaveError(form.fields, draft);
  if (problem) {
    showFormError(problem.field, problem.error);
    return;
  }
  const food = normalizeCustomFood({ id: draft.id ?? `${CUSTOM_FOOD_ID_PREFIX}${createId()}`, ...form.fields });
  if (!food) {
    showToast(t("customFood.error.save"));
    return;
  }
  const isNew = !state.customFoods.some((existing) => existing.id === food.id);
  if (!commitChanges({ customFoods: normalizeCustomFoods(isNew ? [...state.customFoods, food] : state.customFoods.map((existing) => (existing.id === food.id ? food : existing))) })) return;
  renderNutrition();
  leaveCustomFoodForm(food);
  showToast(isNew ? t("common.created", { name: food.name }) : t("common.saved", { name: food.name }));
}

export function deleteCustomFood(button) {
  const draft = state.customFoodDraft;
  if (!draft?.id) return;
  if (!draft.isConfirmingDelete) {
    draft.isConfirmingDelete = true;
    button.textContent = t("common.tapAgainToDelete");
    return;
  }
  if (!commitChanges({ customFoods: state.customFoods.filter((food) => food.id !== draft.id) })) return;
  renderNutrition();
  leaveCustomFoodForm();
  showToast(t("customFood.deleted"));
}

/** Leaves the form towards where it was opened from; `food` is handed to a waiting entry form. */
export function leaveCustomFoodForm(food = null) {
  const draft = state.customFoodDraft;
  if (!draft) return;
  state.customFoodDraft = null;
  if (draft.returnTo === "entry") {
    returnToEntryForm(food);
    return;
  }
  renderCustomFoodList();
  playAnimation(sheet.querySelector(".sheet-body"), "slide-in-from-left");
}
