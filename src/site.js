// Keep native anchor jumps and sticky sidebars below the rendered masthead,
// including after text enlargement or a responsive layout change.
const siteHeader = document.querySelector('.site-header');
if (siteHeader) {
  const updateHeaderHeight = () => {
    document.documentElement.style.setProperty('--header-height', `${Math.ceil(siteHeader.getBoundingClientRect().height)}px`);
  };
  updateHeaderHeight();
  if ('ResizeObserver' in window) new ResizeObserver(updateHeaderHeight).observe(siteHeader);
  else window.addEventListener('resize', updateHeaderHeight);
}

document.addEventListener("keydown", (event) => {
  const menu = document.querySelector(".mobile-nav");
  if (event.key === "Escape" && menu?.open) {
    menu.open = false;
    menu.querySelector("summary").focus();
  }
});

document.querySelectorAll(".mobile-nav nav a").forEach((link) => {
  link.addEventListener("click", () => { link.closest("details").open = false; });
});

const meetingConfig = JSON.parse(document.body.dataset.meetingConfig);
if (document.querySelector("[data-meeting-strip]")) {
  import(`./meeting.mjs?v=${document.body.dataset.meetingScriptVersion}`).then(({ meetingEvent, nextMeeting, meetingNotice, meetingCalendar, meetingStatusLabel, retainedMeetingText, guestSpeakerLabel, speakerHeading }) => {
    let activeState;
    let calendarUrl;
    function refreshMeeting() {
      const meeting = nextMeeting(meetingConfig);
      const notice = meetingNotice(meetingConfig);
      const state = JSON.stringify([meeting, notice]);
      if (state === activeState) return;
      activeState = state;
      const eventData = document.getElementById("meeting-event");
      if (eventData) {
        const url = document.querySelector('link[rel="canonical"]').href;
        const party = new URL("./#organization", url).href;
        eventData.textContent = JSON.stringify(meetingEvent(meeting, url, party));
      }
      const nextUrl = URL.createObjectURL(new Blob([meetingCalendar(meeting, meetingConfig.calendarUpdatedAt)], { type: "text/calendar;charset=utf-8" }));
      document.querySelectorAll("[data-next-meeting]").forEach((card) => {
        card.querySelector("[data-meeting-month]").textContent = meeting.monthLabel;
        card.querySelector("[data-meeting-day]").textContent = meeting.dayLabel;
        card.querySelector("[data-meeting-status]").textContent = meetingStatusLabel(meeting);
        const time = card.querySelector("[data-meeting-time]");
        time.dateTime = meeting.dateTime;
        time.textContent = `${meeting.dateLabel} at ${meeting.time}`;
        card.querySelector("[data-meeting-location]").textContent = meeting.venue;
        card.querySelector("[data-meeting-city]").textContent = meeting.city;
        const speaker = card.querySelector("[data-meeting-speaker]");
        speaker.hidden = !meeting.guestSpeakers.length;
        speaker.querySelector("[data-speaker-heading]").textContent = speakerHeading(meeting);
        const list = speaker.querySelector("[data-speaker-list]");
        list.replaceChildren();
        for (const {name, title} of meeting.guestSpeakers) {
          const person = document.createElement("strong");
          person.dataset.speakerName = "";
          person.textContent = name;
          list.append(person);
          if (title) {
            const role = document.createElement("span");
            role.dataset.speakerTitle = "";
            role.textContent = title;
            list.append(role);
          }
        }
        const change = card.querySelector("[data-meeting-change]");
        change.textContent = meeting.message;
        change.hidden = !meeting.message;
        const retained = card.querySelector("[data-meeting-retained]");
        retained.textContent = retainedMeetingText(meeting, notice);
        retained.hidden = !retained.textContent;
      });
      document.querySelectorAll("[data-meeting-strip]").forEach((strip) => {
        strip.classList.toggle("has-meeting-change", notice.status !== "scheduled");
        strip.querySelector("[data-meeting-strip-status]").textContent = meetingStatusLabel(notice);
        strip.querySelector("[data-meeting-strip-speaker]").hidden = !notice.guestSpeakers.length;
        strip.querySelector("[data-speaker-heading]").textContent = speakerHeading(notice);
        strip.querySelector("[data-meeting-strip-speaker-name]").textContent = guestSpeakerLabel(notice);
        strip.querySelector("[data-meeting-strip-summary]").textContent = `${notice.shortDateLabel} · ${notice.time} · ${notice.venue}`;
      });
      document.querySelectorAll("[data-meeting-calendar]").forEach((link) => {
        link.href = nextUrl;
        link.download = `gage-county-gop-meeting-${meeting.nominalDate}.ics`;
        link.hidden = meeting.status === "canceled";
      });
      document.querySelectorAll("[data-meeting-venue-summary]").forEach((summary) => { summary.textContent = `We meet at ${meeting.venue} in ${meeting.city}.`; });
      document.querySelectorAll("[data-meeting-directions]").forEach((link) => {
        link.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(meeting.location)}`;
      });
      if (calendarUrl) URL.revokeObjectURL(calendarUrl);
      calendarUrl = nextUrl;
    }
    refreshMeeting();
    setInterval(refreshMeeting, 60_000);
    document.addEventListener("visibilitychange", refreshMeeting);
    document.addEventListener("click", (event) => { if (event.target.closest("[data-meeting-calendar]")) refreshMeeting(); });
  });
}

const documentDesktop = window.matchMedia("(min-width: 901px)");
const topicDisclosures = [...document.querySelectorAll(".topic-disclosure")];
function setDocumentNavigation() { topicDisclosures.forEach((disclosure) => { disclosure.open = documentDesktop.matches; }); }
setDocumentNavigation();
documentDesktop.addEventListener("change", setDocumentNavigation);
topicDisclosures.forEach((disclosure) => {
  disclosure.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => { if (!documentDesktop.matches) disclosure.open = false; }));
});
let printDisclosureStates;
window.addEventListener("beforeprint", () => { printDisclosureStates = topicDisclosures.map((disclosure) => disclosure.open); topicDisclosures.forEach((disclosure) => { disclosure.open = true; }); });
window.addEventListener("afterprint", () => { topicDisclosures.forEach((disclosure, index) => { disclosure.open = printDisclosureStates?.[index] ?? documentDesktop.matches; }); });

document.querySelectorAll(".topic-nav").forEach((topicNav) => {
  const desktop = window.matchMedia("(min-width: 901px)");
  const topics = [...topicNav.querySelectorAll('a[href^="#"]')]
    .map((link) => ({ link, section: document.getElementById(link.hash.slice(1)) }))
    .filter(({ section }) => section);
  let pending = false;

  function updateCurrentTopic() {
    pending = false;
    let current;
    if (desktop.matches) {
      // Match the native jump-link inset so clicks and scrolling agree.
      const readingLine = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      for (const topic of topics) {
        const sectionInset = parseFloat(getComputedStyle(topic.section).scrollMarginTop) || 0;
        if (topic.section.getBoundingClientRect().top > readingLine + sectionInset + 1) break;
        current = topic;
      }
    }
    for (const topic of topics) {
      if (topic === current) topic.link.setAttribute("aria-current", "location");
      else topic.link.removeAttribute("aria-current");
    }
  }

  function scheduleUpdate() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(updateCurrentTopic);
  }

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
  window.addEventListener("pageshow", scheduleUpdate);
  window.addEventListener("load", scheduleUpdate);
  desktop.addEventListener("change", scheduleUpdate);
  updateCurrentTopic();
});
