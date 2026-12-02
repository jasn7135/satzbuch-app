import { ADULT_UPPER_LIMITS, UPPER_LIMIT_SOURCE } from "../../data/upper-limits.js";
import { t } from "../../i18n/i18n.js";
import { stockUnitLabel } from "../../model/supplement-log.js";
import { DOSE_UNITS, INTAKE_TIMES, SUPPLEMENT_BRAND_MAX_LENGTH, SUPPLEMENT_CATEGORIES, SUPPLEMENT_NAME_MAX_LENGTH, SUPPLEMENT_NOTE_MAX_LENGTH } from "../../model/supplements.js";
import { upperLimitCheck } from "../../model/upper-limit.js";
import { ICONS } from "../../svg/icons.js";
import { renderMenuSelect } from "../../ui/forms.js";
import { WEEKDAY_LABELS, WEEKDAYS } from "../../utils/dates.js";
import { formatNumber } from "../../utils/format.js";
import { parseLocaleDecimal } from "../../utils/numbers.js";
import { escapeHtml } from "../../utils/text.js";

const FIELD_IDS = {
  name: "supplement-name",
  brand: "supplement-brand",
  category: "supplement-category",
  amount: "supplement-amount",
  unit: "supplement-unit",
  times: "supplement-times",
  weekdays: "supplement-weekdays",
  tracksStock: "supplement-tracks-stock",
  packageSize: "supplement-package-size",
  remaining: "supplement-remaining",
  nutrient: "supplement-nutrient",
  note: "supplement-note",
};

const NUTRIENT_OPTIONS = [
  { value: "", label: t("supplementForm.noNutrient") },
  ...Object.entries(ADULT_UPPER_LIMITS).map(([value, limit]) => ({ value, label: limit.label })),
];

const LIMIT_UNIT_LABELS = { ug: "µg", mg: "mg" };
const WEEKDAY_PRESETS = [
  { label: t("supplementForm.daily"), days: [0, 1, 2, 3, 4, 5, 6] },
  { label: t("supplementForm.weekdays"), days: [0, 1, 2, 3, 4] },
];

function errorId(field) {
  return `${FIELD_IDS[field]}-error`;
}

function renderFieldError(field) {
  return `<p class="field-error" id="${errorId(field)}" hidden></p>`;
}

function renderTextField({ field, label, value, maxLength, placeholder, hint = "" }) {
  const describedBy = [hint ? `${FIELD_IDS[field]}-hint` : "", errorId(field)].filter(Boolean).join(" ");
  return `
    <div class="field-stack" data-field="${field}">
      <label class="form-label" for="${FIELD_IDS[field]}">${label}</label>
      <input class="field-input" id="${FIELD_IDS[field]}" value="${escapeHtml(value)}" maxlength="${maxLength}" placeholder="${escapeHtml(placeholder)}" autocomplete="off" enterkeyhint="next" aria-describedby="${describedBy}">
      ${hint ? `<p class="field-hint" id="${FIELD_IDS[field]}-hint">${hint}</p>` : ""}
    </div>
    ${renderFieldError(field)}`;
}

function renderToggleChips({ field, labelId, options, selected }) {
  const chips = options.map((option) => `
    <button class="chip" type="button" data-action="toggle-chip" data-value="${option.value}" aria-pressed="${selected.includes(option.value)}"${option.ariaLabel ? ` aria-label="${option.ariaLabel}"` : ""}>${option.label}</button>`).join("");
  return `<div class="chip-grid" id="${FIELD_IDS[field]}" role="group" aria-labelledby="${labelId}" aria-describedby="${errorId(field)}">${chips}</div>`;
}

function renderStockFields(values) {
  const unit = escapeHtml(stockUnitLabel({ dose: { amount: 1, unit: values.unit } }));
  return `
    <div id="supplement-stock-fields"${values.tracksStock ? "" : " hidden"}>
      <label class="form-row" for="${FIELD_IDS.packageSize}" data-field="packageSize">
        <span class="form-label">${t("supplementForm.packageSize")}</span>
        <span class="input-with-unit">
          <input class="form-input" id="${FIELD_IDS.packageSize}" value="${escapeHtml(values.packageSize)}" inputmode="decimal" placeholder="${t("supplementForm.packagePlaceholder")}" autocomplete="off" enterkeyhint="next" aria-describedby="${errorId("packageSize")}">
          <span class="input-unit" data-stock-unit>${unit}</span>
        </span>
      </label>
      ${renderFieldError("packageSize")}
      <label class="form-row" for="${FIELD_IDS.remaining}" data-field="remaining">
        <span class="form-label">${t("supplementForm.remaining")}</span>
        <span class="input-with-unit">
          <input class="form-input" id="${FIELD_IDS.remaining}" value="${escapeHtml(values.remaining)}" inputmode="decimal" placeholder="${t("supplementForm.remainingPlaceholder")}" autocomplete="off" enterkeyhint="done" aria-describedby="${errorId("remaining")}">
          <span class="input-unit" data-stock-unit>${unit}</span>
        </span>
      </label>
      ${renderFieldError("remaining")}
    </div>`;
}

/** The whole form. `values` holds raw form text, as typed or prefilled. */
export function renderSupplementForm(values, { isEditing }) {
  const timeOptions = INTAKE_TIMES.map((time) => ({ value: time.value, label: time.label }));
  const weekdayOptions = WEEKDAY_LABELS.map((label, index) => ({ value: String(index), label, ariaLabel: WEEKDAYS[index] }));
  const presets = WEEKDAY_PRESETS.map((preset) => `<button class="text-button" type="button" data-action="preset-weekdays" data-days="${preset.days.join(",")}">${preset.label}</button>`).join("");
  return `
    <p class="group-label">${t("supplementForm.basics")}</p>
    <div class="group">
      ${renderTextField({ field: "name", label: t("common.name"), value: values.name, maxLength: SUPPLEMENT_NAME_MAX_LENGTH, placeholder: t("supplementForm.namePlaceholder") })}
      ${renderTextField({ field: "brand", label: t("supplementForm.brand"), value: values.brand, maxLength: SUPPLEMENT_BRAND_MAX_LENGTH, placeholder: t("supplementForm.brandPlaceholder") })}
      <div class="form-row" data-field="category">
        <span class="form-label" id="supplement-category-label">${t("supplementForm.category")}</span>
        ${renderMenuSelect(FIELD_IDS.category, `aria-labelledby="supplement-category-label" aria-describedby="${errorId("category")}"`, SUPPLEMENT_CATEGORIES, values.category, t("supplementForm.category"))}
      </div>
      ${renderFieldError("category")}
    </div>

    <p class="group-label">${t("supplementForm.dose")}</p>
    <div class="group">
      <div class="dose-row" data-field="amount">
        <label class="visually-hidden" for="${FIELD_IDS.amount}">${t("supplementForm.amountLabel")}</label>
        <input class="dose-input" id="${FIELD_IDS.amount}" value="${escapeHtml(values.amount)}" inputmode="decimal" placeholder="${t("supplementForm.amountPlaceholder")}" autocomplete="off" enterkeyhint="done" aria-describedby="${errorId("amount")} supplement-dose-hint">
        <span class="dose-unit">${renderMenuSelect(FIELD_IDS.unit, `aria-describedby="${errorId("amount")}"`, DOSE_UNITS, values.unit, t("supplementForm.unit"))}</span>
      </div>
      ${renderFieldError("amount")}
      <p class="field-hint dose-hint" id="supplement-dose-hint">${t("supplementForm.doseHint")}</p>
    </div>

    <p class="group-label" id="supplement-times-label">${t("supplementForm.times")}</p>
    ${renderToggleChips({ field: "times", labelId: "supplement-times-label", options: timeOptions, selected: values.times })}
    ${renderFieldError("times")}

    <div class="group-label-row">
      <p class="group-label" id="supplement-weekdays-label">${t("supplementForm.weekdaysLabel")}</p>
      <div class="preset-row">${presets}</div>
    </div>
    ${renderToggleChips({ field: "weekdays", labelId: "supplement-weekdays-label", options: weekdayOptions, selected: values.weekdays.map(String) })}
    ${renderFieldError("weekdays")}

    <p class="group-label">${t("supplementForm.stock")}</p>
    <div class="group">
      <label class="form-row switch-row" for="${FIELD_IDS.tracksStock}">
        <span class="form-label">${t("supplementForm.trackStock")}</span>
        <input class="switch" id="${FIELD_IDS.tracksStock}" type="checkbox" role="switch"${values.tracksStock ? " checked" : ""}>
      </label>
      ${renderStockFields(values)}
    </div>
    <p class="note">${t("supplementForm.stockNote")}</p>

    <p class="group-label">${t("supplementForm.limitTitle")}</p>
    <div class="group">
      <div class="form-row">
        <span class="form-label" id="supplement-nutrient-label">${t("supplementForm.nutrient")}</span>
        ${renderMenuSelect(FIELD_IDS.nutrient, 'aria-labelledby="supplement-nutrient-label" aria-describedby="supplement-limit-hint"', NUTRIENT_OPTIONS, values.nutrient, t("supplementForm.nutrient"))}
      </div>
    </div>
    <div id="supplement-limit-hint" aria-live="polite">${renderUpperLimitHint(values)}</div>

    <p class="group-label"><label for="${FIELD_IDS.note}">${t("supplementForm.note")}</label></p>
    <div class="group" data-field="note">
      <textarea class="text-area" id="${FIELD_IDS.note}" maxlength="${SUPPLEMENT_NOTE_MAX_LENGTH}" placeholder="${t("supplementForm.notePlaceholder")}" aria-describedby="${errorId("note")}">${escapeHtml(values.note)}</textarea>
      ${renderFieldError("note")}
    </div>

    <div class="sheet-actions">
      <button class="button-filled" type="button" data-action="save-supplement">${isEditing ? t("supplementForm.saveChanges") : t("supplements.create")}</button>
      ${isEditing ? `<button class="button-destructive" type="button" data-action="delete-supplement">${ICONS.trash}<span>${t("supplementForm.delete")}</span></button>` : ""}
    </div>`;
}

function formatLimitAmount(amount, unit) {
  return `${formatNumber(Math.round(amount * 100) / 100)} ${LIMIT_UNIT_LABELS[unit]}`;
}

function draftItemForLimit(values) {
  const amount = parseLocaleDecimal(values.amount);
  return { nutrient: values.nutrient, dose: { amount: Number.isFinite(amount) && amount > 0 ? amount : 0, unit: values.unit }, times: values.times.length ? values.times : ["morning"] };
}

function describeLimitScope(limit) {
  return limit.scope === "supplements"
    ? t("limit.scopeSupplements")
    : t("limit.scopeAll");
}

/** Informative EFSA comparison, never a recommendation. Empty when no nutrient is chosen. */
export function renderUpperLimitHint(values) {
  const limit = ADULT_UPPER_LIMITS[values.nutrient];
  if (!limit) return "";
  const check = upperLimitCheck(draftItemForLimit(values));
  const limitText = t("limit.text", { amount: formatLimitAmount(limit.amount, limit.unit), nutrient: limit.label });
  let comparison = t("limit.needsUnit");
  if (check && check.dailyAmount > 0) {
    comparison = check.isAbove
      ? t("limit.above", { amount: formatLimitAmount(check.dailyAmount, check.limitUnit) })
      : t("limit.daily", { amount: formatLimitAmount(check.dailyAmount, check.limitUnit) });
  }
  return `
    <div class="limit-hint${check?.isAbove ? " is-above" : ""}">
      <p class="limit-hint-title">${check?.isAbove ? ICONS.alert : ICONS.info}<span>${escapeHtml(limitText)}</span></p>
      <p>${escapeHtml(comparison)} ${escapeHtml(describeLimitScope(limit))}</p>
      <p class="limit-hint-source">${t("limit.source")} <a href="${UPPER_LIMIT_SOURCE.url}" target="_blank" rel="noopener noreferrer">${escapeHtml(UPPER_LIMIT_SOURCE.label)}</a>. ${t("limit.disclaimer")}</p>
    </div>`;
}

function pressedValues(containerId) {
  return [...document.querySelectorAll(`#${containerId} [aria-pressed="true"]`)].map((chip) => chip.dataset.value);
}

/** Reads the current raw form values from the sheet. */
export function readSupplementForm() {
  const value = (field) => document.getElementById(FIELD_IDS[field])?.value ?? "";
  return {
    name: value("name"),
    brand: value("brand"),
    category: value("category"),
    amount: value("amount"),
    unit: value("unit"),
    times: pressedValues(FIELD_IDS.times),
    weekdays: pressedValues(FIELD_IDS.weekdays).map(Number),
    tracksStock: document.getElementById(FIELD_IDS.tracksStock)?.checked ?? false,
    packageSize: value("packageSize"),
    remaining: value("remaining"),
    nutrient: value("nutrient"),
    note: value("note"),
  };
}

function setFieldError(field, message) {
  const error = document.getElementById(errorId(field));
  const control = document.getElementById(FIELD_IDS[field]);
  if (!error) return;
  error.hidden = !message;
  error.innerHTML = message ? `${ICONS.alert}<span>${escapeHtml(message)}</span>` : "";
  control?.setAttribute("aria-invalid", String(Boolean(message)));
  control?.closest("[data-field]")?.classList.toggle("has-error", Boolean(message));
}

/** Shows every error next to its field and moves focus to the first one. */
export function showSupplementErrors(errors) {
  for (const field of Object.keys(FIELD_IDS)) setFieldError(field, errors[field] ?? "");
  const first = Object.keys(FIELD_IDS).find((field) => errors[field]);
  const target = document.getElementById(FIELD_IDS[first]);
  (target?.matches("input, select, textarea") ? target : target?.querySelector("button"))?.focus();
}

export function clearSupplementFieldError(element) {
  const field = Object.keys(FIELD_IDS).find((key) => FIELD_IDS[key] === element.id || FIELD_IDS[key] === element.closest(".chip-grid")?.id);
  if (field === "unit") setFieldError("amount", "");
  else if (field) setFieldError(field, "");
}

/** Keeps dependent parts of the form (stock fields, units, EFSA hint) in sync while typing. */
export function refreshSupplementForm() {
  const values = readSupplementForm();
  document.getElementById("supplement-stock-fields").hidden = !values.tracksStock;
  const unit = stockUnitLabel({ dose: { amount: 1, unit: values.unit } });
  for (const label of document.querySelectorAll("[data-stock-unit]")) label.textContent = unit;
  document.getElementById("supplement-limit-hint").innerHTML = renderUpperLimitHint(values);
}
