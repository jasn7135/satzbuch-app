const KEY_STEPS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

function targetIndex(key, currentIndex, count) {
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return (currentIndex + KEY_STEPS[key] + count) % count;
}

/** Arrow keys, Home and End move between the tabs of any `[role="tablist"]` and activate the new tab. */
export function handleTablistKeydown(event) {
  const tab = event.target.closest?.('[role="tab"]');
  const tablist = tab?.closest('[role="tablist"]');
  if (!tablist || !(event.key in KEY_STEPS || event.key === "Home" || event.key === "End")) return;
  const tabs = [...tablist.querySelectorAll('[role="tab"]:not(:disabled)')];
  const next = tabs[targetIndex(event.key, tabs.indexOf(tab), tabs.length)];
  event.preventDefault();
  next.focus();
  next.click();
}
