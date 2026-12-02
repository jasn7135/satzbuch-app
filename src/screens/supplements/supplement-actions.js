import { saveState, state } from "../../app/state.js";
import { t } from "../../i18n/i18n.js";
import { waterOn, withWaterAdded } from "../../model/hydration.js";
import { dayProgress, overallStreak, toggleIntake, withoutSupplementHistory } from "../../model/supplement-log.js";
import { MAX_SUPPLEMENTS } from "../../model/supplements.js";
import { renderHome } from "../home.js";
import { rememberJustTaken } from "./supplement-cards.js";
import { describeStreak, formatLitres } from "./supplement-labels.js";
import { renderSupplements } from "./supplements-screen.js";
import { announce } from "../../ui/announcer.js";
import { keepingFocus } from "../../ui/focus.js";
import { focusToastAction, showToast } from "../../ui/toast.js";
import { todayIso } from "../../utils/dates.js";

function renderSupplementViews(options = {}) {
  keepingFocus(() => {
    renderSupplements(options);
    if (state.activeTab === "home") renderHome(options);
  });
}

/** Applies a change, saves it and rolls back if the browser refuses to store it. */
export function commitHealthData(change) {
  const previous = { supplements: state.supplements, hydration: state.hydration };
  Object.assign(state, change);
  if (saveState()) return true;
  Object.assign(state, previous);
  return false;
}

export function toggleSupplementIntake(supplementId, time) {
  const today = todayIso();
  const streakBefore = overallStreak(state.supplements.items, state.supplements.intakes, today).current;
  const result = toggleIntake(state.supplements, today, supplementId, time);
  if (!result.isChanged) return;
  if (!commitHealthData({ supplements: { items: result.items, intakes: result.intakes } })) {
    renderSupplementViews();
    return;
  }
  if (result.isTaken) rememberJustTaken(supplementId, time);
  const streakAfter = overallStreak(state.supplements.items, state.supplements.intakes, today).current;
  renderSupplementViews({ isStreakBumped: streakAfter > streakBefore });
  const progress = dayProgress(state.supplements.items, state.supplements.intakes, today);
  if (result.isTaken && progress.due > 0 && progress.taken === progress.due) {
    showToast(t("supplement.allTaken", { streak: describeStreak(streakAfter) }));
  }
}

export function addWater(ml) {
  const today = todayIso();
  const goal = state.hydration.goalMl;
  const before = waterOn(state.hydration, today);
  if (!commitHealthData({ hydration: withWaterAdded(state.hydration, today, ml) })) return;
  const after = waterOn(state.hydration, today);
  const isGoalJustReached = Boolean(goal) && before < goal && after >= goal;
  renderSupplementViews({ isWaterGoalJustReached: isGoalJustReached });
  announce(goal ? t("water.announceGoal", { amount: formatLitres(after), goal: formatLitres(goal) }) : t("water.announce", { amount: formatLitres(after) }));
  if (isGoalJustReached) showToast(t("water.goalReached", { amount: formatLitres(after) }));
}

/** Deletes a supplement and its history; the toast offers to bring both back. */
export function deleteSupplementWithUndo(supplementId) {
  const snapshot = state.supplements;
  const item = snapshot.items.find((candidate) => candidate.id === supplementId);
  if (!item) return false;
  const next = { items: snapshot.items.filter((candidate) => candidate.id !== supplementId), intakes: withoutSupplementHistory(snapshot.intakes, supplementId) };
  if (!commitHealthData({ supplements: next })) return false;
  renderSupplementViews();
  showToast(t("common.deleted", { name: item.name }), {
    action: {
      label: t("common.undo"),
      onSelect: () => restoreSupplement(item, snapshot.intakes),
    },
  });
  focusToastAction();
  return true;
}

function restoreSupplement(item, previousIntakes) {
  if (state.supplements.items.some((candidate) => candidate.id === item.id)) return;
  if (state.supplements.items.length >= MAX_SUPPLEMENTS) {
    showToast(t("supplement.cannotRestore", { name: item.name, max: MAX_SUPPLEMENTS }), { tone: "error" });
    return;
  }
  const intakes = { ...state.supplements.intakes };
  for (const [date, byId] of Object.entries(previousIntakes)) {
    if (byId[item.id]) intakes[date] = { ...(intakes[date] ?? {}), [item.id]: byId[item.id] };
  }
  if (commitHealthData({ supplements: { items: [...state.supplements.items, item], intakes } })) renderSupplementViews();
}

export function saveSupplementItems(items) {
  if (!commitHealthData({ supplements: { ...state.supplements, items } })) return false;
  renderSupplementViews();
  return true;
}

export function saveWaterGoal(goalMl) {
  if (!commitHealthData({ hydration: { ...state.hydration, goalMl } })) return false;
  renderSupplementViews();
  return true;
}
