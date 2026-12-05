import { state } from "../../app/state.js";
import { t } from "../../i18n/i18n.js";
import { waterOn, WATER_STEPS_ML } from "../../model/hydration.js";
import { dayProgress, dueIntakesOn, intakeCalendar, isIntakeTaken, overallStreak, weeklyIntakeTrend } from "../../model/supplement-log.js";
import { describeDose, describeStreak, formatLitres, intakeTimeLabel, stockBadge } from "./supplement-labels.js";
import { ICONS } from "../../svg/icons.js";
import { renderMiniRing, renderProgressBar } from "../../ui/components.js";
import { parseIsoDate, WEEKDAY_LABELS } from "../../utils/dates.js";
import { chartDateFormat, formatInteger, longDateFormat } from "../../utils/format.js";
import { escapeHtml } from "../../utils/text.js";

const JUST_TAKEN_MS = 900;

let justTaken = { key: "", until: 0 };

function intakeKey(supplementId, time) {
  return `${supplementId}:${time}`;
}

export function rememberJustTaken(supplementId, time) {
  justTaken = { key: intakeKey(supplementId, time), until: performance.now() + JUST_TAKEN_MS };
}

function isJustTaken(supplementId, time) {
  return justTaken.key === intakeKey(supplementId, time) && performance.now() < justTaken.until;
}

export function renderStockBadge(item) {
  const badge = stockBadge(item);
  if (!badge) return "";
  return `<span class="status-badge is-${badge.tone}">${ICONS.alert}${escapeHtml(badge.text)}</span>`;
}

function renderIntakeRow({ item, time }, isoDate, { showTime }) {
  const isTaken = isIntakeTaken(state.supplements.intakes, isoDate, item.id, time);
  const classes = ["intake-row", isTaken ? "is-taken" : "", isJustTaken(item.id, time) ? "is-just-taken" : ""].filter(Boolean).join(" ");
  const meta = [describeDose(item.dose), showTime ? intakeTimeLabel(time) : ""].filter(Boolean).join(" · ");
  return `
    <li>
      <button class="${classes}" type="button" data-action="toggle-intake" data-id="${escapeHtml(item.id)}" data-time="${time}" aria-pressed="${isTaken}">
        <span class="intake-check${isTaken ? " is-taken" : ""}${isJustTaken(item.id, time) ? " is-just-taken" : ""}" aria-hidden="true">${ICONS.check}</span>
        <span class="intake-text">
          <span class="intake-name">${escapeHtml(item.name)}</span>
          <span class="intake-meta">${escapeHtml(meta)}</span>
        </span>
        ${renderStockBadge(item)}
      </button>
    </li>`;
}

/** Today's intakes as tappable rows, optionally grouped under their time of day. */
export function renderIntakeChecklist(isoDate, { groupByTime = false, limit = Infinity } = {}) {
  const due = dueIntakesOn(state.supplements.items, isoDate);
  if (!groupByTime) {
    const rows = due.slice(0, limit).map((intake) => renderIntakeRow(intake, isoDate, { showTime: true })).join("");
    const rest = due.length - Math.min(due.length, limit);
    const more = rest > 0 ? `<p class="intake-more"><button class="text-button" type="button" data-action="select-tab" data-tab="supplements">${t("supplementCards.more", { count: rest })}</button></p>` : "";
    return `<ul class="intake-list">${rows}</ul>${more}`;
  }
  const groups = [...new Set(due.map(({ time }) => time))].map((time) => `
    <li class="intake-group">
      <p class="intake-group-label">${escapeHtml(intakeTimeLabel(time))}</p>
      <ul class="intake-list">${due.filter((intake) => intake.time === time).map((intake) => renderIntakeRow(intake, isoDate, { showTime: false })).join("")}</ul>
    </li>`).join("");
  return `<ul class="intake-groups">${groups}</ul>`;
}

function renderProgressRing(progress) {
  const isComplete = progress.due > 0 && progress.taken === progress.due;
  return renderMiniRing({
    fraction: progress.due ? progress.taken / progress.due : 0,
    label: `${progress.taken}/${progress.due}`,
    ariaLabel: t("supplementCards.ringAria", { taken: progress.taken, due: progress.due }),
    modifier: isComplete ? "is-complete" : "",
  });
}

export function renderStreakChip(days, { isBumped = false } = {}) {
  return `
    <p class="streak-chip${days > 0 ? " is-active" : ""}">
      ${ICONS.flame}
      <span><span class="streak-count${isBumped ? " count-flip" : ""}">${formatInteger(days)}</span> ${t("supplementCards.streakDays", { count: days })}</span>
    </p>`;
}

function supplementProgressToday(isoDate) {
  const progress = dayProgress(state.supplements.items, state.supplements.intakes, isoDate);
  const streak = overallStreak(state.supplements.items, state.supplements.intakes, isoDate);
  return { progress, streak };
}

export function describeProgress(progress) {
  if (progress.due === 0) return t("supplementCards.dayOff");
  if (progress.taken === progress.due) return t("supplementCards.allTaken");
  return t("supplementCards.open", { count: progress.due - progress.taken });
}

/** Summary card for the home screen. */
export function renderSupplementsTodayCard(isoDate, { isStreakBumped = false } = {}) {
  if (state.supplements.items.length === 0) {
    return `
      <div class="today-main">
        <span class="card-glyph" aria-hidden="true">${ICONS.capsule}</span>
        <div class="today-text">
          <p class="today-label">${t("tab.supplements")}</p>
          <p class="today-title">${t("supplementCards.empty")}</p>
          <p class="today-meta">${t("supplementCards.emptyHint")}</p>
        </div>
      </div>
      <button class="button-tinted" type="button" data-action="select-tab" data-tab="supplements">${t("supplementCards.setUp")}</button>`;
  }
  const { progress, streak } = supplementProgressToday(isoDate);
  return `
    <div class="today-main">
      ${renderProgressRing(progress)}
      <div class="today-text">
        <p class="today-label">${t("tab.supplements")}</p>
        <p class="today-title">${escapeHtml(describeProgress(progress))}</p>
        ${renderStreakChip(streak.current, { isBumped: isStreakBumped })}
      </div>
    </div>
    ${progress.due ? renderIntakeChecklist(isoDate, { limit: 4 }) : ""}`;
}

export function renderSupplementsHeader(isoDate, { isStreakBumped = false } = {}) {
  const { progress, streak } = supplementProgressToday(isoDate);
  return `
    <div class="today-main">
      ${renderProgressRing(progress)}
      <div class="today-text">
        <p class="today-label">${escapeHtml(t("supplementCards.todayDate", { date: longDateFormat.format(parseIsoDate(isoDate)) }))}</p>
        <p class="today-title">${escapeHtml(describeProgress(progress))}</p>
        ${renderStreakChip(streak.current, { isBumped: isStreakBumped })}
      </div>
    </div>
    <p class="streak-best">${escapeHtml(t("supplementCards.best", { streak: describeStreak(streak.best) }))}</p>`;
}

/** Water tracker card, shared by home and the supplements screen. */
export function renderWaterCard(isoDate, { isGoalJustReached = false } = {}) {
  const ml = waterOn(state.hydration, isoDate);
  const goal = state.hydration.goalMl;
  const goalText = goal ? t("water.ofGoal", { goal: formatLitres(goal) }) : t("water.noGoal");
  const isReached = Boolean(goal) && ml >= goal;
  const quickButtons = WATER_STEPS_ML.map((step) => `<button class="water-add" type="button" data-action="add-water" data-ml="${step}">+${step} ml</button>`).join("");
  return `
    <div class="water-head">
      <span class="water-glyph${isGoalJustReached ? " goal-burst" : ""}" aria-hidden="true">${ICONS.droplet}</span>
      <div class="today-text">
        <p class="today-label">${t("water.title")}</p>
        <p class="water-amount"><span class="water-value">${escapeHtml(formatLitres(ml))}</span> <span class="water-goal">${escapeHtml(goalText)}</span></p>
      </div>
      ${isReached ? `<span class="status-badge is-good">${ICONS.check}${t("water.goalBadge")}</span>` : ""}
    </div>
    ${goal ? `<div class="water-bar">${renderProgressBar(ml / goal, "is-water")}</div>` : ""}
    <div class="water-actions">
      <button class="water-remove" type="button" data-action="add-water" data-ml="-250" aria-label="${t("water.remove")}"${ml === 0 ? " disabled" : ""}>${ICONS.minus}</button>
      ${quickButtons}
    </div>
    ${goal ? "" : `<button class="text-button water-goal-link" type="button" data-action="open-water-goal">${t("water.setGoal")}</button>`}`;
}

function describeCell(cell) {
  const date = chartDateFormat.format(parseIsoDate(cell.date));
  if (cell.kind === "future") return "";
  if (cell.kind === "off") return t("heatmap.off", { date });
  return t("heatmap.day", { date, taken: cell.taken, due: cell.due });
}

function describeTrendChange(change) {
  const points = Math.round(Math.abs(change) * 100);
  if (points === 0) return { icon: ICONS.minus, text: t("trend.same") };
  return change > 0 ? { icon: ICONS.arrowUp, text: t("trend.more", { count: points }) } : { icon: ICONS.arrowDown, text: t("trend.less", { count: points }) };
}

/** Headline above the calendar: completion of the last seven days and the change to the week before. */
export function renderWeeklyTrend(isoDate) {
  const trend = weeklyIntakeTrend(state.supplements.items, state.supplements.intakes, isoDate);
  if (!trend) return "";
  const change = trend.change === null ? null : describeTrendChange(trend.change);
  return `
    <div class="trend-head">
      <p class="trend-value"><span class="tabular">${Math.round(trend.current * 100)}</span><span class="trend-unit">%</span></p>
      <p class="trend-caption">${t("trend.caption")}</p>
      ${change ? `<p class="trend-change">${change.icon}<span>${escapeHtml(change.text)}</span></p>` : ""}
    </div>`;
}

/** Calendar heatmap, Monday to Sunday top to bottom, one column per week. */
export function renderIntakeHeatmap(isoDate, weeks, item = null) {
  const cells = intakeCalendar(state.supplements.items, state.supplements.intakes, isoDate, weeks, item);
  const tracked = cells.filter((cell) => cell.kind === "day");
  const complete = tracked.filter((cell) => cell.level === 4).length;
  const summary = t("heatmap.summary", { weeks, complete, tracked: tracked.length });
  const items = cells.map((cell) => {
    const classes = ["heat-cell", cell.kind === "off" ? "is-off" : "", cell.kind === "future" ? "is-future" : "", cell.date === isoDate ? "is-today" : ""].filter(Boolean).join(" ");
    const level = cell.kind === "day" ? ` data-level="${cell.level}"` : "";
    return `<span class="${classes}"${level} data-label="${escapeHtml(describeCell(cell))}"></span>`;
  }).join("");
  const dayLabels = WEEKDAY_LABELS.map((label, index) => `<span${index % 2 ? ' aria-hidden="true" class="is-quiet"' : ""}>${label}</span>`).join("");
  return `
    <div class="heatmap-wrap">
      <div class="heatmap-frame">
        <div class="heat-days" aria-hidden="true">${dayLabels}</div>
        <div class="heatmap" data-style="--weeks: ${weeks}" role="img" aria-label="${escapeHtml(summary)}">${items}</div>
      </div>
      <div class="heat-foot">
        <span>${escapeHtml(chartDateFormat.format(parseIsoDate(cells[0].date)))}</span>
        <span class="heat-legend" aria-hidden="true">${t("heatmap.less")}<span class="heat-cell"></span><span class="heat-cell" data-level="2"></span><span class="heat-cell" data-level="4"></span>${t("heatmap.all")}</span>
        <span>${t("format.today")}</span>
      </div>
      <p class="heat-readout" data-default="${escapeHtml(summary)}">${escapeHtml(summary)}</p>
    </div>`;
}
