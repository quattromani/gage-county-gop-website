import { centralDay, renderAgenda } from "../../src/local-meetings.mjs";
import { arrowIcon } from "./link-icons.mjs";

export function renderLocalMeetings(config, party, h, version) {
  const start = centralDay();
  const rules = {
    venues: config.venues,
    series: config.series.map(({id, title, group, time, mondays, fortnightFrom}) =>
      ({id, title, group, time, mondays, fortnightFrom})),
    notices: config.notices.map(({series, dates}) => ({series, dates})),
    exceptions: config.exceptions
  };
  const links = [
    ["gage-bos", "County board"], ["gage-planning", "County planning and zoning"],
    ["beatrice-council", "City of Beatrice"], ["beatrice-schools-board", "Beatrice Public Schools"]
  ].map(([id, label]) => {
    const series = config.series.find(s => s.id === id);
    return `<a href="${h(series.link)}">${label} ${arrowIcon()}</a>`;
  });
  return `<section class="wrap local-meetings" id="local-meetings" aria-labelledby="local-title" data-schedule="${h(JSON.stringify(rules))}">
    <div class="civic-heading">
      <h2 id="local-title">Local meetings</h2>
      <label hidden>Show <select aria-label="Filter local meetings">
        <option value="all">All meetings</option>
        <option value="party">Gage County GOP</option>
        <option value="county">Gage County</option>
        <option value="city">City of Beatrice</option>
        <option value="school">Beatrice Public Schools</option>
      </select></label>
    </div>
    <span class="civic-status" role="status"></span>
    <noscript><p>Schedule as of ${start}. Check official notices for current dates.</p></noscript>
    <div id="local-agenda" tabindex="0" role="region" aria-labelledby="local-title" aria-describedby="civic-note" data-view="${start}all">
      ${renderAgenda({...rules, party}, start)}
    </div>
    <div class="civic-footer">
      <p id="civic-note">All times Central. Meeting dates and times may change for holidays or other reasons. Check the official schedule before attending. Saved calendar events do not update automatically.</p>
      <nav aria-label="Official meeting schedules">${links.join("")}</nav>
    </div>
  </section>
  <script type="module" src="./local-meetings.mjs?v=${version}"></script>`;
}
