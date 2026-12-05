import { sheet } from "../app/dom.js";
import { render } from "../app/navigation.js";
import { state } from "../app/state.js";
import { t } from "../i18n/i18n.js";
import { parseBodyWeight } from "../model/profile-input.js";
import { normalizeProfile, withWeightEntry } from "../model/profile.js";
import { daysSinceLastWeighIn, isWeighInDue, lastWeighIn, nextWeighInDate, WEIGH_IN_HISTORY_DAYS, WEIGH_IN_LIST_LIMIT } from "../model/weight.js";
import { renderTodayCardContent } from "./home.js";
import { saveProfile } from "./profile/profile-screen.js";
import { ICONS } from "../svg/icons.js";
import { renderCardMessage } from "../ui/components.js";
import { clearFieldError, showFieldError } from "../ui/field-errors.js";
import { updateDateDisplay } from "../ui/forms.js";
import { closeSheet, renderSheetHeader, showSheet } from "../ui/sheet.js";
import { showToast } from "../ui/toast.js";
import { addDays, isIsoDate, parseIsoDate, todayIso, toIsoDate } from "../utils/dates.js";
import { describeDaysAgo, formatNumber, formatShortDate, formatSigned } from "../utils/format.js";
import { escapeHtml } from "../utils/text.js";

function describeWeighInStatus() {
  const last = lastWeighIn();
  if (!last) return { title: t("weighIn.none"), text: t("weighIn.hint") };
  const lastText = t("weighIn.last", { weight: formatNumber(last.kg), ago: describeDaysAgo(daysSinceLastWeighIn()) });
  if (isWeighInDue()) return { title: t("weighIn.due"), text: lastText };
  return { title: t("weighIn.next", { date: formatShortDate(nextWeighInDate()) }), text: lastText };
}

export function renderWeighInCard() {
  const status = describeWeighInStatus();
  return renderTodayCardContent({
    label: t("body.weighInLabel"),
    title: status.title,
    text: status.text,
    action: "open-weigh-in",
    actionLabel: t("weighIn.log"),
    buttonClass: isWeighInDue() ? "button-filled" : "button-tinted",
  });
}

function earliestWeighInDate() {
  return toIsoDate(addDays(parseIsoDate(todayIso()), -WEIGH_IN_HISTORY_DAYS));
}

function renderWeighInSheet(entry) {
  const kg = entry?.kg ?? lastWeighIn()?.kg ?? state.profile.bodyWeight;
  const date = entry?.date ?? todayIso();
  const deleteButton = entry ? `<button class="button-destructive" id="delete-weigh-in" type="button" data-action="delete-weigh-in">${t("entry.delete")}</button>` : "";
  sheet.innerHTML = `
    ${renderSheetHeader({ title: entry ? t("weighIn.edit") : t("weighIn.log"), confirmAction: "save-weigh-in", confirmLabel: t("common.save") })}
    <div class="sheet-body">
      <div class="group">
        <label class="form-row" for="weigh-in-kg">
          <span class="form-label">${t("weighIn.weight")}</span>
          <span class="input-with-unit">
            <input class="form-input" id="weigh-in-kg" value="${kg === null ? "" : formatNumber(kg)}" inputmode="decimal" placeholder="0" autocomplete="off" enterkeyhint="done">
            <span class="input-unit">kg</span>
          </span>
        </label>
        <div class="form-row">
          <span class="form-label" id="weigh-in-date-label">${t("common.date")}</span>
          <span class="date-display" id="weigh-in-date-display" aria-hidden="true"></span>
          <input class="date-input" id="weigh-in-date" type="date" value="${escapeHtml(date)}" min="${earliestWeighInDate()}" max="${todayIso()}" aria-labelledby="weigh-in-date-label">
        </div>
      </div>
      <p class="note">${t("weighIn.note")}</p>
      <div class="sheet-actions">${deleteButton}</div>
    </div>`;
  updateDateDisplay(document.getElementById("weigh-in-date-display"), date);
}

export function openWeighIn(date = null) {
  const entry = date ? state.profile.weightLog.find((candidate) => candidate.date === date) ?? null : null;
  state.weighInDraft = { originalDate: entry?.date ?? null, isConfirmingDelete: false };
  renderWeighInSheet(entry);
  showSheet();
}

function readWeighInForm() {
  const kgText = document.getElementById("weigh-in-kg").value;
  const parsed = parseBodyWeight(kgText);
  if (parsed.error) return { error: parsed.error, field: "weigh-in-kg" };
  if (parsed.value === null) return { error: t("weighIn.error.empty"), field: "weigh-in-kg" };
  const date = document.getElementById("weigh-in-date").value;
  if (!isIsoDate(date) || date > todayIso() || date < earliestWeighInDate()) return { error: t("weighIn.error.date"), field: "weigh-in-date" };
  return { kg: parsed.value, date };
}

function saveWeightLog(weightLog) {
  return saveProfile(normalizeProfile({ ...state.profile, weightLog, bodyWeight: weightLog.at(-1)?.kg ?? null }));
}

function renderAfterWeighIn() {
  closeSheet();
  render();
}

export function saveWeighIn() {
  const draft = state.weighInDraft;
  if (!draft) return;
  const form = readWeighInForm();
  if (form.error) {
    const control = document.getElementById(form.field);
    showFieldError(control, form.error);
    control.focus();
    return;
  }
  const remaining = state.profile.weightLog.filter((entry) => entry.date !== draft.originalDate);
  if (!saveWeightLog(withWeightEntry(remaining, form.date, form.kg))) return;
  renderAfterWeighIn();
  showToast(t("weighIn.saved", { weight: formatNumber(form.kg), date: formatShortDate(nextWeighInDate()) }));
}

export function deleteWeighIn(button) {
  const draft = state.weighInDraft;
  if (!draft?.originalDate) return;
  if (!draft.isConfirmingDelete) {
    draft.isConfirmingDelete = true;
    button.textContent = t("common.tapAgainToDelete");
    return;
  }
  if (!saveWeightLog(state.profile.weightLog.filter((entry) => entry.date !== draft.originalDate))) return;
  renderAfterWeighIn();
  showToast(t("common.entryDeleted"));
}

export function handleWeighInChange(event) {
  if (event.target.id === "weigh-in-date") updateDateDisplay(document.getElementById("weigh-in-date-display"), event.target.value);
  if (event.target.id === "weigh-in-date" || event.target.id === "weigh-in-kg") clearFieldError(event.target);
}

function describeWeightDifference(entry, previous) {
  if (!previous) return t("weighIn.first");
  const difference = Math.round((entry.kg - previous.kg) * 10) / 10;
  return difference === 0 ? t("weighIn.unchanged") : t("weighIn.since", { change: formatSigned(difference, "kg"), date: formatShortDate(previous.date) });
}

export function renderWeighInList() {
  const log = state.profile.weightLog;
  if (log.length === 0) return renderCardMessage(t("weighIn.listEmpty"));
  return log.map((entry, index) => ({ entry, previous: log[index - 1] }))
    .slice(-WEIGH_IN_LIST_LIMIT)
    .reverse()
    .map(({ entry, previous }) => `
      <button class="entry-row" type="button" data-action="edit-weigh-in" data-date="${escapeHtml(entry.date)}">
        <span class="entry-text">
          <span class="entry-title">${escapeHtml(formatNumber(entry.kg))} kg</span>
          <span class="entry-sub">${escapeHtml(`${formatShortDate(entry.date)} · ${describeWeightDifference(entry, previous)}`)}</span>
        </span>
        <span class="chevron" aria-hidden="true">${ICONS.chevron}</span>
      </button>`).join("");
}
