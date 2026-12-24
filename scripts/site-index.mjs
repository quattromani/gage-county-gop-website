// The public directory is the shared source for navigation and search.
// Only include reviewed labels, destinations and terms. Never serialize whole source records.
export function siteIndex({ boards, content, participation, government, roster, constitution, topics, policies }) {
  const link = (label, href, keywords = []) => ({ label, href: "./" + href, keywords });
  const section = (label, href, links, keywords) => ({ ...link(label, href, keywords), links });
  const gov = (label, id, terms) => link(label, "government.html#" + id, terms);
  const office = entry => gov(entry.title, entry.id, [
    ...(entry.id === "assessor" ? ["property taxes", "property assessment", "home value"] : []),
    ...(entry.id === "treasurer" ? ["property taxes", "pay taxes", "property tax payment", "vehicle registration"] : []),
    ...(entry.id === "clerk" ? ["vote", "election office", "ballot"] : []),
    ...(entry.id === "planning" ? ["building permit", "zoning permit"] : []),
    ...(entry.personId ? [government.people[entry.personId].name] : []),
    ...(entry.questions || []),
    ...government.quickRoutes.filter(route => route.target === entry.id).map(route => route.question),
  ]);
  const { cities, villages, state, federal } = government.directories;
  const community = entry => gov(entry.name, communityId(entry.name), ["local government", "municipal office"]);
  const membership = content.leaders.flatMap(person => [person.name, person.role]);

  return [
    { id: "county-party", label: "County party", sections: [
      section("About the party", "about.html", [
        link("Home", "index.html"),
        link("Our mission", "about.html#mission"),
        link("Party leadership", "about.html#leadership", membership),
        link("Party history", "about.html#history"),
        ...content.history.map(({year}) => link("County party in " + year, "about.html#history-" + year)),
        link("Contact the county party", "contact.html", ["email", ...content.socialLinks.map(profile => profile.label)]),
        link("Donate", "index.html#donate", ["Givebutter", "donation", "donations", "contribute", "give money"]),
      ]),
      section("Meetings & events", "events.html", [
        link("Next GOP meeting", "events.html#meeting", ["meeting", "meetings", "guest speakers", "venue", "directions", "add to calendar"]),
        link("Local meetings calendar", "events.html#local-meetings", ["school board meetings", "county board meetings", "city council meetings", "agenda", "events"]),
        link("Nebraska GOP statewide events", "events.html#state-events", ["state calendar", "statewide events calendar"]),
        link("Community photos", "events.html#gallery"),
      ]),
      section("Meeting updates", "updates.html", [
        link("Sign up for notices", "updates.html#add", ["email", "text messages"]),
        link("Update my contact details", "updates.html#update"),
        link("Stop notices", "updates.html#stop", ["unsubscribe"]),
        link("Share my interests", "updates.html#interest"),
      ]),
    ]},
    { id: "participation", label: "Get involved", sections: [
      section("Volunteer teams", "committees.html#volunteer-teams",
        participation.ways.map(team => link(team.title, "committees.html#" + team.id, ["volunteer team"]))),
      section("Party organization", "committees.html#party-organization", [
        ...participation.organization.topics.map(topic => link(topic.title, "committees.html#" + topic.id, topic.id === "delegate" ? ["delegate registration", "register as a delegate"] : [])),
        ...(boards ? [link("Run for local office", "committees.html#run-for-office", ["run for office", "candidate training", "candidate filing", "upcoming seats", "running for office"])] : []),
        link("All ways to get involved", "committees.html"),
      ]),
      section("Resources & elections", "resources.html", [
        link("Voting information", "resources.html#voting", ["register to vote", "voter registration", "polling place", "where do I vote", "early voting"]),
        link(content.stateParty.name, "resources.html#state-party", ["Nebraska GOP", "NEGOP", "state party", "state party platform", "county GOP directory", "Republican elected officials", "contact the state party"]),
        link(content.stateParty.constitution.title, "resources.html#state-constitution", ["state party constitution", "NEGOP constitution", "state constitution amendments"]),
        link("Party document overview", "resources.html#documents"),
        link("County party structure", "resources.html#organization"),
        link("Endorsement process", "endorsements.html"),
        link("2026 election references", "resources.html#election-references"),
        link("2026 voter card", "vote-2026/", ["completed election", "candidates", "judges", "ballot"]),
      ]),
    ]},
    { id: "government", label: "Government", sections: [
      section(government.title, "government.html", [
        gov("Find my representatives and school district", "government-map", ["map", "address lookup", "who represents me", "find my district", "school districts", "parcels", "wards", "townships"]),
        gov("Contact directory", "directory", government.quickRoutes.map(route => route.question)),
        ...(boards ? [gov("Local boards", "local-boards", ["school", "village", "township"])] : []),
        gov("Official district maps", "district-maps", ["PDF"]),
        gov("Directory sources", "directory-sources"),
      ]),
      section("County supervisors", "government.html#supervisors",
        government.board.districts.map(({district, coverage}) =>
          gov(`District ${district} · ${roster.supervisors[district]}`, "supervisor-district-" + district, [coverage]))),
      section("Beatrice City Council", "government.html#city-council",
        Object.entries(roster.council).map(([ward, names]) =>
          gov("Beatrice Ward " + ward, "beatrice-ward-" + ward, names))),
      section("County offices", "government.html#county-offices", government.offices.map(office)),
      section(government.servicesTitle, "government.html#county-services", government.services.map(office)),
      section("City offices", "government.html#communities", cities.map(community)),
      section("Village offices", "government.html#village-offices", villages.map(community)),
      section("Nebraska officials", "government.html#state-offices", [
        gov("State senator · District " + government.state.district, "state-representation",
          [government.people[government.state.personId].name, "Nebraska Legislature", "unicameral", "legislator", "legislative", "state senator"]),
        gov(government.state.session.start.slice(0,4) + " legislative session", "legislative-session",
          ["legislative calendar", "legislative schedule", "session", "recess", "adjournment", "Unicameral calendar", "bills", "hearings", "testimony"]),
        ...state.offices.map(entry => gov(entry.title, entry.id, [entry.name])),
      ]),
      section("Nebraska in Congress", "government.html#federal-offices",
        federal.map(entry => gov(entry.title + " · " + entry.name, entry.id))),
    ]},
    { id: "documents", label: "Party documents", sections: [
      section("County constitution", "constitution.html", [
        ...constitution.articles.map(article => link(article.heading.replace(/^ARTICLE /, "Article "), "constitution.html#" + article.id)),
        link("Original scanned pages", "constitution.html#source-pages"),
      ], ["constitution", "county party constitution"]),
      section("Party platform", "platform.html", topics.map(({title}, i) =>
        link(title.charAt(0) + title.slice(1).toLowerCase().replace(/\bamericans\b/, "Americans"), "platform.html#topic-" + i))),
    ]},
    { id: "website", label: "Website information", sections:
      ["privacy", "terms", "accessibility"].map(key => section(policies[key].title, key + ".html",
        policies[key].sections.map(entry => {
          // Two policies share the same heading. Give the links distinct names out of context.
          const label = key === "privacy" && entry.id === "other-websites"
            ? "Privacy when following links or donating" : entry.title;
          return link(label, key + ".html#" + entry.id);
        }))),
    },
  ];
}

export function communityId(name) {
  return "community-" + name.toLowerCase().replaceAll(" ", "-");
}
