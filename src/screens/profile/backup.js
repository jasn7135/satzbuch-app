import { sheet } from "../../app/dom.js";
import { render } from "../../app/navigation.js";
import { forgetUnreadableData } from "../../app/persistence.js";
import { applyAppData, saveState, state, storedData } from "../../app/state.js";
import { t } from "../../i18n/i18n.js";
import { createEmptyData, normalizeAppData } from "../../model/app-data.js";
import { migrateAppData, SCHEMA_VERSION } from "../../model/migrations.js";
import { canonicalizeSessions } from "../../model/sessions.js";
import { maybeStartOnboarding } from "../onboarding.js";
import { profileElements } from "./profile-screen.js";
import { renderInfoRow } from "../../ui/components.js";
import { closeSheet, renderSheetHeader, showSheet } from "../../ui/sheet.js";
import { showToast } from "../../ui/toast.js";
import { parseIsoDate, todayIso, toIsoDate, WEEKDAYS } from "../../utils/dates.js";
import { csvDateFormat, formatInteger, formatNumber, fullDateFormat } from "../../utils/format.js";
import { escapeHtml } from "../../utils/text.js";

const BACKUP_APP_NAMES = ["Formline", "Satzbuch"];
const EXPORT_FORMAT_VERSION = 2;
const READABLE_FORMAT_VERSIONS = [1, 2];
const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
const MAX_IMPORT_SESSIONS = 1000;

export function buildJsonExport() {
  const content = {
    app: BACKUP_APP_NAMES[0],
    format: EXPORT_FORMAT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    profile: state.profile,
    plan: state.plan,
    customExercises: state.customExercises,
    sessions: state.sessions,
    nutrition: state.nutrition,
    mealPlan: state.mealPlan,
    customFoods: state.customFoods,
    supplements: state.supplements,
    hydration: state.hydration,
  };
  return { filename: t("backup.jsonFilename", { date: toIsoDate(new Date()) }), data: JSON.stringify(content, null, 2) };
}

function toCsvField(value) {
  const text = String(value);
  const neutralized = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function buildCsvExport() {
  const header = ["date", "weekday", "workout", "exercise", "set", "weight", "reps"].map((column) => t(`backup.csv.${column}`));
  const rows = [...state.sessions].reverse().flatMap((session) =>
    Object.values(session.exercises).flatMap((entry) =>
      entry.sets.map((set, index) => [
        csvDateFormat.format(parseIsoDate(session.date)),
        WEEKDAYS[session.day],
        state.plan.days[session.day].name,
        entry.name,
        index + 1,
        formatNumber(set.kg),
        set.reps,
      ])
    )
  );
  const lines = [header, ...rows].map((row) => row.map(toCsvField).join(";"));
  return { filename: t("backup.csvFilename", { date: toIsoDate(new Date()) }), data: `\uFEFF${lines.join("\r\n")}` };
}

function describeDownloadError(error) {
  if (error?.name === "AbortError") return null;
  return t("backup.saveFailed");
}

function exportMimeType(filename) {
  return filename.endsWith(".csv") ? "text/csv" : "application/json";
}

async function saveFileOnDevice({ filename, data }) {
  const file = new File([data], filename, { type: exportMimeType(filename) });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] });
    return { status: "saved" };
  }
  const fileUrl = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = fileUrl;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
  return { status: "saved" };
}

export async function exportFile(buildFile) {
  try {
    const result = await saveFileOnDevice(buildFile());
    if (result.status === "saved") showToast(t("backup.saved"));
  } catch (error) {
    const message = describeDownloadError(error);
    if (message) showToast(message);
  }
}

function describePlanSize(plan) {
  const plannedDays = plan.days.filter((day) => day.exercises.length > 0).length;
  return `${t("count.days", { count: plannedDays })}, ${t("count.exercises", { count: countPlannedExercises(plan) })}`;
}

function countPlannedExercises(plan) {
  return plan.days.reduce((sum, day) => sum + day.exercises.length, 0);
}

function parseBackup(text) {
  let content;
  try {
    content = JSON.parse(text);
  } catch {
    return { error: t("backup.error.notJson") };
  }
  if (!BACKUP_APP_NAMES.includes(content?.app) || !READABLE_FORMAT_VERSIONS.includes(content.format) || !Array.isArray(content.sessions)) {
    return { error: t("backup.error.notFormline") };
  }
  if (content.sessions.length > MAX_IMPORT_SESSIONS) {
    return { error: t("backup.error.tooManySessions", { max: formatInteger(MAX_IMPORT_SESSIONS) }) };
  }
  const migration = migrateAppData(content);
  if (migration.isFromNewerVersion) {
    return { error: t("backup.error.newer") };
  }
  const exportedAt = new Date(content.exportedAt);
  const data = normalizeAppData(migration.data);
  return {
    backup: {
      ...data,
      exportedAt: Number.isNaN(exportedAt.getTime()) ? null : exportedAt,
      sessions: canonicalizeSessions(data.sessions),
    },
  };
}

export function chooseImportFile() {
  profileElements.importInput.value = "";
  profileElements.importInput.click();
}

export async function handleImportFile() {
  const file = profileElements.importInput.files?.[0];
  if (!file) return;
  if (file.size > MAX_IMPORT_BYTES) {
    showToast(t("backup.error.tooLarge"));
    return;
  }
  let text;
  try {
    text = await file.text();
  } catch {
    showToast(t("backup.error.unreadable"));
    return;
  }
  const result = parseBackup(text);
  if (result.error) {
    showToast(result.error);
    return;
  }
  state.pendingReplacement = { data: result.backup, successMessage: t("backup.restored") };
  renderImportSheet(result.backup);
  showSheet();
}

function renderDataSummary(label, data) {
  return `
    <p class="group-label">${label}</p>
    <div class="group">
      ${renderInfoRow(t("common.name"), data.profile.name || t("common.notSet"))}
      ${renderInfoRow(t("backup.summary.plan"), describePlanSize(data.plan))}
      ${renderInfoRow(t("backup.summary.customExercises"), formatInteger(data.customExercises.length))}
      ${renderInfoRow(t("backup.summary.mealPlan"), t("backup.summary.plannedMeals", { count: data.mealPlan.days.flat().length }))}
      ${renderInfoRow(t("backup.summary.customFoods"), formatInteger(data.customFoods.length))}
      ${renderInfoRow(t("backup.summary.workouts"), formatInteger(data.sessions.length))}
      ${renderInfoRow(t("tab.nutrition"), t("count.entries", { count: data.nutrition.entries.length }))}
      ${renderInfoRow(t("tab.supplements"), formatInteger(data.supplements.items.length))}
    </div>`;
}

function renderReplaceSheet({ title, context, summaries, warning, confirmLabel }) {
  sheet.innerHTML = `
    ${renderSheetHeader({ title, closeLabel: t("common.cancel") })}
    <div class="sheet-body">
      <p class="sheet-context">${escapeHtml(context)}</p>
      ${summaries.join("")}
      <p class="sheet-warning">${warning}</p>
      <div class="sheet-actions">
        <button class="button-tinted" type="button" data-action="export-json">${t("backup.backupFirst")}</button>
        <button class="button-filled" id="confirm-replace" type="button" data-action="confirm-replace">${confirmLabel}</button>
        <button class="button-plain" type="button" data-action="close-sheet">${t("common.cancel")}</button>
      </div>
    </div>`;
}

function renderImportSheet(backup) {
  const backupDate = backup.exportedAt ? fullDateFormat.format(backup.exportedAt) : t("backup.unknownDate");
  renderReplaceSheet({
    title: t("backup.restoreTitle"),
    context: t("backup.from", { date: backupDate }),
    summaries: [renderDataSummary(t("backup.inBackup"), backup), renderDataSummary(t("backup.willReplace"), state)],
    warning: t("backup.restoreWarning"),
    confirmLabel: t("backup.overwrite"),
  });
}

export function openResetSheet() {
  state.pendingReplacement = { data: createEmptyData(), successMessage: t("backup.allDeleted"), isReset: true };
  renderReplaceSheet({
    title: t("backup.resetTitle"),
    context: t("backup.resetContext"),
    summaries: [renderDataSummary(t("backup.willDelete"), state)],
    warning: t("backup.resetWarning"),
    confirmLabel: t("backup.deleteAll"),
  });
  showSheet();
}

export function confirmReplacement() {
  const pending = state.pendingReplacement;
  if (!pending) return;
  const previousData = storedData();
  applyAppData(pending.data);
  if (!saveState()) {
    applyAppData(previousData);
    return;
  }
  Object.assign(state, { forecastExerciseId: null, isEditing: false, nutritionDate: todayIso() });
  const isFullyDeleted = !pending.isReset || forgetUnreadableData();
  closeSheet();
  render();
  showToast(isFullyDeleted ? pending.successMessage : t("backup.partialDelete"));
  maybeStartOnboarding();
}
