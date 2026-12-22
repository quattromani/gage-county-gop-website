import { nextMeeting, meetingCalendar, guestSpeakerLabel, speakerHeading } from "./meeting.mjs";

// Calendar arithmetic uses civil days in Nebraska. Only the clock reading needs a time zone.
const dayMs = 86400000;
const dateKey = day => day.toISOString().slice(0, 10);
const utc = key => new Date(key + "T00:00:00Z");
const plus = (key, days) => dateKey(new Date(utc(key).getTime() + days * dayMs));
const weekday = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" });
const monthDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const dated = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const escape = text => String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function centralDay(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(now);
  const fields = Object.fromEntries(parts.map(({type, value}) => [type, value]));
  return [fields.year, fields.month, fields.day].join("-");
}

function regular(series, key) {
  const day = utc(key);
  if (series.fortnightFrom) return key >= series.fortnightFrom && (day - utc(series.fortnightFrom)) % (14 * dayMs) === 0;
  return day.getUTCDay() === 1 && series.mondays?.includes(Math.ceil(day.getUTCDate() / 7));
}

// Apply moves by destination as well as original date, including moves into the visible window.
export function upcoming(config, start, group = "all") {
  const days = [];
  const party = new Map();
  if (group === "all" || group === "party") {
    // Noon UTC is always the same civil date in Nebraska.
    let cursor = start;
    const end = plus(start, 90);
    while (cursor < end) {
      const event = nextMeeting(config.party, new Date(cursor + "T12:00:00Z"));
      if (event.date >= end) break;
      if (event.status !== "canceled") party.set(event.date, event);
      cursor = plus(event.date, 1);
    }
  }
  for (let i = 0; i < 90; i++) {
    const date = plus(start, i);
    const meetings = [];
    const event = party.get(date);
    if (event) {
      meetings.push({
        id: "party", title: "Gage County GOP meeting", time: event.dateTime.slice(11,16),
        partyMeeting: event, venue: event.location, speaker: guestSpeakerLabel(event) || undefined, note: event.message
      });
    }
    for (const series of config.series) {
      const {id} = series;
      if (group !== "all" && group !== series.group) continue;
      const original = config.exceptions.find(item => item.id === id && item.date === date);
      if (original?.canceled || original?.movedTo) continue;
      const change = original || config.exceptions.find(item => item.id === id && item.movedTo === date);
      const notice = config.notices.find(n => n.series.includes(id) && n.dates.includes(date));
      if (!notice && !change && !regular(series, date)) continue;
      meetings.push({
        id, nominalDate: change?.movedTo ? change.date : date, description: change?.description, title: series.title, time: change?.time || series.time, endTime: change?.endTime, venue: change?.venue || config.venues[series.group],
        note: change?.movedTo ? "Moved from " + monthDay.format(utc(change.date)) : notice || change ? "" : "Usual schedule"
      });
    }
    if (meetings.length) days.push({date, meetings: meetings.sort((a,b) => a.time.localeCompare(b.time))});
  }
  return days;
}

function timeLabel(clock) {
  const [hour, minutes] = clock.split(":").map(Number);
  return (hour % 12 || 12) + (minutes ? ":" + minutes : "") + (hour < 12 ? " a.m." : " p.m.");
}

// Keep local clock times tied to Nebraska, including daylight saving changes.
function calendarStamp(date, time) {
  const wallTime = Date.parse(date + "T" + time + ":00Z");
  const offsetFormat = new Intl.DateTimeFormat("en-US", {timeZone: "America/Chicago", timeZoneName: "shortOffset"});
  let instant = wallTime;
  for (let i = 0; i < 3; i++) {
    const offset = offsetFormat.formatToParts(new Date(instant)).find(p => p.type === "timeZoneName").value;
    instant = wallTime - Number(offset.match(/^GMT([+-]\d+)$/)[1]) * 3600000;
  }
  return new Date(instant).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function localMeetingCalendar(date, meeting, now = new Date()) {
  // Use the existing party export so both save options identify the same event.
  if (meeting.partyMeeting) return meetingCalendar(meeting.partyMeeting, meeting.partyMeeting.updatedAt);
  const text = value => String(value).replaceAll("\\", "\\\\").replace(/\r\n|\r|\n/g, "\\n").replaceAll(",", "\\,").replaceAll(";", "\\;");
  const description = [meeting.description, meeting.note, "All times Central. Check the official schedule before attending. Calendar imports are snapshots and do not update automatically."].filter(Boolean).join("\n");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Gage County GOP//Local Meetings//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT", `UID:${meeting.id}-${meeting.nominalDate || date}@gagecountygop.org`,
    `DTSTAMP:${now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z")}`,
    `DTSTART:${calendarStamp(date, meeting.time)}`,
    ...(meeting.endTime ? [`DTEND:${calendarStamp(date, meeting.endTime)}`] : []),
    `SUMMARY:${text(meeting.title)}`, `LOCATION:${text(meeting.venue)}`, `DESCRIPTION:${text(description)}`,
    "URL:https://www.gagecountygop.org/events.html#local-meetings", "END:VEVENT", "END:VCALENDAR"];
  // RFC 5545 folds at 75 octets without splitting UTF-8 characters.
  return lines.map(line => {
    let folded = "", chunk = "";
    for (const character of line) {
      if (new TextEncoder().encode(chunk + character).length > 75) { folded += chunk + "\r\n"; chunk = " "; }
      chunk += character;
    }
    return folded + chunk;
  }).join("\r\n") + "\r\n";
}

function renderDay({date, meetings}) {
  const day = utc(date);
  return `<li class="civic-day">
    <time class="civic-date" datetime="${date}"><span>${weekday.format(day)}</span> ${monthDay.format(day)}</time>
    <ul>${meetings.map(m => `<li class="civic-row" data-series="${m.id}">
      <time datetime="${date}T${m.time}">${timeLabel(m.time)}${m.endTime ? " to " + timeLabel(m.endTime) : ""}</time>
      <div><strong>${escape(m.title)}</strong><span>${escape(m.venue)}</span>${m.speaker ? `<span>${speakerHeading(m.partyMeeting)} · ${escape(m.speaker)}</span>` : ""}</div>
      <div class="civic-actions">${m.note ? `<span class="civic-note">${escape(m.note)}</span>` : ""}<button type="button" class="civic-save" data-save-meeting="${escape(m.id)}" data-meeting-date="${date}" aria-label="Add ${escape(m.title)} on ${escape(dated.format(day))} to calendar">Add to calendar</button></div>
    </li>`).join("")}</ul>
  </li>`;
}

export function renderAgenda(config, start, group = "all") {
  const days = upcoming(config, start, group);
  const boundary = plus(start, 7);
  const week = days.filter(day => day.date < boundary);
  const later = days.filter(day => day.date >= boundary);
  function period(title, range, entries) {
    return `<div class="civic-period">
      <h3>${title} <span>${range}</span></h3>
      ${entries.length ? `<ol>${entries.map(renderDay).join("")}</ol>` : '<p>No meetings listed for these seven days.</p>'}
    </div>`;
  }
  return period("Next 7 days", dated.formatRange(utc(start), utc(plus(start, 6))), week) +
    (later.length ? period("Later meetings", dated.formatRange(utc(boundary), utc(plus(start, 89))), later) : "");
}

function setup(section) {
  const config = JSON.parse(section.dataset.schedule);
  config.party = JSON.parse(document.body.dataset.meetingConfig);
  const list = section.querySelector("#local-agenda");
  const filter = section.querySelector("select");
  const status = section.querySelector("[role=status]");
  // Include the entire first week before the list itself needs scrolling.
  const sizeWeek = () => {
    const height = Math.ceil(list.firstElementChild.getBoundingClientRect().height);
    list.style.setProperty("--week-height", (height + 4) + "px");
  };
  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(sizeWeek) : null;
  function refresh() {
    const start = centralDay();
    const key = start + filter.value;
    if (list.dataset.view === key) return;
    observer?.disconnect();
    list.innerHTML = renderAgenda(config, start, filter.value);
    list.dataset.view = key;
    list.scrollTop = 0;
    sizeWeek();
    observer?.observe(list.firstElementChild);
    status.textContent = filter.selectedOptions[0].text + " · " + list.querySelectorAll(".civic-row").length + " meetings over 90 days.";
  }
  list.addEventListener("click", event => {
    const button = event.target.closest("[data-save-meeting]");
    if (!button || !list.contains(button)) return;
    const date = button.dataset.meetingDate;
    const meeting = upcoming(config, date).find(day => day.date === date)?.meetings.find(m => m.id === button.dataset.saveMeeting);
    if (!meeting) return;
    const url = URL.createObjectURL(new Blob([localMeetingCalendar(date, meeting)], {type: "text/calendar;charset=utf-8"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${meeting.id}-${date}.ics`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  });
  section.dataset.calendarReady = "true";
  filter.parentElement.hidden = false;
  observer?.observe(list.firstElementChild);
  sizeWeek();
  filter.addEventListener("change", refresh);
  refresh();
  window.addEventListener("pageshow", refresh);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
  setInterval(refresh, 60000);
}

if (typeof document !== "undefined") {
  const calendar = document.getElementById("local-meetings");
  if (calendar) setup(calendar);
}
