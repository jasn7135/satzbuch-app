import { supplementsView } from "../../app/dom.js";
import { state } from "../../app/state.js";
import { dueIntakesOn, stockStatus, supplementStreak } from "../../model/supplement-log.js";
import { categoryIcon, categoryLabel, describeDose, describeSchedule, describeStreak } from "./supplement-labels.js";
import { renderIntakeChecklist, renderIntakeHeatmap, renderStockBadge, renderSupplementsHeader, renderWaterCard, renderWeeklyTrend } from "./supplement-cards.js";
import { ICONS } from "../../svg/icons.js";
import { setCardHtml } from "../../ui/components.js";
import { todayIso } from "../../utils/dates.js";
import { escapeHtml } from "../../utils/text.js";

const HISTORY_WEEKS = 12;
const supplementElements = {};

export function buildSupplementsView() {
  supplementsView.innerHTML = `
    <p class="eyebrow">Vitamine, Mineralstoffe und mehr</p>
    <h1 class="large-title">Supplements</h1>
    <div class="supplement-board">
      <section class="group today-card supplements-today" id="supplements-today" aria-label="Heute einnehmen"></section>
      <section class="group today-card water-card" id="supplements-water" aria-label="Wasser heute"></section>
    </div>
    <div id="supplements-history-block">
      <h2 class="section-title">Verlauf</h2>
      <section class="group chart-card" id="supplements-history" aria-label="Verlauf der letzten Wochen"></section>
    </div>
    <h2 class="section-title">Deine Supplements</h2>
    <div class="group" id="supplements-list"></div>
    <div class="supplement-add">
      <button class="button-filled" type="button" data-action="new-supplement">${ICONS.plus}<span>Supplement anlegen</span></button>
      <button class="button-tinted" type="button" data-action="open-supplement-templates">Aus Vorlage wählen</button>
    </div>
    <p class="note disclaimer">${ICONS.info}<span>Formline gibt keine medizinischen Empfehlungen und keine Dosierungsratschläge. Was und wie viel du nimmst, klärst du am besten mit deiner Ärztin, deinem Arzt oder in der Apotheke.</span></p>`;
  Object.assign(supplementElements, {
    today: document.getElementById("supplements-today"),
    water: document.getElementById("supplements-water"),
    historyBlock: document.getElementById("supplements-history-block"),
    history: document.getElementById("supplements-history"),
    list: document.getElementById("supplements-list"),
  });
}

function renderEmptyToday() {
  return `
    <div class="supplements-empty">
      <span class="card-glyph" aria-hidden="true">${ICONS.capsule}</span>
      <p class="today-label">Dein täglicher Stack</p>
      <p class="today-title">Noch nichts angelegt</p>
      <p class="today-meta">Leg an, was du nimmst, mit Dosis, Uhrzeit und Wochentagen. Hier hakst du es dann jeden Tag mit einem Tipp ab, siehst deine Serie und bekommst einen Hinweis, bevor eine Packung leer ist.</p>
    </div>`;
}

function renderToday(isoDate, options) {
  if (state.supplements.items.length === 0) return renderEmptyToday();
  const hasDue = dueIntakesOn(state.supplements.items, isoDate).length > 0;
  return `
    ${renderSupplementsHeader(isoDate, options)}
    ${hasDue ? renderIntakeChecklist(isoDate, { groupByTime: true }) : '<p class="today-meta rest-note">Für heute ist nichts geplant. Genieß den freien Tag.</p>'}`;
}

function renderSupplementRow(item, isoDate) {
  const streak = supplementStreak(item, state.supplements.intakes, isoDate);
  const brand = item.brand ? ` · ${item.brand}` : "";
  const { status } = stockStatus(item);
  return `
    <div class="swipe-row" data-swipe-delete data-id="${escapeHtml(item.id)}">
    <span class="swipe-action" aria-hidden="true">${ICONS.trash}<span>Löschen</span></span>
    <button class="action-row supplement-row" type="button" data-action="edit-supplement" data-id="${escapeHtml(item.id)}">
      <span class="action-icon category-icon" aria-hidden="true">${categoryIcon(item.category)}</span>
      <span class="action-text">
        <span class="action-title">${escapeHtml(item.name)}</span>
        <span class="action-sub">${escapeHtml(`${describeDose(item.dose)}, ${describeSchedule(item)}`)}</span>
        <span class="action-sub">${escapeHtml(`${categoryLabel(item.category)}${brand}`)}</span>
      </span>
      <span class="supplement-row-side">
        ${streak.current > 0 ? `<span class="streak-mini" aria-label="${escapeHtml(`Serie: ${describeStreak(streak.current)}`)}">${ICONS.flame}${streak.current}</span>` : ""}
        ${status === "low" || status === "empty" ? renderStockBadge(item) : ""}
      </span>
      <span class="chevron" aria-hidden="true">${ICONS.chevron}</span>
    </button>
    </div>`;
}

function renderList(isoDate) {
  if (state.supplements.items.length === 0) {
    return '<p class="card-message">Leg dein erstes Supplement an oder starte mit einer Vorlage. Die Dosis trägst du selbst ein, so wie sie auf deiner Packung steht.</p>';
  }
  return [...state.supplements.items]
    .sort((first, second) => first.name.localeCompare(second.name, "de"))
    .map((item) => renderSupplementRow(item, isoDate))
    .join("");
}

/** `isStreakBumped` and `isWaterGoalJustReached` only trigger one-off micro-interactions. */
export function renderSupplements({ isStreakBumped = false, isWaterGoalJustReached = false } = {}) {
  if (!supplementElements.today) return;
  const isoDate = todayIso();
  const hasItems = state.supplements.items.length > 0;
  setCardHtml(supplementElements.today, renderToday(isoDate, { isStreakBumped }));
  setCardHtml(supplementElements.water, renderWaterCard(isoDate, { isGoalJustReached: isWaterGoalJustReached }));
  supplementElements.historyBlock.hidden = !hasItems;
  if (hasItems) setCardHtml(supplementElements.history, `${renderWeeklyTrend(isoDate)}${renderIntakeHeatmap(isoDate, HISTORY_WEEKS)}`);
  setCardHtml(supplementElements.list, renderList(isoDate));
}

export function handleHeatmapPointer(event) {
  const cell = event.target.closest?.(".heatmap .heat-cell");
  const readout = event.target.closest?.(".heatmap-wrap")?.querySelector(".heat-readout");
  if (!readout) return;
  const label = event.type === "pointerover" && cell?.dataset.label;
  readout.textContent = label || readout.dataset.default;
}
