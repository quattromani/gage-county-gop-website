import { arrowIcon } from "./link-icons.mjs";
import { contactTrigger } from "./contact-form.mjs";
import { meetingStatusLabel, guestSpeakerLabel, speakerHeading } from "../../src/meeting.mjs";
export function renderMeetingStrip(meeting, h) {
  const label = meetingStatusLabel(meeting);
  return `<aside class="meeting-strip${meeting.status !== "scheduled" ? " has-meeting-change" : ""}" data-meeting-strip aria-label="Meeting notice"><div class="wrap"><span><strong data-meeting-strip-status>${label}</strong><span class="meeting-strip-summary" data-meeting-strip-summary>${h(meeting.shortDateLabel)} · ${h(meeting.time)} · ${h(meeting.venue)}</span><span class="meeting-strip-speaker" data-meeting-strip-speaker${meeting.guestSpeakers.length ? "" : " hidden"}><span data-speaker-heading>${speakerHeading(meeting)}</span>: <b data-meeting-strip-speaker-name>${h(guestSpeakerLabel(meeting))}</b></span></span><a href="./events.html#meeting">Meeting details ${arrowIcon("right")}</a></div></aside>`;
}
export function renderMeetingCard(meeting, { h, meetingLink, allMeetingsLink, schedule, retainedNotice = "" }) {
  const speakers = meeting.guestSpeakers.map(({name, title}) =>
    `<strong data-speaker-name>${h(name)}</strong>${title ? `<span data-speaker-title>${h(title)}</span>` : ""}`
  ).join("");
  return `<article class="next-meeting" data-next-meeting>
    <p class="eyebrow" data-meeting-status>${meetingStatusLabel(meeting)}</p>
    <div class="meeting-card">
      <div class="meeting-date"><span data-meeting-month>${meeting.monthLabel}</span><strong data-meeting-day>${meeting.dayLabel}</strong></div>
      <div><h3>County GOP meeting</h3><p><time data-meeting-time datetime="${meeting.dateTime}">${h(meeting.dateLabel)} at ${h(meeting.time)}</time><br><span data-meeting-location>${h(meeting.venue)}</span><br><span data-meeting-city>${h(meeting.city)}</span></p></div>
      <p class="meeting-change" data-meeting-change${meeting.message ? "" : " hidden"}>${h(meeting.message)}</p>
      <p class="meeting-change" data-meeting-retained${retainedNotice ? "" : " hidden"}>${h(retainedNotice)}</p>
      <div class="meeting-speaker" data-meeting-speaker${meeting.guestSpeakers.length ? "" : " hidden"}><span class="meeting-speaker-label" data-speaker-heading>${speakerHeading(meeting)}</span><div data-speaker-list>${speakers}</div></div>
      <div class="meeting-actions"><p class="meeting-schedule">${h(schedule)}</p>${meetingLink("button", "Add this meeting", meeting.status === "canceled")}${allMeetingsLink("button button-outline")}<p class="calendar-note">Calendar imports are snapshots. <a href="./updates.html#add" ${contactTrigger("add", "", h)}>Sign up for important meeting updates.</a></p></div>
    </div>
  </article>`;
}
