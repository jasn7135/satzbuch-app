import { nutritionView } from "../../app/dom.js";
import { commitChanges, state } from "../../app/state.js";
import { CALORIE_GOAL_MAX, CALORIE_GOAL_MIN, PROTEIN_GOAL_MAX, PROTEIN_GOAL_MIN } from "../../config/limits.js";
import { GOAL_OPTIONS, MACROS } from "../../config/options.js";
import { t } from "../../i18n/i18n.js";
import { describeExpenditureSource, nutritionRecommendation } from "../../model/energy.js";
import { nutritionEntriesOn } from "../../model/nutrition-log.js";
import { compactNutritionEntries, compareEntriesByTime, isValidCalorieGoal, isValidProteinGoal, totalsOf } from "../../model/nutrition.js";
import { renderHome } from "../home.js";
import { renderMealPlanCard } from "./meal-plan-card.js";
import { describeCalorieBalance, describeEntryDetails, mealLabel } from "./nutrition-labels.js";
import { ICONS } from "../../svg/icons.js";
import { playAnimation } from "../../ui/animation.js";
import { renderCardMessage, renderInfoRow, renderMiniRing, renderProgressBar, setCardHtml } from "../../ui/components.js";
import { clearFieldError, showFieldError } from "../../ui/field-errors.js";
import { showToast } from "../../ui/toast.js";
import { addDays, parseIsoDate, todayIso, toIsoDate } from "../../utils/dates.js";
import { describeRelativeDay, formatInteger, formatNumber, formatWeeklyChange, fullDateFormat } from "../../utils/format.js";
import { parseWholeNumber, roundToStep } from "../../utils/numbers.js";
import { escapeHtml } from "../../utils/text.js";

const NUTRITION_HISTORY_DAYS = 365;
export const nutritionElements = {};

const GOAL_FIELDS = {
  kcal: { isValid: isValidCalorieGoal, error: t("nutrition.error.kcalGoal", { min: formatInteger(CALORIE_GOAL_MIN), max: formatInteger(CALORIE_GOAL_MAX) }) },
  protein: { isValid: isValidProteinGoal, error: t("nutrition.error.proteinGoal", { min: PROTEIN_GOAL_MIN, max: PROTEIN_GOAL_MAX }) },
};

function earliestNutritionDate() {
  return toIsoDate(addDays(new Date(), -NUTRITION_HISTORY_DAYS));
}

export function buildNutritionView() {
  nutritionView.innerHTML = `
    <h1 class="large-title">${t("tab.nutrition")}</h1>
    <div class="group date-switcher" role="group" aria-label="${t("nutrition.chooseDay")}">
      <button class="date-switcher-button" type="button" data-action="nutrition-previous-day" id="nutrition-previous-day" aria-label="${t("nutrition.previousDay")}">${ICONS.chevronLeft}</button>
      <p class="date-switcher-label" aria-live="polite">
        <span class="date-switcher-title" id="nutrition-day-title"></span>
        <span class="date-switcher-sub" id="nutrition-day-date"></span>
      </p>
      <button class="date-switcher-button" type="button" data-action="nutrition-next-day" id="nutrition-next-day" aria-label="${t("nutrition.nextDay")}">${ICONS.chevron}</button>
    </div>
    <section class="group nutrition-summary" id="nutrition-summary" aria-label="${t("nutrition.daySummary")}"></section>
    <h2 class="section-title">${t("nutrition.entries")}</h2>
    <section class="group has-leads" id="nutrition-entries" aria-label="${t("nutrition.entries")}"></section>
    <h2 class="section-title">${t("mealPlan.title")}</h2>
    <section class="group has-leads" id="meal-plan-card" aria-label="${t("mealPlan.title")}"></section>
    <div class="group food-library-link">
      <button class="action-row" type="button" data-action="open-custom-foods">
        <span class="action-icon" aria-hidden="true">${ICONS.nutrition}</span>
        <span class="action-text"><span class="action-title">${t("customFood.listTitle")}</span><span class="action-sub" id="custom-food-count"></span></span>
        <span class="chevron" aria-hidden="true">${ICONS.chevron}</span>
      </button>
    </div>
    <h2 class="section-title">${t("nutrition.dailyGoals")}</h2>
    <div class="group">
      <label class="form-row" for="goal-kcal">
        <span class="form-label">${t("entry.calories")}</span>
        <span class="input-with-unit">
          <input class="form-input" id="goal-kcal" data-goal-field="kcal" inputmode="numeric" placeholder="${t("nutrition.noGoal")}" autocomplete="off" enterkeyhint="done">
          <span class="input-unit">kcal</span>
        </span>
      </label>
      <label class="form-row" for="goal-protein">
        <span class="form-label">${t("macro.protein")}</span>
        <span class="input-with-unit">
          <input class="form-input" id="goal-protein" data-goal-field="protein" inputmode="numeric" placeholder="${t("nutrition.noGoal")}" autocomplete="off" enterkeyhint="done">
          <span class="input-unit">g</span>
        </span>
      </label>
    </div>
    <div id="nutrition-guidance"></div>`;
  Object.assign(nutritionElements, {
    previousDay: document.getElementById("nutrition-previous-day"),
    nextDay: document.getElementById("nutrition-next-day"),
    dayTitle: document.getElementById("nutrition-day-title"),
    dayDate: document.getElementById("nutrition-day-date"),
    summary: document.getElementById("nutrition-summary"),
    entries: document.getElementById("nutrition-entries"),
    mealPlan: document.getElementById("meal-plan-card"),
    customFoodCount: document.getElementById("custom-food-count"),
    goalInputs: [...nutritionView.querySelectorAll("[data-goal-field]")],
    guidance: document.getElementById("nutrition-guidance"),
  });
}

export function renderCalorieRing(kcal, goal) {
  if (!goal) return renderMiniRing({ fraction: 0, label: "kcal", ariaLabel: t("nutrition.noCalorieGoal") });
  const percent = Math.round((kcal / goal) * 100);
  return renderMiniRing({ fraction: kcal / goal, label: `${percent} %`, ariaLabel: t("nutrition.ringAria", { percent }) });
}

function renderMacroRow(macro, grams) {
  const goal = macro.key === "protein" ? state.nutrition.goals.protein : null;
  const goalText = goal ? `<span class="macro-goal"> / ${formatInteger(goal)} g</span>` : "";
  return `
    <li class="macro-row">
      <span class="macro-label">${macro.label}</span>
      <span class="macro-value">${formatNumber(grams)} g${goalText}</span>
      ${goal ? renderProgressBar(grams / goal) : ""}
    </li>`;
}

function renderNutritionSummary(totals) {
  const goal = state.nutrition.goals.kcal;
  return `
    <div class="today-main">
      ${renderCalorieRing(totals.kcal, goal)}
      <div class="today-text">
        <p class="today-title">${formatInteger(totals.kcal)} kcal</p>
        <p class="today-meta">${escapeHtml(goal ? describeCalorieBalance(totals.kcal, goal) : t("nutrition.noCalorieGoal"))}</p>
      </div>
    </div>
    <ul class="macro-list">${MACROS.map((macro) => renderMacroRow(macro, totals[macro.key])).join("")}</ul>
    <button class="button-filled" type="button" data-action="add-nutrition-entry">${t("home.addEntry")}</button>`;
}

function renderDayTotalRow(entry) {
  return `
    <div class="entry-row">
      <span class="entry-lead" aria-hidden="true"></span>
      <span class="entry-text">
        <span class="entry-title">${t("nutrition.dayTotal")}</span>
        <span class="entry-sub">${escapeHtml(describeEntryDetails(entry))}</span>
      </span>
      <span class="entry-value">${formatInteger(entry.kcal)} kcal</span>
    </div>`;
}

function renderEntryRow(entry) {
  if (entry.isDayTotal) return renderDayTotalRow(entry);
  return `
    <button class="entry-row" type="button" data-action="edit-nutrition-entry" data-id="${escapeHtml(entry.id)}">
      <span class="entry-lead">${escapeHtml(entry.time)}</span>
      <span class="entry-text">
        <span class="entry-title">${escapeHtml(entry.name || mealLabel(entry.time))}</span>
        <span class="entry-sub">${escapeHtml(describeEntryDetails(entry))}</span>
      </span>
      <span class="entry-value">${formatInteger(entry.kcal)} kcal</span>
      <span class="chevron" aria-hidden="true">${ICONS.chevron}</span>
    </button>`;
}

function renderNutritionEntries(entries) {
  if (entries.length === 0) {
    return renderCardMessage(state.nutritionDate === todayIso() ? t("nutrition.emptyToday") : t("nutrition.emptyDay"));
  }
  return entries.map(renderEntryRow).join("");
}

function describeGoalForGuidance(recommendation) {
  const goalType = state.profile.goal.type;
  if (!goalType) return t("nutrition.guidance.noGoal");
  if (recommendation.goalType === "maintain" && goalType !== "maintain") return t("nutrition.guidance.reached");
  const label = GOAL_OPTIONS.find((option) => option.value === goalType).label;
  return recommendation.weeklyChange === 0 ? label : `${label}, ${formatWeeklyChange(recommendation.weeklyChange)}`;
}

function renderGuidanceRows(recommendation) {
  const rows = [];
  const { expenditure, protein } = recommendation;
  if (expenditure) {
    rows.push(renderInfoRow(t("body.totalEnergy"), t("common.approx", { value: `${formatInteger(roundToStep(expenditure.value, 10))} kcal` })));
    rows.push(renderInfoRow(t("profile.goal"), describeGoalForGuidance(recommendation)));
    rows.push(renderInfoRow(t("entry.calories"), `${formatInteger(recommendation.kcal)} kcal`));
  }
  if (protein) {
    rows.push(renderInfoRow(t("macro.protein"), `${formatInteger(protein.suggested)} g (${protein.low}–${protein.high} g)`));
    rows.push(renderInfoRow(t("macro.fat"), t("nutrition.guidance.atLeast", { value: `${formatInteger(recommendation.fat)} g` })));
  }
  if (recommendation.carbs !== null) rows.push(renderInfoRow(t("macro.carbs"), t("common.approx", { value: `${formatInteger(recommendation.carbs)} g` })));
  return rows.join("");
}

function describeGuidanceNotes(recommendation) {
  const notes = [];
  if (recommendation.expenditure) notes.push(`${describeExpenditureSource(recommendation.expenditure)}.`);
  else notes.push(t("nutrition.guidance.missing"));
  if (recommendation.isFloored) notes.push(t("nutrition.guidance.floored"));
  notes.push(t("nutrition.guidance.where"));
  return notes.join(" ");
}

function renderNutritionGuidance() {
  const recommendation = nutritionRecommendation();
  if (!recommendation) {
    return `<p class="note">${t("nutrition.guidance.empty")}</p>`;
  }
  return `
    <h2 class="section-title">${t("nutrition.guidance.title")}</h2>
    <div class="group">
      ${renderGuidanceRows(recommendation)}
      <div class="card-actions"><button class="button-tinted" type="button" data-action="apply-nutrition-guidance">${t("nutrition.guidance.apply")}</button></div>
    </div>
    <p class="note">${escapeHtml(describeGuidanceNotes(recommendation))}</p>`;
}

function syncNutritionGoalInputs() {
  for (const input of nutritionElements.goalInputs) {
    if (document.activeElement === input) continue;
    input.value = state.nutrition.goals[input.dataset.goalField] ?? "";
  }
}

function updateDateSwitcher() {
  const date = parseIsoDate(state.nutritionDate);
  nutritionElements.dayTitle.textContent = describeRelativeDay(state.nutritionDate);
  nutritionElements.dayDate.textContent = fullDateFormat.format(date);
  nutritionElements.nextDay.disabled = state.nutritionDate >= todayIso();
  nutritionElements.previousDay.disabled = state.nutritionDate <= earliestNutritionDate();
}

function describeCustomFoodCount() {
  const count = state.customFoods.length;
  return count === 0 ? t("nutrition.customFoodsHint") : t("nutrition.customFoodsCount", { count });
}

export function renderNutrition() {
  const entries = nutritionEntriesOn(state.nutritionDate);
  updateDateSwitcher();
  setCardHtml(nutritionElements.summary, renderNutritionSummary(totalsOf(entries)));
  setCardHtml(nutritionElements.entries, renderNutritionEntries(entries));
  setCardHtml(nutritionElements.mealPlan, renderMealPlanCard(state.nutritionDate));
  nutritionElements.customFoodCount.textContent = describeCustomFoodCount();
  syncNutritionGoalInputs();
  setCardHtml(nutritionElements.guidance, renderNutritionGuidance());
}

export function shiftNutritionDate(days) {
  const nextDate = toIsoDate(addDays(parseIsoDate(state.nutritionDate), days));
  if (nextDate > todayIso() || nextDate < earliestNutritionDate()) return;
  state.nutritionDate = nextDate;
  renderNutrition();
  const animation = days > 0 ? "slide-in-from-right" : "slide-in-from-left";
  playAnimation(nutritionElements.summary, animation);
  playAnimation(nutritionElements.entries, animation);
}

function setNutritionGoals(goals) {
  const isSaved = commitChanges({ nutrition: { ...state.nutrition, goals: { ...state.nutrition.goals, ...goals } } });
  renderNutrition();
  return isSaved;
}

function updateNutritionGoal(input) {
  const key = input.dataset.goalField;
  const field = GOAL_FIELDS[key];
  if (!field) return;
  const text = input.value.trim();
  const value = text === "" ? null : parseWholeNumber(text);
  if (value !== null && !field.isValid(value)) {
    input.value = state.nutrition.goals[key] ?? "";
    showFieldError(input, field.error);
    return;
  }
  clearFieldError(input);
  if (value === state.nutrition.goals[key]) return;
  setNutritionGoals({ [key]: value });
}

export function applyNutritionGuidance() {
  const recommendation = nutritionRecommendation();
  const goals = {};
  if (isValidCalorieGoal(recommendation?.kcal)) goals.kcal = recommendation.kcal;
  if (isValidProteinGoal(recommendation?.protein?.suggested)) goals.protein = recommendation.protein.suggested;
  if (Object.keys(goals).length === 0) return;
  if (setNutritionGoals(goals)) showToast(t("nutrition.guidanceApplied"));
}

/** Stores the new entry list. Returns false if the browser refused to store it. */
export function replaceNutritionEntries(entries) {
  return commitChanges({ nutrition: { ...state.nutrition, entries: compactNutritionEntries([...entries].sort(compareEntriesByTime)) } });
}

export function renderAfterNutritionChange() {
  renderNutrition();
  if (state.activeTab === "home") renderHome();
}

export function handleNutritionChange(event) {
  if (event.target.dataset.goalField) updateNutritionGoal(event.target);
}
