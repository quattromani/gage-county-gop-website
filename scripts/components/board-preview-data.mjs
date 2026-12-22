import fs from "node:fs";
import path from "node:path";

function reviewedRoster(rows, cycles, contest) {
  const members = rows.map(row => {
    if (cycles.withhold_terms.includes(row.id)) return {...row,term:null,next_regular_seat_election_year:null};
    const term = cycles.term_links[row.id];
    return term ? {...row,term,next_regular_seat_election_year:cycles.prior_election + cycles.regular_term_years} : row;
  });
  const minutes = contest.minutes_roster;
  if (!minutes) return members;
  // The minutes confirm membership only. Don't carry over old officer titles.
  const roll = minutes.records.map(id => {
    const member = members.find(row => row.id === id);
    if (!member) throw Error("Check minutes for " + id);
    return {...member,role:"Member"};
  });
  for (const name of minutes.additional_members || []) roll.push({name,role:"Member",term:null});
  return roll;
}

function mappedBoard(office, map, year) {
  const {anchor:id, kind, name, incumbents, note} = office;
  const county = kind === "county";
  const people = county ? map.supervisors : map.council;
  // Reconcile by name AND area. A successor must never inherit a term by array order.
  const roster = Object.entries(people).flatMap(([number,names]) => [names].flat().map(person => {
    const seat = incumbents.find(r => r.area === +number && r.name === person);
    if (!seat) throw Error("Check seat term for " + person);
    return {...seat, contact:county ? map.contacts[number] : null};
  }));
  if (roster.length !== incumbents.length) throw Error("Check map roster for " + id);
  return {id, kind, name, title:name, roster, note, upcoming:{...office,year},
    references:new Map([["gage24",office.page],[office.rule],...Object.entries(office.additional_evidence)])};
}

// Every slot has a regular end month independent of what is known about its holder.
function seatList(contest, year, board) {
  const january = board?.kind === "school" || board?.kind === "county";
  const ends = year + Number(january);
  const month = january ? "Jan." : "Dec.";
  const areas = contest.wards || contest.districts;
  const slots = Array.from({length:contest.seats}, (_,i) => ({
    area:areas?.length === 1 ? areas[0] : areas?.[i],
    end:month + " " + ends, name:null
  }));
  const mapped = contest.incumbents;
  const members = board?.roster || mapped;
  for (const member of members) {
    if (mapped) {
      if (member.ends !== ends) continue;
    } else {
      if (!member.term || member.next_regular_seat_election_year !== year) continue;
      if (!member.term.endsWith((january ? "January " : "December ") + ends)) throw Error("Check term for " + member.name);
    }
    const ward = member.role?.match(/^Ward (\d+)/);
    const area = member.area ?? (ward ? Number(ward[1]) : undefined);
    const slot = slots.find(row => !row.name && row.area === area);
    if (!slot || slots.some(row => row.name === member.name)) throw Error("Check seat for " + member.name);
    slot.name = member.name;
  }
  return slots;
}

// Read only in the separate preview build. Never copy the register or evidence tree.
export function loadBoardPreview(root, map) {
  const folder = path.resolve(root, "../local-civic-reference/project-docs/review-materials");
  const read = file => JSON.parse(fs.readFileSync(path.join(folder, file), "utf8"));
  const cycles = read("local-seat-cycles-2026-12-22.json");
  const register = read(path.join(cycles.register, "officials-draft.json"));
  const { as_of, bodies, records } = register;
  if (cycles.as_of !== as_of || as_of !== "2026-12-22" || cycles.publication_status !== "hold" ||
      register.status !== "unpublished research draft" ||
      [...bodies, ...records].some(item => item.publication_status !== "hold")) {
    throw Error("Review the new evidence and transition dates before refreshing the board preview.");
  }

  const exportData = name => {
    const file = fs.readFileSync(path.join(root, "vendor/county-map/data", name + ".js"), "utf8");
    return JSON.parse(file.slice(("const " + name + " = ").length).trim().replace(/;$/, ""));
  };
  map ??= exportData("representatives");
  if (map.verified !== as_of) throw Error("Recheck seat matches after a map refresh.");
  const sources = { ...register.sources, ...cycles.sources };
  const year = cycles.prior_election + cycles.regular_term_years;
  const checked = new Date(as_of + "T12:00:00Z").toLocaleDateString("en-US", {dateStyle:"long", timeZone:"UTC"});
  sources.county = {title:"Gage County board directory",url:map.sources.county,authority:"official"};
  sources.city = {title:"Beatrice contact directory",url:map.sources.city,authority:"official"};
  const schools = exportData("schools").features;
  const boards = bodies.map(({id, name, kind, expected_seats}) => {
    const rows = records.filter(row => row.body_id === id);
    const elected = rows.filter(row => row.record_type === "election-2026");
    const prior = rows.filter(row => row.record_type === "election-2024");
    const published = rows.filter(row => ["published-roster","listed-2023-2027","december-2026-minutes"].includes(row.record_type));
    const contest = kind === "school" ? cycles.school_contests[id] : { seats:prior.length, ...cycles.village_contests?.[id] };
    const school = kind === "school" && schools.find(({properties}) => properties.name.startsWith(name + " "));
    if (published.length + elected.length + prior.length !== rows.length || (kind === "school" && !school) || !contest || !elected.length ||
        contest.seats + elected.length !== expected_seats ||
        prior.some(r => r.next_regular_seat_election_year !== year) ||
        elected.some(r => r.next_regular_seat_election_year !== 2030) ||
        rows.some(r => r.checked_on !== as_of || !r.membership_source_ids.length)) {
      throw Error("Reconcile board evidence for " + id);
    }
    // Count seats even when a report doesn't identify the person. Never infer
    // remaining terms by subtracting the number of names on a published roster.
    const upcoming = contest.seats ? { ...contest, year } : { seats:elected.length, year:2030 };
    const references = new Map();
    if (contest.page) references.set("gage24", contest.page);
    for (const r of rows) {
      for (const ref of [...r.membership_source_ids, ...r.term_source_ids]) {
        references.set(ref, r.source_pages[ref] || references.get(ref));
      }
    }
    if (contest.gage22 && references.has("gage22")) references.set("gage22",contest.gage22);
    for (const [key,page] of Object.entries(contest.additional_evidence || {})) references.set(key,page);
    const roster = cycles.withhold_rosters.includes(id) ? [] : reviewedRoster(published, cycles, contest);
    // A dated roll call corroborates these specific continuing terms only.
    for (const record of contest.continuing_records || []) {
      const match = prior.find(row => row.id === record);
      if (kind !== "village" || !match?.name || !contest.caption || !Object.keys(contest.additional_evidence || {}).length ||
          roster.some(row => row.name === match.name) || cycles.withhold_rosters.includes(id) || cycles.withhold_terms.includes(record)) {
        throw Error("Check village minutes for " + record);
      }
      roster.push({...match,role:"Trustee"});
    }
    const title = name + ({school:" School Board", village:" Village Board", township:" Township Board"})[kind];
    return {id, kind, name, title, number:school?.properties?.number, upcoming, roster, prior, elected, references,
      note:cycles.roster_notes[id], caption:contest.minutes_roster?.caption || contest.caption};
  }).sort((a,b) => a.name.localeCompare(b.name));
  if (new Set(boards.map(b => b.id)).size !== 42 ||
      schools.some(s => !boards.some(b => b.number === s.properties.number))) throw Error("Check board coverage");
  for (const board of boards) {
    if (board.upcoming.year === year) board.seats = seatList(board.upcoming,year,board);
  }
  const other = cycles.other_contests.map(contest => {
    const board = contest.anchor ? mappedBoard(contest,map,year) : null;
    if (board) boards.push(board);
    return {...contest, slots:seatList(contest,year,board)};
  });
  return { boards, year, checked, sources, other };
}
