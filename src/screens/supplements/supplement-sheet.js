import { sheet } from "../../app/dom.js";
import { state } from "../../app/state.js";
import { SUPPLEMENT_TEMPLATES } from "../../data/supplement-templates.js";
import { t } from "../../i18n/i18n.js";
import { parseWaterGoal, WATER_GOAL_MAX_ML, WATER_GOAL_MIN_ML } from "../../model/hydration.js";
import { stockStatus, supplementStreak } from "../../model/supplement-log.js";
import { ALL_WEEKDAYS, doseUnit, MAX_SUPPLEMENTS, normalizeSupplement, validateSupplementDraft, withScheduleHistory } from "../../model/supplements.js";
import { deleteSupplementWithUndo, saveSupplementItems, saveWaterGoal } from "./supplement-actions.js";
import { renderIntakeHeatmap } from "./supplement-cards.js";
import { clearSupplementFieldError, readSupplementForm, refreshSupplementForm, renderSupplementForm, showSupplementErrors } from "./supplement-form.js";
import { categoryIcon, categoryLabel, describeStock, describeStreak } from "./supplement-labels.js";
import { ICONS } from "../../svg/icons.js";
import { closeSheet, renderSheetHeader, showSheet } from "../../ui/sheet.js";
import { showToast } from "../../ui/toast.js";
import { todayIso } from "../../utils/dates.js";
import { formatDecimalInput } from "../../utils/format.js";
import { createId } from "../../utils/ids.js";
import { escapeHtml } from "../../utils/text.js";

const ITEM_HISTORY_WEEKS = 8;

function emptyFormValues() {
  return { name: "", brand: "", category: "vitamin", amount: "", unit: "mg", times: ["morning"], weekdays: [...ALL_WEEKDAYS], tracksStock: false, packageSize: "", remaining: "", nutrient: "", note: "" };
}

function formValuesFromItem(item) {
  return {
    name: item.name,
    brand: item.brand,
    category: item.category,
    amount: formatDecimalInput(item.dose.amount),
    unit: item.dose.unit,
    times: item.times,
    weekdays: item.weekdays,
    tracksStock: Boolean(item.stock),
    packageSize: item.stock ? formatDecimalInput(item.stock.packageSize) : "",
    remaining: item.stock ? formatDecimalInput(item.stock.remaining) : "",
    nutrient: item.nutrient,
    note: item.note,
  };
}

function renderItemOverview(item) {
  const today = todayIso();
  const streak = supplementStreak(item, state.supplements.intakes, today);
  const { status } = stockStatus(item);
  return `
    <section class="panel-card item-overview" aria-label="${t("supplementSheet.overview")}">
      <dl class="item-facts">
        <div><dt>${t("supplementSheet.streak")}</dt><dd>${escapeHtml(describeStreak(streak.current))}</dd></div>
        <div><dt>${t("supplementSheet.best")}</dt><dd>${escapeHtml(describeStreak(streak.best))}</dd></div>
        <div class="${status === "low" || status === "empty" ? "is-alert" : ""}"><dt>${t("supplementSheet.stock")}</dt><dd>${escapeHtml(describeStock(item))}</dd></div>
      </dl>
      ${renderIntakeHeatmap(today, ITEM_HISTORY_WEEKS, item)}
    </section>`;
}

function renderFormSheet({ title, values, item = null, backAction = "" }) {
  sheet.innerHTML = `
    ${renderSheetHeader({ title, confirmAction: "save-supplement", confirmLabel: t("common.save"), backAction })}
    <div class="sheet-body supplement-form">
      ${item ? renderItemOverview(item) : ""}
      ${renderSupplementForm(values, { isEditing: Boolean(item) })}
    </div>`;
}

export function openNewSupplement(template = null) {
  const values = template
    ? { ...emptyFormValues(), name: template.name, category: template.category, unit: template.unit, times: template.times, nutrient: template.nutrient }
    : emptyFormValues();
  state.supplementDraft = { id: null };
  renderFormSheet({ title: template ? template.name : t("supplementSheet.new"), values, backAction: template ? "open-supplement-templates" : "" });
  showSheet();
  if (template) document.getElementById("supplement-amount")?.focus();
}

export function openSupplement(supplementId) {
  const item = state.supplements.items.find((candidate) => candidate.id === supplementId);
  if (!item) return;
  state.supplementDraft = { id: item.id };
  renderFormSheet({ title: item.name, values: formValuesFromItem(item), item });
  showSheet();
}

export function openSupplementTemplates() {
  state.supplementDraft = null;
  const rows = SUPPLEMENT_TEMPLATES.map((template) => `
    <button class="action-row" type="button" data-action="use-supplement-template" data-template="${template.id}">
      <span class="action-icon category-icon" aria-hidden="true">${categoryIcon(template.category)}</span>
      <span class="action-text">
        <span class="action-title">${escapeHtml(template.name)}</span>
        <span class="action-sub">${escapeHtml(t("supplementSheet.templateUnit", { category: categoryLabel(template.category), unit: doseUnit(template.unit).label }))}</span>
      </span>
      <span class="chevron" aria-hidden="true">${ICONS.chevron}</span>
    </button>`).join("");
  sheet.innerHTML = `
    ${renderSheetHeader({ title: t("supplementSheet.templates") })}
    <div class="sheet-body">
      <p class="sheet-context">${t("supplementSheet.templatesIntro")}</p>
      <div class="group">${rows}</div>
    </div>`;
  showSheet();
}

export function useSupplementTemplate(templateId) {
  const template = SUPPLEMENT_TEMPLATES.find((candidate) => candidate.id === templateId);
  if (template) openNewSupplement(template);
}

function itemFromForm(value) {
  const existing = state.supplements.items.find((candidate) => candidate.id === state.supplementDraft?.id);
  if (!existing) return normalizeSupplement({ id: createId(), createdOn: todayIso(), ...value });
  const edited = normalizeSupplement({ ...existing, ...value });
  return edited && withScheduleHistory(existing, edited, todayIso());
}

export function saveSupplement() {
  if (!state.supplementDraft) return;
  const result = validateSupplementDraft(readSupplementForm());
  if (result.errors) {
    showSupplementErrors(result.errors);
    return;
  }
  const isNew = !state.supplementDraft.id;
  if (isNew && state.supplements.items.length >= MAX_SUPPLEMENTS) {
    showToast(t("supplementSheet.limit", { max: MAX_SUPPLEMENTS }), { tone: "error" });
    return;
  }
  const item = itemFromForm(result.value);
  if (!item) {
    showToast(t("supplementSheet.saveFailed"), { tone: "error" });
    return;
  }
  const items = isNew ? [...state.supplements.items, item] : state.supplements.items.map((candidate) => (candidate.id === item.id ? item : candidate));
  if (!saveSupplementItems(items)) return;
  closeSheet();
  showToast(isNew ? t("common.created", { name: item.name }) : t("common.saved", { name: item.name }));
}

export function deleteOpenSupplement() {
  const supplementId = state.supplementDraft?.id;
  if (!supplementId) return;
  closeSheet();
  deleteSupplementWithUndo(supplementId);
}

export function toggleChip(chip) {
  chip.setAttribute("aria-pressed", String(chip.getAttribute("aria-pressed") !== "true"));
  clearSupplementFieldError(chip);
}

export function applyWeekdayPreset(days) {
  const selected = new Set(days.split(",").map(String));
  for (const chip of document.querySelectorAll("#supplement-weekdays [data-value]")) chip.setAttribute("aria-pressed", String(selected.has(chip.dataset.value)));
  clearSupplementFieldError(document.querySelector("#supplement-weekdays .chip"));
}

export function handleSupplementFormInput(event) {
  if (!state.supplementDraft || !event.target.closest(".supplement-form")) return;
  clearSupplementFieldError(event.target);
  refreshSupplementForm();
}

export function openWaterGoal() {
  state.supplementDraft = null;
  const goal = state.hydration.goalMl;
  sheet.innerHTML = `
    ${renderSheetHeader({ title: t("water.goalTitle"), confirmAction: "save-water-goal", confirmLabel: t("common.save") })}
    <div class="sheet-body">
      <p class="sheet-context">${t("water.goalIntro")}</p>
      <div class="group">
        <label class="form-row" for="water-goal-input" data-field="goal">
          <span class="form-label">${t("water.dailyGoal")}</span>
          <span class="input-with-unit">
            <input class="form-input" id="water-goal-input" value="${goal ?? ""}" inputmode="numeric" placeholder="${t("water.goalPlaceholder")}" autocomplete="off" enterkeyhint="done" aria-describedby="water-goal-error">
            <span class="input-unit">ml</span>
          </span>
        </label>
        <p class="field-error" id="water-goal-error" hidden></p>
      </div>
      <p class="note">${t("water.goalRange", { min: WATER_GOAL_MIN_ML, max: WATER_GOAL_MAX_ML })}</p>
      <div class="sheet-actions"><button class="button-filled" type="button" data-action="save-water-goal">${t("water.saveGoal")}</button></div>
    </div>`;
  showSheet();
  document.getElementById("water-goal-input").focus();
}

export function saveWaterGoalFromSheet() {
  const input = document.getElementById("water-goal-input");
  const error = document.getElementById("water-goal-error");
  if (!input) return;
  const parsed = parseWaterGoal(input.value);
  if (parsed.error) {
    error.hidden = false;
    error.innerHTML = `${ICONS.alert}<span>${escapeHtml(parsed.error)}</span>`;
    input.setAttribute("aria-invalid", "true");
    input.closest("[data-field]").classList.add("has-error");
    input.focus();
    return;
  }
  if (!saveWaterGoal(parsed.value)) return;
  closeSheet();
  showToast(parsed.value ? t("water.goalSaved") : t("water.goalRemoved"));
}
