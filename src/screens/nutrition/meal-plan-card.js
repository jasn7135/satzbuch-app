import { state } from "../../app/state.js";
import { t } from "../../i18n/i18n.js";
import { entryFromPlanItem, itemsInMealOrder, MEALS } from "../../model/meal-plan.js";
import { nutritionEntriesOn } from "../../model/nutrition-log.js";
import { describeEntryDetails } from "./nutrition-labels.js";
import { renderAfterNutritionChange, replaceNutritionEntries } from "./nutrition-screen.js";
import { ICONS } from "../../svg/icons.js";
import { renderCardMessage } from "../../ui/components.js";
import { showToast } from "../../ui/toast.js";
import { parseIsoDate, WEEKDAYS, weekdayIndex } from "../../utils/dates.js";
import { formatInteger } from "../../utils/format.js";
import { escapeHtml } from "../../utils/text.js";

function plannedItemsOn(isoDate) {
  return itemsInMealOrder(state.mealPlan.days[weekdayIndex(parseIsoDate(isoDate))]);
}

function loggedPlanItemIds(isoDate) {
  return new Set(nutritionEntriesOn(isoDate).map((entry) => entry.planItemId).filter(Boolean));
}

function renderLogControl(item, isLogged) {
  if (isLogged) return `<span class="plan-log-button is-logged" role="img" aria-label="${t("mealPlan.logged")}">${ICONS.check}</span>`;
  return `<button class="plan-log-button" type="button" data-action="log-meal-plan-item" data-id="${escapeHtml(item.id)}" aria-label="${escapeHtml(t("mealPlan.logItem", { name: item.name }))}">${ICONS.plus}</button>`;
}

function renderPlannedItemRow(item, isLogged) {
  const meal = MEALS.find((candidate) => candidate.id === item.meal);
  return `
    <div class="entry-row plan-row${isLogged ? " is-logged" : ""}">
      <span class="entry-lead">${meal.time}</span>
      <span class="entry-text">
        <span class="entry-title">${escapeHtml(item.name)}</span>
        <span class="entry-sub">${escapeHtml([meal.label, describeEntryDetails(item)].join(" · "))}</span>
      </span>
      <span class="entry-value">${formatInteger(item.kcal)} kcal</span>
      ${renderLogControl(item, isLogged)}
    </div>`;
}

function renderEmptyPlanDay(isoDate) {
  const hasAnyPlan = state.mealPlan.days.some((items) => items.length > 0);
  const weekday = WEEKDAYS[weekdayIndex(parseIsoDate(isoDate))];
  const text = hasAnyPlan
    ? t("mealPlan.nothingPlanned", { weekday })
    : t("mealPlan.intro");
  return `
    ${renderCardMessage(text)}
    <div class="card-actions"><button class="button-tinted" type="button" data-action="open-meal-plan">${hasAnyPlan ? t("mealPlan.edit") : t("mealPlan.create")}</button></div>`;
}

/** The meal plan of the weekday of `isoDate`, with one-tap logging for every item not yet logged that day. */
export function renderMealPlanCard(isoDate) {
  const items = plannedItemsOn(isoDate);
  if (items.length === 0) return renderEmptyPlanDay(isoDate);
  const logged = loggedPlanItemIds(isoDate);
  const openCount = items.filter((item) => !logged.has(item.id)).length;
  const logAllButton = openCount > 0 ? `<button class="button-tinted" type="button" data-action="log-all-meal-plan-items">${openCount === items.length ? t("mealPlan.logAll") : t("mealPlan.logRemaining", { count: openCount })}</button>` : "";
  return `
    ${items.map((item) => renderPlannedItemRow(item, logged.has(item.id))).join("")}
    <div class="card-actions">
      ${logAllButton}
      <button class="button-plain" type="button" data-action="open-meal-plan">${t("mealPlan.edit")}</button>
    </div>`;
}

function logItems(items) {
  const entries = items.map((item) => entryFromPlanItem(item, state.nutritionDate));
  if (!replaceNutritionEntries([...state.nutrition.entries, ...entries])) return false;
  renderAfterNutritionChange();
  return true;
}

export function logPlannedItem(itemId) {
  const logged = loggedPlanItemIds(state.nutritionDate);
  const item = plannedItemsOn(state.nutritionDate).find((candidate) => candidate.id === itemId);
  if (!item || logged.has(item.id)) return;
  if (logItems([item])) showToast(t("mealPlan.itemLogged", { name: item.name }));
}

export function logAllPlannedItems() {
  const logged = loggedPlanItemIds(state.nutritionDate);
  const open = plannedItemsOn(state.nutritionDate).filter((item) => !logged.has(item.id));
  if (open.length === 0) return;
  if (!logItems(open)) return;
  showToast(open.length === 1 ? t("mealPlan.itemLogged", { name: open[0].name }) : t("mealPlan.itemsLogged", { count: open.length }));
}
