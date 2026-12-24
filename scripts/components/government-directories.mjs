import { communityId } from "../site-index.mjs";

// District and county contacts stay in the map and county records. This
// renderer adds the other offices without needing the held board preview.
export function renderDirectories(data, { h, contacts, phone, sourceLink }) {
  const { state, directories: directory } = data;
  const { session } = state;
  const sessionDate = iso => `<time datetime="${h(iso)}">${new Date(iso).toLocaleDateString("en-US", {month:"long", day:"numeric", timeZone:"UTC"})}</time>`;
  const { cities, villages, federal, resources } = directory;
  const checked = new Date(directory.checkedAt + "T12:00:00Z").toLocaleDateString("en-US", {dateStyle:"long", timeZone:"UTC"});
  if (resources.districtBills.personId !== state.personId) {
    throw new Error("Verify the District 30 bill link for the current senator.");
  }
  function resource(key) {
    const {url, title} = resources[key];
    return `<a href="${h(url)}">${h(title)}</a>`;
  }
  const links = (...keys) => `<div class="directory-links">${keys.map(resource).join("")}</div>`;
  const termSources = (...keys) => `<details class="term-sources"><summary>Sources for term dates</summary>${links(...keys)}</details>`;
  const asOf = `<p class="gov-small directory-date">In office as of <time datetime="${h(directory.checkedAt)}">${h(checked)}</time></p>`;
  function office(entry) {
    return `<article class="official-row" id="${h(entry.id)}">
      <div><h4>${h(entry.title)}</h4><strong>${h(entry.name)}</strong></div>
      ${entry.summary ? `<p>${h(entry.summary)}</p>` :
        `<p>Term ends January ${entry.termEnds}<br>Next regular election in ${entry.nextElection}</p>`}
      <div class="gov-contact">${phone(entry)}
        <a href="${h(entry.link)}" aria-label="Contact office of ${h(entry.name)}">Contact office</a>
      </div>
    </article>`;
  }
  const communityLink = entry => `<a href="${h(entry.link)}" aria-label="${h(entry.name)} · ${h(entry.label)}">${h(entry.label)}</a>`;
  const {Beatrice: beatrice, "Blue Springs": blueSprings, Wymore: wymore} =
    Object.fromEntries(cities.map(entry => [entry.name, entry]));
  const city = (entry, text) => `<article class="community-city" id="${communityId(entry.name)}">
    <h3>${h(entry.name)}</h3>
    <div class="directory-links">${phone(entry)} ${communityLink(entry)}</div>
    ${text}
  </article>`;
  const communities = `<section id="communities" aria-labelledby="communities-heading">
    <h2 id="communities-heading">Cities and villages</h2>
    <p class="gov-intro">Contact your city or village about local streets, utilities and council or board meetings.</p>
    <div class="city-contacts">
      ${city(beatrice, `<p>Find your council members by <a href="#city-council">ward</a> or <a href="#government-map">search by address</a>.</p>`)}
      ${city(blueSprings, `<p>Mayor ${h(blueSprings.mayor)}</p><p><strong>Council members</strong><br>${h(listNames(blueSprings.council))}</p>
        <p class="gov-small">${resource("blueMinutes")}</p>`)}
      ${city(wymore, `<p><strong>Council members</strong><br>${h(listNames(wymore.council))}</p>
        <p class="gov-small">We’re confirming the mayor and one Ward 2 seat. Call City Hall for the latest roster.</p>
        <p class="gov-small">${resource("wyarchive")}</p>`)}
    </div>
    <h3 class="village-heading" id="village-offices">Village offices</h3>
    <ul class="village-contacts">${villages.map(entry => `<li id="${communityId(entry.name)}">
      <strong>${h(entry.name)}</strong>
      ${entry.phone ? phone(entry) : ""}
      ${entry.link ? communityLink(entry) : `<span>${h(entry.address)}</span>`}
    </li>`).join("")}</ul>
    <p class="gov-small">Addresses come from the county’s 2025 directory. Confirm the location before visiting. ${resource("contacts")}</p>
    <p>In Holmesville or another unincorporated community? Start with <a href="#county-services">county services</a> or <a href="#government-map">find your supervisor</a>.</p>
  </section>`;

  const stateOffices = `<section class="soft-section" id="state-offices" aria-labelledby="state-offices-title">
    <div class="wrap official-directory">
      <h2 id="state-offices-title">Nebraska elected officials</h2>
      ${asOf}
      <section id="state-representation" aria-labelledby="state-title">
        <div><p class="eyebrow">${h(state.institution)} · District ${h(state.district)}</p>
          <h3 id="state-title">Sen. ${h(data.people[state.personId].name)}</h3>${contacts(state)}</div>
        <div><p>${h(state.summary)}</p>
          <div class="directory-links">${sourceLink("district-30", "Official senator page")} ${sourceLink(state.mapSourceId, "District 30 map (PDF)")} ${resource("districtBills")}</div>
        </div>
      </section>
      <section id="legislative-session" aria-labelledby="session-title">
        <div>
          <p class="eyebrow" data-session-label data-start="${h(session.start)}" data-end="${h(session.end)}" data-adjourned="${h(session.adjourned || "")}">Regular session schedule</p>
          <h3 id="session-title">${session.start.slice(0,4)} legislative session</h3>
          <p class="gov-small">${session.adjourned ? "The regular session has adjourned." : session.tentative ? "Tentative schedule. Dates may change." : "Check the calendar for schedule changes."}</p>
        </div>
        <div>
          <dl class="session-dates">
            <div><dt>Opening day</dt><dd>${sessionDate(session.start)}</dd></div>
            <div><dt>${session.adjourned ? "Adjourned" : "Planned adjournment"}</dt><dd>${sessionDate(session.adjourned || session.end)}</dd></div>
            <div><dt>Scheduled legislative days</dt><dd>${session.days}</dd></div>
          </dl>
          <div class="directory-links">${resource("legislativeCalendar")}<a href="${h(session.pdf)}">${session.tentative ? "Tentative session" : "Session"} calendar (PDF)</a></div>
          ${links("legislature","bills","hearings","testify")}
        </div>
      </section>
      <h3 class="office-group">Statewide offices</h3>
      <p class="gov-intro">The District 30 and statewide terms listed here end in January ${directory.state.termEnds}. The next regular election for these offices is in ${directory.state.nextElection}.</p>
      ${directory.state.offices.map(office).join("")}
      ${termSources("legislativeTerm","stateTerm","stateStart")}
    </div>
  </section>`;

  const local = federal.filter(entry => entry.id !== "house-1" && entry.id !== "house-2");
  const other = federal.filter(entry => !local.includes(entry));
  const national = `<section class="wrap official-directory" id="federal-offices" aria-labelledby="federal-title">
    <h2 id="federal-title">Nebraska in Congress</h2>
    ${asOf}
    <p class="gov-intro">Both U.S. senators represent the entire state. Gage County is in <strong>House District 3</strong>. Contact any of these three offices about federal legislation or help with a federal agency.</p>
    ${links("help", "congress")}
    <h3 class="office-group">Gage County delegation</h3>
    ${local.map(office).join("")}
    <details class="other-districts"><summary>Other Nebraska House districts</summary>
      ${other.map(office).join("")}
    </details>
    ${termSources("classI","classII","houseTerm")}
    ${links("senate","house")}
  </section>`;
  const sources = ["cities","wyroll","wymeeting","election"]
    .map(key => `<li>${resource(key)}</li>`).join("");
  return { communities, stateOffices, national, sources, checked };
}

const listNames = names => new Intl.ListFormat("en-US").format(names);
