const nebraskaDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit"
});

export function sessionLabel({ start, end, adjourned }, now = new Date()) {
  const parts = Object.fromEntries(nebraskaDate.formatToParts(now).map(p => [p.type, p.value]));
  const today = [parts.year, parts.month, parts.day].join("-");
  if (adjourned && today >= adjourned) return "Between regular sessions";
  if (today < start) return "Upcoming session";
  if (today <= end) return "Regular session schedule";
  return "Check the calendar for updates";
}

if (typeof document !== "undefined") {
  const label = document.querySelector("[data-session-label]");
  if (label) {
    const refresh = () => {
      const next = sessionLabel(label.dataset);
      if (label.textContent !== next) label.textContent = next;
    };
    refresh();
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    setInterval(refresh, 60000);
  }
}
