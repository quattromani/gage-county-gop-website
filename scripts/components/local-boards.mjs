import { arrowIcon } from "./link-icons.mjs";
import { loadBoardPreview } from "./board-preview-data.mjs";

const labels = {county:"County", city:"Beatrice City", school:"School", village:"Village", township:"Township"};
const list = new Intl.ListFormat("en-US");
function allocation({wards, districts, at_large}) {
  if (at_large) return "At large";
  const areas = wards || districts;
  if (!areas) return "";
  if (areas.length === 1) return "Ward " + areas[0];
  return (wards ? "One each in Wards " : "One each in Districts ") + list.format(areas.map(String));
}

export function renderBoardPreview(root, h, government, partyEmail, training) {
  const { boards, checked, sources, year, other } = loadBoardPreview(root);
  const electionOffice = government.sources.elections.url;
  const group = kind => boards.filter(board => board.kind === kind);
  const link = (board, page = "") => `<a href="${page}#${h(board.id)}">${h(board.name)}</a>`;
  function source(id, page) {
    const entry = sources[id];
    if (entry?.authority !== "official" || new URL(entry.url).protocol !== "https:") throw Error("Check source " + id);
    const url = entry.url + (page ? "#page=" + Number(page) : "");
    return `<a href="${h(url)}">${h(entry.title)}${page ? " (p. " + Number(page) + ")" : ""}</a>`;
  }
  function references(entries) {
    return `<details class="board-sources"><summary>Official sources</summary><ul>${[...entries].map(([id,page]) =>
      `<li>${source(id,page)}</li>`).join("")}</ul></details>`;
  }
  function results(rows) {
    const people = rows.filter(r => r.name).map(r => {
      const ward = r.role.match(/^Ward [0-9]+/)?.[0];
      return h(r.name + (ward ? " (" + ward + ")" : ""));
    });
    const missing = rows.length - people.length;
    const note = missing ? `<p class="board-note">${missing === 1 ? "One name remains" : missing + " names remain"} unconfirmed. We haven’t confirmed any vacancies.</p>` : "";
    return `<div class="board-cohort"><strong>${h(rows[0].term)}</strong>
      <span>Next regular election in ${rows[0].next_regular_seat_election_year}</span>
      ${people.length ? `<p>${list.format(people)}</p>` : ""}${note}</div>`;
  }

  function rosterTable(board) {
    const {kind, id, roster} = board;
    if (!roster.length) return "";
    const dated = id === "village-clatonia";
    const showTerms = kind !== "township";
    const caption = dated ? "Members in the December minutes" : kind === "township"
      ? "County roster for 2023–2027" : id === "school-diller-odell" ? "November 2026 meeting minutes" : "Published roster";
    return `<table class="board-roster"><caption>${h(board.caption || caption)}</caption>
      <thead><tr><th scope="col">Name</th><th scope="col">Role</th>${showTerms ? '<th scope="col">Seat term</th>' : ""}</tr></thead>
      <tbody>${roster.map(r => {
        const term = r.term;
        return `<tr><th scope="row">${h(r.name)}</th><td>${h(r.role.replace("; ",", "))}</td>
          ${showTerms ? `<td>${term ? h(term.replaceAll("January ","Jan. ").replaceAll("December ","Dec. ")) : "Unconfirmed"}</td>` : ""}</tr>`;
      }).join("")}</tbody></table>`;
  }

  function profileHeading(id,title,upcoming) {
    return `<header><h3 id="${h(id)}-title">${h(title)}</h3>
        <p class="board-seats">Next regular election <strong>${upcoming.seats} seats in ${upcoming.year}</strong></p></header>`;
  }

  function mappedProfile({id,kind,title,upcoming,roster,note,references:refs}) {
    const county = kind === "county";
    const sourceId = county ? "county" : "city";
    const description = county ? government.board.summary : "Each ward has two council members. Ward 3 spans county supervisor districts 2 and 7.";
    const label = county ? "District" : "Ward";
    const coverage = county ? `<details class="board-sources">
      <summary>Areas served by each supervisor district</summary>
      <p class="board-note">These descriptions are approximate. <a href="#government-map">Check your address</a> for a specific location.</p>
      <ul>${government.board.districts.map(({district, coverage}) =>
        `<li><a href="#supervisor-district-${district}">District ${district}</a> · ${h(coverage)}</li>`
      ).join("")}</ul>
    </details>` : "";
    const mayor = upcoming.mayor;
    const mayorRow = mayor ? `<tr><th scope="row">Mayor</th><td><strong>${h(mayor.name)}</strong></td><td>Dec. ${mayor.ends}</td></tr>` : "";
    const rows = roster.map(({area,name,ends,contact,role},i) => {
      const first = roster[i-1]?.area !== area;
      const anchor = county ? "supervisor-district-" + area : "beatrice-ward-" + area;
      const links = contact ? `<span class="member-links">
        <a href="tel:+1${contact.phone.replace(/\D/g,"")}" aria-label="Call ${h(name)} at ${h(contact.phone)}">${h(contact.phone)}</a>
        <a href="mailto:${h(contact.email)}" aria-label="Email ${h(name)}">Email</a></span>` : "";
      return `<tr${first ? ` id="${anchor}" tabindex="-1"` : ""}><th scope="row">${label} ${area}</th>
        <td><strong>${h(name)}</strong>${role ? ` <span class="council-role">${h(role)}</span>` : ""}${links}</td><td>${county ? "Jan." : "Dec."} ${ends}</td></tr>`;
    }).join("");
    return `<article class="board-profile" id="${id}" data-kind="${kind}" aria-labelledby="${id}-title">
      ${profileHeading(id,title,upcoming)}
      <p class="board-note">${h(description)} <a href="${h(sources[sourceId].url)}">${county ? "County board directory" : "City contact directory"}</a></p>
      ${coverage}
      <table class="board-roster mapped-roster" aria-label="${h(title)}">
        <thead><tr><th scope="col">${county ? label : "Seat"}</th><th scope="col">${county ? "Supervisor" : "Name"}</th><th scope="col">Term ends</th></tr></thead>
        <tbody>${mayorRow}${rows}</tbody>
      </table>
      ${county ? '<p class="board-note">The 2026 election covered Districts 1, 3, 5, and 7. Their new terms begin in January 2027.</p>' : ""}
      ${note ? `<p class="board-note">${h(note)}</p>` : ""}
      ${references(refs)}
    </article>`;
  }

  function profile(board) {
    if (board.kind === "county" || board.kind === "city") return mappedProfile(board);
    const {id, kind, title, number, upcoming, roster, prior, elected} = board;
    const village = kind === "village";
    const table = rosterTable(board);
    const explanation = village ? "These are the names in the election results. Membership may have changed."
      : kind === "township" ? "Members choose their own officers. We haven’t confirmed who will serve in each role in 2027."
      : "These members were elected for the term beginning in January 2027.";
    const disclosure = table ? `<details class="board-results"><summary>${village ? "Trustee elections and terms" : "2026 election results"}</summary>` : "";
    return `<article class="board-profile" id="${h(id)}" data-kind="${kind}"${number ? ` data-school="${h(number)}"` : ""} aria-labelledby="${h(id)}-title">
      ${profileHeading(id,title,upcoming)}
      ${allocation(upcoming) ? `<p class="board-note">${h(allocation(upcoming))}</p>` : ""}
      ${board.note ? `<p class="board-note">${h(board.note)}</p>` : ""}
      ${!roster.length ? '<p class="board-note">We haven’t confirmed a current roster for this village.</p>' : ""}
      ${table}
      ${disclosure || `<h4>${village ? "Trustee elections and terms" : "2026 election results"}</h4>`}
      <p class="board-note">${explanation}</p>
      ${prior.length ? results(prior) : ""}${results(elected)}
      ${disclosure ? "</details>" : ""}
      ${references(board.references)}
    </article>`;
  }

  const selector = `<div data-board-controls hidden>
    <fieldset><legend>Board type</legend><div class="board-kinds">${Object.entries(labels).map(([kind,label]) =>
      `<label><input type="radio" name="board-kind" value="${kind}"${kind === "county" ? " checked" : ""}><span>${label}</span></label>`).join("")}</div></fieldset>
    <div data-place-picker><label for="board-select" data-board-label>School district</label>
    <select id="board-select">${boards.map(b => `<option value="${h(b.id)}">${h(b.name)}</option>`).join("")}</select></div>
    <span class="board-live" role="status"></span>
  </div>`;
  const finder = `<section id="local-boards" class="soft-section" aria-labelledby="boards-heading">
    <div class="wrap board-layout">
      <div class="board-picker"><h2 id="boards-heading" tabindex="-1">Local boards</h2>
        <p>Find board members, check their terms, and see when seats come up for election.</p>
        ${selector}
        <nav data-board-index aria-label="All local boards">${Object.entries(labels).map(([kind,label]) =>
          `<h3${kind === "school" ? ' id="school-boards"' : ""}>${label}${group(kind).length > 1 ? " boards" : ""}</h3>${group(kind).map(b => link(b)).join(" ")}`).join("")}</nav>
        <p class="board-date">Records checked ${checked}</p>
        <a class="text-link" href="./committees.html#run-for-office">See seats coming up in ${year} ${arrowIcon("right")}</a>
      </div>
      <div class="board-profiles">${Object.keys(labels).flatMap(group).map(profile).join("")}</div>
    </div>
  </section>`;

  const electionRefs = new Map([["gage24"],["school-rule"],["village-rule"],["village-start"],["township-rule"],["notice26"]]);
  for (const office of other) {
    electionRefs.set(office.rule);
    for (const [key, page] of Object.entries(office.additional_evidence || {})) electionRefs.set(key,page);
  }
  function seatTable(groups, label) {
    return `<table class="board-roster seat-table" aria-label="${h(label)} seats in ${year}">
      <thead><tr><th scope="col">Seat</th><th scope="col">Officeholder</th><th scope="col">Term ends</th></tr></thead>
      ${groups.map(({seat,slots}) => `<tbody>${slots.map(({name,end,ward},i) => `<tr>
        ${i === 0 ? `<th scope="rowgroup" rowspan="${slots.length}">${seat}</th>` : ""}
        <td>${name ? h(name) : '<span class="unconfirmed">Unconfirmed</span>'}${ward ? `<small>Ward ${ward}</small>` : ""}</td>
        <td>${end}</td></tr>`).join("")}</tbody>`).join("")}
    </table>`;
  }

  function contests(kind) {
    const entries = group(kind).filter(b => b.seats);
    const count = entries.reduce((n,b) => n + b.seats.length, 0);
    const label = labels[kind] + " boards";
    const groups = entries.map(b => ({
      seat:link(b, "./government.html") + (b.upcoming.wards?.length === 1 ? `<small>Ward ${b.upcoming.wards[0]}</small>` : ""),
      slots:b.seats.map(slot => ({...slot,ward:b.upcoming.wards?.length > 1 && slot.area}))
    }));
    return `<details class="seat-list"><summary><span>${label}</span><strong>${count} seats</strong></summary>
      ${seatTable(groups,label)}</details>`;
  }

  function officeSeats(office) {
    const {name,anchor,slots,districts} = office;
    const rows = slots.map(slot => {
      const label = slot.area ? (districts ? "District " : "Ward ") + slot.area : "At large";
      const prefix = districts ? "supervisor-district-" : "beatrice-ward-";
      return {slots:[slot],seat:anchor ? `<a href="./government.html#${prefix}${slot.area}">${label}</a>` : label};
    });
    return `<details class="seat-list">
      <summary><span>${h(name)}<small>${h(allocation(office))}</small></span><strong>${slots.length} seats</strong></summary>
      ${seatTable(office.at_large ? [{seat:"At large",slots}] : rows,name)}
      ${anchor ? `<a class="text-link" href="./government.html#${anchor}">View all ${districts ? "supervisors" : "council members"} ${arrowIcon("right")}</a>` : ""}
    </details>`;
  }

  const townships = group("township");
  const running = `<section id="run-for-office" class="wrap board-layout" aria-labelledby="running-heading">
    <div><p class="eyebrow"><span class="red-line"></span> ${year} elections</p>
      <h2 id="running-heading">Thinking about running for local office?</h2>
      <p>These seats are projected for ${year} based on past elections and regular terms. Election officials will confirm the final list.</p>
      <p>Expand a group to see who holds each seat and when the term normally ends. Names come from official rosters and meeting minutes. “Unconfirmed” means we couldn’t verify a name.</p>
      <p>Check with the Gage County Election Office about eligibility, where to file, and deadlines.</p>
      <a class="button" href="${h(electionOffice)}">Gage County Election Office ${arrowIcon()}</a>
      <div class="candidate-help">
        <h3>Want to talk it over?</h3>
        <p>Our recruiting committee can help you figure out where to start. Several Gage County GOP members hold elected office and can share what they learned when they ran.</p>
        <a class="text-link" href="mailto:${h(partyEmail)}?subject=Running%20for%20local%20office">Email us about running for office ${arrowIcon()}</a>
        <p><a href="${h(training)}">Ask the Nebraska GOP about candidate training ${arrowIcon()}</a></p>
      </div>
    </div>
    <div class="seat-guide"><h3>Seats up for election in ${year}</h3>
      ${contests("school")}${contests("village")}
      ${other.map(officeSeats).join("")}
      <p class="board-note">The next regular election for all ${townships.length} township boards is in ${townships[0].upcoming.year}, with three seats per board.</p>
      ${references(electionRefs)}
    </div>
  </section>`;
  return {
    shortcuts:`<a href="#local-boards">Local boards ${arrowIcon("down")}</a>`,
    directory:'<a href="#local-boards">School, village, and township boards</a>',
    running,
    sections:finder
  };
}
