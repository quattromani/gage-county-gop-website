import { renderDirectories } from "./government-directories.mjs";
import { arrowIcon } from "./link-icons.mjs";

export function renderGovernmentPage(data, { escapeHtml: h, roster, boards }) {
  const sourceLink = (id, label) => `<a href="${h(data.sources[id].url)}">${h(label || data.sources[id].title)}</a>`;
  const name = (personId) => h(data.people[personId].name);
  const phone = (entry) => `<a href="tel:+1${entry.phone.replace(/\D/g, "")}">${h(entry.phone)}${entry.phoneNote ? `, ${h(entry.phoneNote)}` : ""}</a>`;
  const contacts = (entry) => `<div class="gov-contact">${phone(entry)}${entry.email ? `<a href="mailto:${h(entry.email)}">${h(entry.email)}</a>` : ""}</div>`;
  const { board } = data;
  const directories = renderDirectories(data, { h, contacts, phone, sourceLink });
  const date = new Date(roster.verified + "T12:00:00Z").toLocaleDateString("en-US", { dateStyle:"long", timeZone:"UTC" });
  const officeCard = (entry) => `<article class="gov-office" id="${h(entry.id)}"><h3>${h(entry.title)}</h3><p class="gov-name">${name(entry.personId)}</p><p>${h(entry.summary)}</p><ul class="gov-tasks">${entry.questions.map((question) => `<li>${h(question)}</li>`).join("")}</ul>${contacts(entry)}<p class="gov-source">${sourceLink(entry.sourceIds[0], "Official office page")}${(entry.relatedSourceIds || []).map((id) => ` · ${sourceLink(id)}`).join("")}</p>${entry.contactNote ? `<p class="gov-small">${h(entry.contactNote)}</p>` : ""}</article>`;
  const supervisor = ({district, ...entry}) => `
    <article class="gov-supervisor" id="supervisor-district-${district}">
      <p class="eyebrow">District ${district}</p><h3>${h(roster.supervisors[district])}</h3><p class="district-coverage">${h(entry.coverage)}</p>${contacts(entry)}
    </article>`;
  const ward = ([number, members]) => `
    <article class="gov-supervisor" id="beatrice-ward-${number}">
      <h3>Ward ${number}</h3><p>${members.map(h).join("<br>")}</p>
    </article>`;
  return `
    <section class="wrap gov-explorer" id="government-map" aria-labelledby="map-heading">
      <div class="gov-heading">
        <h1 id="map-heading">Who represents you?</h1>
        <nav aria-label="Map shortcuts">
          <a href="#directory">Contact directory ${arrowIcon("down")}</a>${boards?.shortcuts || ""}
        </nav>
      </div>
      <div id="guide-address"></div>
      <p id="map-instructions">${h(roster.instruction)} For City Council, turn on <strong>Beatrice council wards</strong>.</p>
      <iframe title="Gage County supervisor districts, Beatrice council wards and school districts" src="./county-map/index.html" aria-describedby="map-instructions"></iframe>
      <noscript><p>The interactive map needs JavaScript. Use the district maps below and the <a href="#supervisors">supervisor directory</a>.</p></noscript>
      <div class="gov-map-note">
        <p>Boundaries are approximate. Confirm voting districts with the ${sourceLink("elections")} and school boundaries with your school district.</p>
        <details><summary>Official maps (PDF)</summary>
          <p id="district-maps">Use the maps for boundaries. Some names are outdated.</p>
          ${board.mapSourceIds.map(id => sourceLink(id)).join("")}
          <a href="${h(roster.sources.wards)}">Beatrice council wards</a>
        </details>
      </div>
    </section>
    <section class="soft-section" id="directory" aria-labelledby="directory-title">
      <div class="wrap gov-directory">
        <h2 id="directory-title">Contact directory</h2>
        <nav aria-label="Directory sections">
          <a href="#supervisors">County supervisors</a><a href="#city-council">Beatrice City Council</a>${boards?.directory || ""}
          <a href="#communities">Cities and villages</a><a href="#county-offices">County offices</a><a href="#county-services">${h(data.servicesTitle)}</a>
          <a href="#state-offices">Nebraska officials</a><a href="#federal-offices">U.S. Congress</a>
        </nav>
        <h3>What do you need help with?</h3>
        <ul class="gov-question-links">${data.quickRoutes.map((route) => `<li><a href="#${h(route.target)}">${h(route.question)} ${arrowIcon("down")}</a></li>`).join("")}</ul>
      </div>
    </section>
    ${boards?.sections || ""}
    <div class="wrap gov-reps">
      ${boards ? "" : `<section id="supervisors" aria-labelledby="supervisors-title">
        <h2 id="supervisors-title">County supervisors</h2>
        <p class="gov-intro">${h(board.summary)} The descriptions below are approximate. <a href="#government-map">Check your address</a> for a specific location. ${sourceLink("board", "County board directory")}</p>
        <div class="gov-supervisors">${board.districts.map(supervisor).join("")}</div>
      </section>
      <section id="city-council" aria-labelledby="city-title">
        <h2 id="city-title">Beatrice City Council</h2>
        <p class="gov-intro">Each ward has two council members. Ward 3 spans county supervisor districts 2 and 7. <a href="${h(roster.sources.city)}">City contact directory</a></p>
        <div class="gov-supervisors">${Object.entries(roster.council).map(ward).join("")}</div>
      </section>`}
      ${directories.communities}
    </div>
    <section class="soft-section" id="county-offices" aria-labelledby="offices-title"><div class="wrap section">
      <h2 id="offices-title">County offices</h2>
      <p class="gov-intro">County officers decide what staff they need, subject to county board budget approval. ${sourceLink("budget-authority", "See Nebraska law on staffing.")}</p>
      <nav class="gov-index" aria-label="County offices">${data.offices.map(entry => `<a href="#${h(entry.id)}">${h(entry.title)}</a>`).join("")}</nav>
      <div class="gov-offices">${data.offices.map(officeCard).join("")}</div>
    </div></section>
    <section class="wrap section" id="county-services" aria-labelledby="services-title">
      <h2 id="services-title">${h(data.servicesTitle)}</h2>
      <div class="gov-services">${data.services.map((entry) => `<article class="gov-service" id="${h(entry.id)}"><h3>${h(entry.title)}</h3><p>${h(entry.summary)}</p>${contacts(entry)}<p class="gov-source">${sourceLink(entry.sourceIds[0], "Official service page")}</p></article>`).join("")}</div>
    </section>
    ${directories.stateOffices}
    ${directories.national}
    <section class="soft-section"><div class="wrap section gov-about">
      <h2>About this guide</h2><p>${h(data.listingPolicy)}</p>
      <p>We checked county supervisors and Beatrice council members on ${h(date)}. We reviewed community, state and federal contacts on ${h(directories.checked)}. The map combines county district maps with city ward boundaries. Open <strong>Map guide &amp; sources</strong> in the legend for details.</p>
      <p>For an emergency, call 911.</p>
      <details><summary>Sources and scope</summary><ul id="directory-sources">${directories.sources}${Object.keys(data.sources).map((id) => `<li>${sourceLink(id)}</li>`).join("")}
        <li><a href="${h(roster.sources.city)}">City of Beatrice contact directory</a></li>
        <li><a href="${h(roster.sources.wards)}">Beatrice ward map (PDF)</a></li>
      </ul></details>
    </div></section>`;
}
